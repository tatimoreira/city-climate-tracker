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
