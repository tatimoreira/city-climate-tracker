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

| Phase | Work done |
|-------|-----------|
| Setup + schema + seed | ~45 min (Prisma 7 issues added 15 min) |
| Admin CRUD | ~40 min |
| LLM import flow | ~20 min |
| Public dashboard | ~25 min |
| Authentication | ~30 min |
| Multi-city refactor | ~45 min |
| Emissions chart | ~25 min |
| Search, filter, sort | ~30 min |
| Docs + README | ~20 min |
| **Total** | **~5 hrs** |

---

## Test Plan

Manual test cases. Seed data: Greenville (500k t, 2035), Riverside (1.2M t, 2040), Maplewood (280k t, 2032).

### 1. City Grid (`/`)

| # | Scenario | Expected |
|---|----------|----------|
| 1.1 | Home loads | Shows 3 city cards with name, on-track badge, progress bar, sector dots |
| 1.2 | On-track badge | Greenville and Riverside green, Maplewood red |
| 1.3 | City card link | Clicking a card navigates to `/cities/[id]` |
| 1.4 | No cities | Shows "No cities configured yet" |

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
| 4.1 | City list loads | Table shows all 3 cities with baseline, target, action count |
| 4.2 | Create city | Fill form, save → redirected to new city's admin page |
| 4.3 | Delete city | Confirm prompt → city and all its actions removed |
| 4.4 | Cancel delete | City remains |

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
| 5.10 | Edit action | Changes saved, table reflects update |
| 5.11 | Delete action | Confirm → row removed, total updates |
| 5.12 | No actions | "No actions yet" message shown |

### 6. LLM Import (`/admin/cities/[id]/import`)

| # | Scenario | Expected |
|---|----------|----------|
| 6.1 | Happy path | Paste policy text → review form pre-filled with extracted values |
| 6.2 | Review and edit | Change sector before saving → saved action uses edited value |
| 6.3 | Discard | Review form cleared, no action saved |
| 6.4 | Empty textarea | Extract button disabled |
| 6.5 | API error | Readable error message shown, not raw JSON |

### 7. Edge Cases

| # | Scenario | Expected |
|---|----------|----------|
| 7.1 | Zero actions | Progress 0%, chart flat, sector breakdown empty |
| 7.2 | Reductions exceed baseline | Progress bar capped at 100%, on-track green |
| 7.3 | Target year = current year | yearsLeft = 1, almost certainly off-track |
| 7.4 | Non-existent city | `/cities/9999` → 404 |
| 7.5 | Non-existent action edit | `/admin/cities/1/actions/9999/edit` → 404 |

### Known Limitations

- **On-track logic** treats all actions equally regardless of status — a "planned" action counts the same as "completed". A production version would weight by status or project year-by-year.
- **LLM extraction** falls back to `0` for unknown reductions rather than asking the admin to estimate.
- **No brute-force protection** on the login form — credentials auth has no rate limiting out of the box.
- **JWT sessions cannot be revoked early** — valid until expiry (30 days). A database session strategy would fix this.
