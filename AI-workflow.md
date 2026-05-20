# AI Workflow Documentation

## Overview

This document captures how AI tools were used throughout the development of the City Climate Action Tracker — architecture decisions, prompts, what was accepted as-is, what needed correction, and a full manual test plan.

---

## Tool Setup

- **AI coding assistant**: Claude Code (claude-sonnet-4-6) via CLI — conversational pair-programming
- **LLM API for feature**: Anthropic API (`claude-haiku-4-5-20251001`) — free-text action extraction
- **Workflow**: Architecture first → iterative implementation → commit at each meaningful milestone

---

## Phase 1 — Architecture Planning

**AI role**: Brainstorming and decision support  
**Human role**: Final decision

Before writing any code, Claude presented three architecture options with time estimates:

- **Option A**: Next.js App Router + TypeScript + Tailwind + Prisma/SQLite + Anthropic ✅ chosen
- **Option B**: Vite + React SPA + Express proxy
- **Option C**: Remix (familiar from existing portfolio)

**Decision**: Option A matches OEF's tech stack (Next.js, React, TypeScript). App Router Server Actions eliminate the need for a separate API layer for LLM calls.

**AI output accepted as-is**: The three-option breakdown and time estimate table.  
**Human decision**: Chose Option A.

---

## Phase 2 — Project Scaffold & Data Layer

**AI role**: Code generation  
**Human role**: Review, correction of version-specific issues

Claude scaffolded the Next.js project, initialized Prisma 7, and defined the data schema (`City`, `ClimateAction` models).

### Issues encountered

**Issue 1 — Prisma 7 breaking changes**  
Prisma 7 no longer accepts `url` in `schema.prisma`. The `url` must live in `prisma.config.ts`, and `PrismaClient` requires a driver adapter instead of a connection string.

- AI initially generated Prisma 5-style config
- Required two correction cycles to discover the correct split: `prisma.config.ts` holds the URL for migrations; `lib/db.ts` passes `PrismaLibSql` adapter to `PrismaClient({ adapter })`

**Issue 2 — Generated Prisma client path**  
Prisma 7 generates to `app/generated/prisma/` with no `index.ts`. Import required the explicit `../app/generated/prisma/client` relative path.

**Issue 3 — Two SQLite files**  
Seed script initially pointed to `file:./prisma/dev.db` while migrations used `file:./dev.db`. Aligned both to `file:./dev.db`.

**AI output accepted as-is**: Schema models, seed data shape, migration workflow  
**AI output corrected**: Prisma config structure (3 iterations), import paths, DB URL consistency

---

## Phase 3 — Admin CRUD

**AI role**: Code generation  
**Human role**: Review

Claude generated server actions (`createCity`, `updateCity`, `deleteCity`, `createAction`, `updateAction`, `deleteAction`, `importAction`) and all admin pages.

**Issue — `useActionState` wrong signature**  
`ActionForm` initially used `useActionState(action, undefined)` but server actions accepting `FormData` don't match the `useActionState` type signature. Since actions always redirect on success, replaced with `useFormStatus()` in a `SubmitButton` sub-component.

**Issue — Event handler in Server Component**  
The delete button's `onClick` confirm dialog can't live in a server component. Extracted to `DeleteActionButton` client component.

**AI output accepted as-is**: All form structure, server action logic, table layout  
**AI output corrected**: `useActionState` → `useFormStatus`, delete button extracted to client component

---

## Phase 4 — LLM Extraction Feature

**AI role**: Code generation + prompt engineering  
**Human role**: Review of extraction prompt quality

### Extraction prompt

```
Extract a climate action from the following text and return ONLY a JSON object with these fields:
- title: string (concise name for the action)
- sector: one of "transport", "energy", "buildings", "waste", "land use"
- estimatedReduction: number (annual CO2 reduction in tons/year; use 0 if unknown)
- status: one of "planned", "in_progress", "completed"
- startYear: number (4-digit year; use {currentYear} if unknown)
```

