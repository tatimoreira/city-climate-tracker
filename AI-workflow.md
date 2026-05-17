# AI Workflow Documentation

## Overview

This document captures how AI tools were used throughout the development of the City Climate Action Tracker, including prompts, decisions, where AI output was accepted as-is, and where it needed correction.

---

## Tool Setup

- **AI coding assistant**: Claude Code (claude-sonnet-4-6) via the CLI
- **LLM API for feature**: Anthropic API (`claude-haiku-4-5-20251001`)
- **Workflow**: Conversational pair-programming — architecture first, then iterative implementation with commits at meaningful milestones

---

## Phase 1 — Architecture Planning

**AI role**: Brainstorming and decision support  
**Human role**: Final decision

Before writing any code, Claude was asked to present architecture options with time estimates. Three options were surfaced:
- Option A: Next.js App Router + TypeScript + Tailwind + Prisma/SQLite + Anthropic
- Option B: Vite + React SPA + Express proxy
- Option C: Remix (familiar from existing portfolio)

**Decision**: Option A was chosen because it matches OEF's tech stack (Next.js, React, TypeScript) and App Router's Server Actions eliminate the need for a separate API layer for LLM calls.

**Prompt used**:
> "I have an assignment for a recruitment process, I want you to provide architecture approaches with time estimates and start to document all the AI usage and flow into an AI-workflow.md file…"

**AI output accepted as-is**: The three-option breakdown and time estimate table.  
**Human decision**: Chose Option A over the others.

---

## Phase 2 — Project Scaffold & Data Layer

**AI role**: Code generation  
**Human role**: Review, correction of tool/version issues

Claude scaffolded the Next.js project, initialized Prisma 7, and defined the data schema (`City`, `ClimateAction` models).

### Unexpected issues encountered (and how they were resolved)

**Issue 1 — Prisma 7 breaking changes**  
Prisma 7 no longer accepts `url` in `schema.prisma`. The `url` must live in `prisma.config.ts`, and the `PrismaClient` constructor requires a driver adapter instead of a connection string.

- AI initially generated Prisma 5-style config
- Required two correction cycles: first moving `url` to `prisma.config.ts`, then discovering `Datasource` type doesn't support `adapter` — only the `PrismaClient` constructor does
- Resolution: `PrismaLibSql` adapter passed to `PrismaClient({ adapter })` in `lib/db.ts`; `prisma.config.ts` uses `url` for migrations only

**Issue 2 — Generated Prisma client path**  
Prisma 7 generates to `app/generated/prisma/` with no `index.ts`. Import needed to be `../app/generated/prisma/client` (relative), not `@/generated/prisma`.

**Issue 3 — Two SQLite files**  
Seed script initially pointed to `file:./prisma/dev.db` while migrations used `file:./dev.db`. Fixed by aligning both to `file:./dev.db` per the `.env` value.

**AI output accepted as-is**: Schema models, seed data shape, migration workflow  
**AI output corrected**: Prisma config structure (3 iterations), import paths, DB URL consistency

---

## Phase 3 — Admin CRUD

**AI role**: Code generation  
**Human role**: Review

Claude generated:
- `lib/actions.ts` — all server actions (`upsertCity`, `createAction`, `updateAction`, `deleteAction`, `importAction`)
- `app/admin/page.tsx` — action list table with edit/delete
- `app/admin/settings/page.tsx` — city settings form
- `app/admin/actions/new/page.tsx` — new action form
- `app/admin/actions/[id]/edit/page.tsx` — edit action form
- `app/components/ActionForm.tsx` — shared form component

**Issue — `useActionState` wrong signature**  
`ActionForm` initially used `useActionState(action, undefined)` but server actions that accept `FormData` don't match the `useActionState` type signature (which expects `(prevState, payload)`). Since our actions always redirect on success, `useActionState` was unnecessary. Replaced with `useFormStatus()` in a `SubmitButton` sub-component.