**Design decisions**:
- `claude-haiku-4-5-20251001` — fastest and cheapest model, sufficient for structured extraction
- `estimatedReduction` defaults to `0` if unknown (avoids null type issues)
- Regex `\{[\s\S]*\}` extracts JSON even if the model adds surrounding text
- Admin always reviews and edits before saving — AI output is never persisted directly

**Issue — blank 500 on API errors**  
The route initially let Anthropic SDK exceptions propagate unhandled, causing an empty 500 response and "Unexpected end of JSON input" in the browser. Fixed by wrapping the API call in try/catch and returning a proper JSON error response. The error message is also cleaned up — only the human-readable part of the Anthropic error string is surfaced.

**AI output accepted as-is**: Extraction route structure and ImportClient component  
**AI output corrected**: Error handling added, error message formatting improved

---

## Phase 5 — Public Dashboard

**AI role**: Code generation  
**Human role**: Review of on-track logic

Claude generated the full public dashboard with summary cards, progress bar, sector breakdown bars, and action list.

**On-track logic**:
```
requiredReductionPerYear = baselineEmissions / yearsLeft
onTrack = totalReduction >= requiredReductionPerYear
```

Simplified linear model — checks if the sum of all planned reductions meets the pace needed to reach zero by target year. Does not weight by action status.

**AI output accepted as-is**: Full dashboard layout and logic

---

## Phase 6 — Admin Authentication

**AI role**: Code generation  
**Human role**: Review