**Issue — Event handler in Server Component**  
The delete button's `onClick` confirm dialog can't live in a server component. Extracted to `DeleteActionButton` client component.

**AI output accepted as-is**: All form structure, server action logic, table layout  
**AI output corrected**: `useActionState` → `useFormStatus`, extracted delete button to client component

---

## Phase 4 — LLM Extraction Feature

**AI role**: Code generation + prompt engineering  
**Human role**: Review of extraction prompt quality

### API Route (`app/api/extract-action/route.ts`)

Claude generated the Anthropic API call. Key decisions in the extraction prompt:

```
Extract a climate action from the following text and return ONLY a JSON object with these fields:
- title: string (concise name for the action)
- sector: one of "transport", "energy", "buildings", "waste", "land use"
- estimatedReduction: number (estimated annual CO2 reduction in tons/year; use 0 if unknown)
- status: one of "planned", "in_progress", "completed"
- startYear: number (4-digit year; use {currentYear} if unknown)
```

**Design decisions**:
- Used `claude-haiku-4-5-20251001` (fastest/cheapest for structured extraction)
- Instructed model to use `0` for unknown reductions rather than null (avoids type issues)
- Regex match `\{[\s\S]*\}` to extract JSON even if model adds surrounding text
- Admin must review and edit before saving — AI output is never saved directly

### Import UI (`app/admin/import/ImportClient.tsx`)

Client component with three states: input → loading → review form. The review form is pre-filled with extracted values but fully editable before the admin commits.

**AI output accepted as-is**: Full extraction route and client component  
**No corrections needed** in this phase

---

## Phase 5 — Public Dashboard

**AI role**: Code generation  
**Human role**: Review of on-track logic

Claude generated the full public dashboard including:
- Summary cards (baseline, total reduction, target year with on-track color)
- Progress bar
- Sector breakdown with proportional bars
- Full action list with sector/status badges

**On-track logic**:
```
requiredReductionPerYear = baselineEmissions / yearsLeft
onTrack = totalReduction >= requiredReductionPerYear
```

This is a simplified linear model — it asks "does the sum of all planned reductions meet the pace needed to reach zero by the target year?" A more precise model would account for which actions are completed vs. planned and project year-by-year.

**AI output accepted as-is**: Full dashboard layout and logic  
**Known limitation documented**: On-track calculation treats all actions equally regardless of status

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
Redirect to /admin
```

Human is always in the loop — AI output is never persisted without explicit admin approval.

---

## What AI Accelerated

- **Boilerplate elimination**: Project scaffold, Prisma schema, form components, and server actions were generated in minutes rather than hours
- **Pattern consistency**: All CRUD forms follow the same shape without drift
- **Prompt engineering**: The extraction prompt was reasoned through conversationally rather than by trial-and-error in isolation

## Where AI Needed Correction

- **Version-specific APIs**: Prisma 7 breaking changes were not in training data; required iterative debugging
- **React 19 hooks**: `useActionState` type mismatch required understanding the difference between form actions and state reducers
- **Next.js Server/Client boundary**: Event handlers in server components caught at build time

## Time Breakdown (actual)

| Phase | Planned | Actual |
|-------|---------|--------|
| Setup + schema + seed | 30 min | ~45 min (Prisma 7 issues) |
| Admin CRUD | 75 min | ~40 min |
| LLM import flow | 45 min | ~20 min |
| Public dashboard | 60 min | ~25 min |
| Docs + polish | 30 min | ongoing |

Prisma 7's breaking changes were the main time sink. Once the adapter pattern was understood, subsequent code generation was fast and mostly correct on the first pass.

---

## Test Plan

Manual test cases for each feature area. All tests use the Greenville seed dataset (500,000 t baseline, 2035 target, 6 actions totalling 128,000 t/yr).

### 1. Public Dashboard (`/`)

| # | Scenario | Steps | Expected |
|---|----------|-------|----------|
| 1.1 | Dashboard loads with data | Open `/` | Shows "Greenville", baseline 500k t, total 128k t, target 2035 |
| 1.2 | On-track indicator | Open `/` | Green card — 128k t/yr > 55,556 t/yr required |
| 1.3 | Progress bar | Open `/` | Bar at ~25.6% of baseline |
| 1.4 | Sector breakdown | Open `/` | 5 sectors shown with proportional bars (transport, energy, buildings, waste, land use) |
| 1.5 | Action list | Open `/` | All 6 actions listed with sector badge, status badge, and reduction figure |
| 1.6 | No city configured | Delete city via DB, open `/` | Shows "No city data available yet" message |

### 2. Admin — City Settings (`/admin/settings`)

| # | Scenario | Steps | Expected |
|---|----------|-------|----------|
| 2.1 | Edit city | Change name to "Springfield", save | Redirects to `/admin`, header shows "Springfield" |
| 2.2 | Update baseline | Change to 1,000,000, save | Public dashboard recalculates progress % |
| 2.3 | Update target year | Change to 2030, save | On-track indicator recalculates |
| 2.4 | Required fields | Submit empty name | Browser validation blocks submit |

### 3. Admin — Action CRUD (`/admin`)

| # | Scenario | Steps | Expected |
|---|----------|-------|----------|
| 3.1 | View actions | Open `/admin` | Table shows all 6 Greenville actions with sector/status badges |
| 3.2 | Add action | Click "+ Add Action", fill form, save | New row appears in table, total reduction updates |
| 3.3 | Edit action | Click "Edit" on any action, change title, save | Table reflects updated title |
| 3.4 | Change status | Edit action, change status to "completed", save | Status badge updates |
| 3.5 | Delete action | Click "Delete", confirm | Action removed from table, total reduction updates |
| 3.6 | Cancel delete | Click "Delete", dismiss confirm dialog | Action remains in table |
| 3.7 | Required fields | Submit add form with empty title | Browser validation blocks submit |
| 3.8 | No city | Access `/admin` with no city configured | Shows "Set up a city first" warning |

### 4. LLM Import (`/admin/import`)

| # | Scenario | Steps | Expected |
|---|----------|-------|----------|
| 4.1 | Happy path | Paste: *"The city will launch 50 EV charging stations across public lots starting 2025, cutting transport emissions by 20,000 tons/yr"*, click Extract | Review form pre-filled: sector=transport, reduction=20000, startYear=2025 |
| 4.2 | Vague text | Paste: *"We plan to do something green next year"* | Extracts best guess; reduction likely 0; admin can correct |
| 4.3 | Review and edit | Extract any text, change the sector in the review form, save | Saved action uses the edited sector, not the AI guess |
| 4.4 | Discard | Extract text, click "Discard" | Review form disappears, no action saved |
| 4.5 | Empty input | Leave textarea blank | "Extract with AI" button is disabled |
| 4.6 | API error | Use invalid API key | Red error box shows readable message, not raw JSON |

### 5. Edge Cases

| # | Scenario | Expected |
|---|----------|----------|
| 5.1 | Zero actions | Progress bar at 0%, sector breakdown empty, on-track red |
| 5.2 | Target year = current year | `yearsLeft = 1`, threshold = full baseline — almost certainly off-track |
| 5.3 | Reductions exceed baseline | Progress bar capped at 100%, on-track green |
| 5.4 | Non-existent action edit | `/admin/actions/9999/edit` | Next.js `notFound()` → 404 page |

### Known Limitations (out of scope for this exercise)

- **On-track logic** treats all actions equally regardless of status — a "planned" action counts the same as "completed". A production version would weight by status or project year-by-year.
- **Single city** — no multi-city support (listed as stretch goal).
- **No authentication** — admin routes are publicly accessible (listed as stretch goal).
- **LLM extraction** falls back to 0 for unknown reductions rather than prompting the user to estimate.