Added Auth.js v5 with a credentials provider. Username and password are stored in `.env`. All `/admin` routes are protected by `proxy.ts` (Next.js 16's successor to `middleware.ts`).

**Issue — `middleware.ts` deprecation warning**  
Next.js 16 renamed the convention from `middleware.ts` to `proxy.ts`. Renamed after the build warning appeared.

**Issue — two `signOut` imports**  
`signOut` from `@/auth` is server-side; `signOut` from `next-auth/react` is client-side. `SignOutButton` is a client component and must use the `/react` import. Initially confused the two.

**AI output accepted as-is**: Auth config, login page, proxy middleware  
**AI output corrected**: File renamed `middleware.ts` → `proxy.ts`, clarified client vs server `signOut` import

---

## Phase 7 — Multi-City Support

**AI role**: Code generation  
**Human role**: Review of route structure decision

Refactored from single-city flat routes to city-scoped routes:

```
Before                          After
──────                          ─────
/                               /                    (city grid)
/admin                          /cities/[id]         (public dashboard)
/admin/settings                 /admin               (city list)
/admin/actions/new              /admin/cities/new
/admin/actions/[id]/edit        /admin/cities/[id]
/admin/import                   /admin/cities/[id]/settings
                                /admin/cities/[id]/actions/new
                                /admin/cities/[id]/actions/[actionId]/edit
                                /admin/cities/[id]/import
```

All server actions updated to redirect to city-scoped paths. `DeleteActionButton` updated to pass `cityId`. `DeleteCityButton` added as a new client component.

**AI output accepted as-is**: Full route restructure, all new pages, updated actions  
**No corrections needed** in this phase

---

## Phase 8 — Emissions Projection Chart

**AI role**: Code generation  
**Human role**: Review of chart data logic

Added `EmissionsChart` client component using Recharts. Two lines:
- **Required pace** (dashed grey): linear decline from baseline to 0 by target year
- **Projected** (solid green): stepped — drops each year a new action starts

Data calculation:
```ts
required = baseline * (1 - yearsElapsed / yearsTotal)   // smooth line
projected = baseline - sum(actions where startYear <= year) // step function
```

**Issue — Recharts Tooltip `formatter` type**  
Recharts' `Formatter` type is strict — `value` and `name` can be `undefined`. Required an `as any` cast on the formatter function to satisfy TypeScript without losing functionality.

**AI output accepted as-is**: Chart component structure, data calculation logic  
**AI output corrected**: Tooltip formatter type cast

---

## Phase 9 — Search, Filter & Sort

**AI role**: Code generation  
**Human role**: Review

Two client components added:
- `FilteredPublicActions` — search + sector + status filter on the public dashboard
- `FilteredAdminActions` — same filters + sortable column headers on the admin table

Sort state: `{ sortKey: SortKey, sortDir: "asc" | "desc" }`. Clicking an active column flips direction; clicking a new column resets to ascending. Sort applies after filtering. Default: start year ascending.

**AI output accepted as-is**: Both components, full filter and sort logic  
**No corrections needed** in this phase

---

## LLM Feature: Data Flow

```
Admin pastes free text
        ↓
POST /api/extract-action
        ↓
Anthropic claude-haiku-4-5-20251001
  → structured JSON (title, sector, reduction, status, startYear)
        ↓
Client renders editable review form (pre-filled with AI values)
        ↓
Admin reviews, edits if needed, clicks Save
        ↓
importAction (server action) → Prisma → SQLite
        ↓
Redirect to /admin/cities/[id]
```

Human is always in the loop — AI output is never persisted without explicit admin approval.

---

## Phase 10 — Human-Driven UX Iterations

**AI role**: Implementation on request  
**Human role**: Design decisions, feedback, rejection of AI defaults

After the core features were built, the human developer drove a series of UX refinements based on direct observation of the running app. These were not AI-initiated — each came from the human noticing a problem or having a clearer vision for the interaction.

### Duplicate action prevention
**Human decision**: Noticed the app allowed saving two actions with the same title for the same city.  
**Implementation**: `isDuplicate()` helper added to `lib/actions.ts`, checking existing titles case-insensitively before `createAction`, `updateAction`, and `importAction`. Error returned via `useActionState` so the form stays filled rather than resetting on redirect. Edit action allows keeping its own title (excludes self from the check).

### Merging "Import from Text" into "Add Action"
**Human decision**: Having two separate entry points ("+ Add Action" and "Import from Text" buttons side by side) was confusing. The human wanted a single entry point where the import option is a natural extension of creating an action.  
**Implementation**: New Action page refactored to a tabbed client component (`NewActionClient`) with "Fill in manually" and "Import from text" tabs. After extraction, the form tab is auto-selected with pre-filled values. Standalone import route (`/admin/cities/[id]/import`) removed entirely.

### Delete confirmation UX — three iterations
The confirmation dialog went through three rounds based on human feedback:

1. **AI default**: `window.confirm()` browser dialog — rejected by human as visually jarring and off-brand
2. **Inline "Delete? Yes / No"** in the table row — rejected because it caused table layout shift when the cell content changed width
3. **Custom modal overlay** — accepted. Human then requested: wider modal for long titles, action title shown in a highlighted box, red header bar with warning icon, blurred backdrop, cascading delete warning for cities, and button copy changed to "Yes, delete"

### City card sector display — three iterations
The sector representation on the public city grid cards also went through multiple rounds:

1. **AI default**: Small colored dots only — human found them unclear ("not clear why they are there")
2. **Numbered circle badges** (count inside colored circle + sector name) — human found them too heavy and visually dominant for a summary card
3. **Compact dot + label line** — accepted: `● 9 actions · ● transport · ● energy · ● buildings` — keeps the color coding, adds readable context, stays compact

### Long title and badge wrapping fixes
**Human observation**: After adding a long-text action via the import flow, the admin table broke — titles overflowed their cells and "in progress" status badges wrapped to two lines.  
**Fixes**: Title cell capped at `max-w-xs` with `truncate` + native tooltip for full text on hover. Sector/status badges and CO₂ reduction column set to `whitespace-nowrap`.

### LLM extraction improvements
**Human-requested hardening** (three separate requests):
- Input length limit (3000 chars) with live character counter in the textarea — prevents expensive/slow API calls on pasted documents
- Output validation (`sanitize()` function) — ensures Claude can never return an invalid sector, status, negative reduction, or out-of-range year
- Tool use instead of regex JSON parsing — `tool_choice` forces structured output, eliminating the fragile `\{[\s\S]*\}` regex entirely
- Mock mode — when `ANTHROPIC_API_KEY` is not set, keyword-based extraction simulates the AI flow so the feature is demonstrable without API credits

---

## Phase 11 — AI-Powered Action Suggestions for Off-Track Cities

**Origin**: Human developer suggestion  
**AI role**: API design, prompt engineering, full implementation  
**Human role**: Feature concept, UX direction

### Motivation

The human developer identified a gap: the admin could *see* a city was off-track via the red badge, but had no guidance on what to do about it. The suggestion was to use the existing LLM integration to proactively recommend actions — closing the loop between the diagnostic (off-track) and the remedy (add relevant actions).

### How it works

```
Admin opens an off-track city (/admin/cities/[id])
        ↓
Red banner appears: "This city is off track — X t/yr gap"
        ↓
Admin clicks "Get suggestions →"
        ↓
POST /api/suggest-actions { cityId }
        ↓
Server loads city: baseline, target, existing actions, sectors covered
Calculates: gap = requiredPerYear - totalReduction
        ↓
Anthropic claude-haiku (tool use)
  → 2-3 structured suggestions (title, sector, reduction, rationale, startYear)
  Prompt includes: gap size, existing sectors, existing action titles
  (to avoid duplicates and target uncovered sectors)
        ↓
Suggestion cards rendered inline with rationale and "Add this action →"
        ↓
Clicking "Add" navigates to /admin/cities/[id]/actions/new?title=...&sector=...
NewActionPage reads query params → pre-fills form on "Fill in manually" tab
Admin reviews, edits if needed, saves
```

### Key design decisions

- **Suggestions only shown for off-track cities** — no noise for admins already on track
- **Rationale included per suggestion** — Claude explains *why* each action fits this specific city's gap and sector profile, not just a generic list
- **Human review always required** — clicking "Add" navigates to the form pre-filled, never saves directly
- **Prioritises uncovered sectors** — prompt explicitly lists existing sectors so Claude targets gaps
- **Existing action titles sent** — prevents Claude suggesting duplicates of what's already there
- **Mock mode** — when no API key is set, gap-aware keyword-based suggestions are returned so the feature is demonstrable

### Files added/modified

| File | Change |
|------|--------|
| `app/api/suggest-actions/route.ts` | New API route — loads city, calculates gap, calls Claude with tool use |
| `app/components/SuggestActionsButton.tsx` | New client component — banner, loading state, suggestion cards |
| `app/admin/cities/[id]/page.tsx` | Renders `SuggestActionsButton` when `!onTrack` |
| `app/admin/cities/[id]/actions/new/page.tsx` | Reads `searchParams` and passes `prefill` to `NewActionClient` |
| `app/admin/cities/[id]/actions/new/NewActionClient.tsx` | Accepts `prefill` prop as initial defaults state |

### AI output accepted as-is
Full implementation — route, component, mock mode, query param pre-fill flow.

### No corrections needed in this phase

---

## What AI Accelerated

- **Boilerplate elimination**: Scaffold, schema, form components, and server actions generated in minutes rather than hours
- **Pattern consistency**: All CRUD forms and routes follow the same shape without drift
- **Refactoring at scale**: The multi-city route restructure (16 files changed) was generated correctly in one pass
- **Prompt engineering**: The extraction prompt was reasoned through conversationally rather than by trial-and-error in isolation

## Where AI Needed Correction

- **Version-specific APIs**: Prisma 7 breaking changes were not in training data — required 3 correction cycles
- **React 19 hooks**: `useActionState` type mismatch required understanding the difference between form actions and state reducers
- **Next.js Server/Client boundary**: Event handlers in server components caught at build time
- **Next.js 16 conventions**: `middleware.ts` → `proxy.ts` rename only surfaced as a build warning
- **Recharts TypeScript**: Overly strict generic types on `Tooltip.formatter` required an `any` cast

## Time Breakdown (actual)

### Required by the assignment (~2 hrs 10 min)

| Task | Time | Notes |
|------|------|-------|
| Project setup + Prisma schema + seed data | ~45 min | +15 min due to Prisma 7 breaking changes |
| Admin CRUD (city settings, action add/edit/delete) | ~40 min | |
| LLM free-text import flow | ~20 min | |
| Public dashboard (summary cards, progress bar, sector breakdown, on-track indicator) | ~25 min | |

### Stretch goals from the assignment (~1 hr 40 min)

| Task | Time | Notes |
|------|------|-------|
| Persistence — SQLite via Prisma 7 + libsql | included in setup | |
| Admin authentication — Auth.js v5 credentials | ~30 min | |
| Multiple cities — full city-scoped route refactor | ~45 min | |
| Emissions projection chart — Recharts, required vs projected lines | ~25 min | |

### Additional features beyond the assignment (~2 hrs 10 min)

| Task | Time | Notes |
|------|------|-------|
| Search, filter & sort on action tables | ~20 min | |
| Duplicate action prevention with inline error | ~20 min | |
| AI action suggestions for off-track cities | ~30 min | Human-initiated feature |
| LLM hardening (char limit, output validation, tool use, mock mode) | ~20 min | |
| UX iterations (delete modal, import merge, card UI, sector display) | ~40 min | Multiple human feedback rounds |
| Status summary chips, admin card grid consistency | ~15 min | |
| Docs + README (AI-workflow.md, test plan) | ~25 min | |

### Summary

| Category | Time |
|----------|------|
| Required tasks | ~2 hrs 10 min |
| Stretch goals | ~1 hr 40 min |
| Additional beyond scope | ~2 hrs 10 min |
| **Total** | **~6 hrs** |

---

## Test Plan

Manual test cases. Seed data: Greenville (500k t, 2035), Riverside (1.2M t, 2040), Maplewood (280k t, 2032).

### 1. City Grid (`/`)

| # | Scenario | Expected |
|---|----------|----------|
| 1.1 | Home loads | Shows 3 city cards: Greenville, Riverside, Maplewood |
| 1.2 | On-track badge — green | Greenville and Riverside show green "On track" |
| 1.3 | On-track badge — red | Maplewood shows red "Off track" (134k t/yr planned < 140k t/yr required for 2028 target) |
| 1.4 | Sector summary line | Each card shows `N actions · ● sector · ● sector …` with colored dots and names |
| 1.5 | Sector dot colors | Transport = blue, energy = yellow, buildings = orange, waste = red, land use = green |
| 1.6 | Only active sectors shown | Only sectors with at least one action appear on the card |
| 1.7 | Card hover — on track | Border and city name turn green |
| 1.7b | Card hover — off track | Border and city name turn red |
| 1.8 | City card link | Clicking the card navigates to `/cities/[id]` |
| 1.9 | No cities | Shows "No cities configured yet" |

### 2. Public City Dashboard (`/cities/[id]`)

| # | Scenario | Expected |
|---|----------|----------|
| 2.1 | Dashboard loads | Shows summary cards, progress bar, chart, sector breakdown, action list |
| 2.2 | On-track card | Green (Greenville/Riverside) or red (Maplewood) |
| 2.3 | Emissions chart | Two lines: dashed grey (required) and solid green (projected) with step drops |
| 2.4 | Filter by sector | Only matching actions shown, count updates |
| 2.5 | Filter by status | Only matching actions shown |
| 2.6 | Search by title | Live filter as you type |
| 2.7 | Clear filters | All actions restored |
| 2.8 | Invalid city id | 404 page |

### 3. Authentication

| # | Scenario | Expected |
|---|----------|----------|
| 3.1 | Visit `/admin` unauthenticated | Redirected to `/login` |
| 3.2 | Wrong credentials | Red error box "Invalid username or password" |
| 3.3 | Correct credentials | Redirected to `/admin` |
| 3.4 | Already logged in, visit `/login` | Redirected to `/admin` |
| 3.5 | Sign out | Redirected to `/login`, `/admin` no longer accessible |
| 3.6 | Direct URL after logout | Redirected to `/login?callbackUrl=...` |

### 4. Admin — City Management (`/admin`)

| # | Scenario | Expected |
|---|----------|----------|
| 4.1 | City list loads | Card grid matches public view — progress bar, on-track badge, status chips, sector dots |
| 4.2 | On-track hover | Green border and city name on hover |
| 4.3 | Off-track hover | Red border and city name on hover (Maplewood) |
| 4.4 | Create city | Fill form, save → redirected to new city's admin page |
| 4.5 | Delete city | Styled modal shows city name + cascade warning → confirm → removed |
| 4.6 | Cancel delete | Modal dismissed, city remains |

### 5. Admin — Action CRUD (`/admin/cities/[id]`)

| # | Scenario | Expected |
|---|----------|----------|
| 5.1 | Table loads | All actions shown with sector/status badges |
| 5.2 | Search | Live filter by title |
| 5.3 | Filter sector | Only matching sector shown |
| 5.4 | Filter status | Only matching status shown |
| 5.5 | Sort by title | Alphabetical asc/desc |
| 5.6 | Sort by CO₂ reduction | Numeric asc/desc |
| 5.7 | Sort by start year | Numeric asc/desc (default) |
| 5.8 | Filtered total | Footer shows sum of visible rows only |
| 5.9 | Add action | Form saves, redirects back, new row appears |
| 5.10 | Duplicate title on add | Inline red error shown, form stays filled |
| 5.11 | Edit action | Changes saved, table reflects update |
| 5.12 | Edit keeps same title | Allowed — action is not a duplicate of itself |
| 5.13 | Edit to duplicate title | Inline red error shown |
| 5.14 | Delete action | Modal with action title → confirm → row removed |
| 5.15 | Cancel delete | Modal dismissed, action remains |
| 5.16 | No actions | "No actions yet" message shown |

### 6. LLM Import (via "Import from text" tab on `/admin/cities/[id]/actions/new`)

| # | Scenario | Expected |
|---|----------|----------|
| 6.1 | Tab visible | "Fill in manually" and "Import from text" tabs shown on New Action page |
| 6.2 | Happy path | Paste policy text → click Extract → auto-switches to form tab with pre-filled values and green banner |
| 6.3 | Review and edit | Change sector before saving → saved action uses edited value, not AI guess |
| 6.4 | Discard | Switch back to import tab, form resets |
| 6.5 | Empty textarea | Extract button disabled |
| 6.6 | Text over 3000 chars | Counter turns red, Extract button disabled |
| 6.7 | API error | Readable error message shown, not raw JSON |
| 6.8 | No API key | Yellow demo mode banner shown, keyword-based extraction runs instead |
| 6.9 | Duplicate title | Error shown inline after save attempt, form stays filled |

### 7. AI Action Suggestions (`/admin/cities/[id]` — off-track cities only)

| # | Scenario | Expected |
|---|----------|----------|
| 7.1 | On-track city | No suggestion banner shown |
| 7.2 | Off-track city | Red banner shows gap in t/yr with "Get suggestions →" button |
| 7.3 | Get suggestions | Expands panel with 2–3 suggestion cards (title, sector, rationale, reduction, year) |
| 7.4 | No API key | Yellow "Demo mode" badge shown, keyword-based suggestions generated |
| 7.5 | Add this action | Navigates to `/actions/new` with form pre-filled and green banner |
| 7.6 | Duplicate suggestion title | Inline error on save, form stays filled |
| 7.7 | Dismiss | Panel closes, banner returns to collapsed state |

### 8. Edge Cases

| # | Scenario | Expected |
|---|----------|----------|
| 8.1 | Zero actions | Progress 0%, chart flat, sector breakdown empty, suggestion banner shown if off-track |
| 8.2 | Reductions exceed baseline | Progress bar capped at 100%, on-track green |
| 8.3 | Target year = current year | yearsLeft = 1, almost certainly off-track |
| 8.4 | Non-existent city | `/cities/9999` → 404 |
| 8.5 | Non-existent action edit | `/admin/cities/1/actions/9999/edit` → 404 |

### Known Limitations

- **On-track logic** treats all actions equally regardless of status — a "planned" action counts the same as "completed". A production version would weight by status or project year-by-year.
- **LLM extraction** falls back to `0` for unknown reductions rather than asking the admin to estimate.
- **No brute-force protection** on the login form — credentials auth has no rate limiting out of the box.
- **JWT sessions cannot be revoked early** — valid until expiry (30 days). A database session strategy would fix this.
