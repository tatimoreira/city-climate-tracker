# City Climate Action Tracker

A web app for city climate teams to manage climate actions and for the public to track progress toward net zero.

## Stack

- **Next.js 16** (App Router, Server Actions, TypeScript)
- **Tailwind CSS 4**
- **Prisma 7** + SQLite (via libsql adapter)
- **Anthropic API** (claude-haiku — free-text import + AI action suggestions)
- **Auth.js v5** (credentials-based admin authentication)
- **Recharts** (emissions projection chart)

## Setup

```bash
npm install
npx prisma migrate dev
npm run db:seed      # loads Greenville, Riverside, and Maplewood sample data
npm run dev
```

Copy `.env` and fill in your values before running:

```
DATABASE_URL="file:./dev.db"
ANTHROPIC_API_KEY=""        # optional — features run in demo mode without it
AUTH_SECRET=""              # any random string, e.g. openssl rand -base64 32
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="your-password"
```

Open [http://localhost:3000](http://localhost:3000) for the public dashboard.
Open [http://localhost:3000/admin](http://localhost:3000/admin) for the admin panel (requires login).

> **No API key?** Both AI features (import and suggestions) fall back to a keyword-based demo mode so the full UI flow is testable without Anthropic credits.

---

## Features

### Core requirements

| Feature | Route |
|---|---|
| Set city baseline emissions and net zero target year | `/admin/cities/[id]/settings` |
| Add, edit, delete climate actions | `/admin/cities/[id]` |
| AI free-text import — paste policy text, Claude extracts a structured action for review | Tab on `/admin/cities/[id]/actions/new` |
| Public dashboard — summary cards, progress bar, sector breakdown, on-track indicator | `/cities/[id]` |

### Stretch goals (all implemented)

| Feature | Details |
|---|---|
| **Emissions projection chart** | Line chart showing required pace (dashed) vs projected reductions (stepped) year by year. Built with Recharts. |
| **Persistence** | SQLite via Prisma 7 + libsql adapter. All data survives server restarts. |
| **Multiple cities** | Full multi-city support. Public home shows a city grid; each city has its own dashboard and admin section. |
| **Admin authentication** | Auth.js v5 credentials login protects all `/admin` routes via `proxy.ts`. Session as signed JWT cookie. |

### Additional features

| Feature | Details |
|---|---|
| **AI action suggestions** | Off-track cities show a "Get suggestions" banner. Claude analyses the emissions gap and existing sectors, then suggests 2–3 targeted actions the admin can add with one click. |
| **Duplicate prevention** | Creating or editing an action rejects titles that already exist for that city (case-insensitive). Error shown inline, form stays filled. |
| **Search, filter & sort** | Live search by title, sector and status filters, sortable column headers on the admin table. |
| **Status summary chips** | Admin city page shows completed / in progress / planned action counts above the table. |
| **Status-aware UX** | City cards use green or red hover/border/text depending on on-track status. Admin and public grids are visually consistent. |
| **Custom delete modal** | Styled confirmation modal with action/city name displayed — no browser `confirm()` dialog. |
| **LLM hardening** | Input length limit (3000 chars with live counter), output validation, Anthropic tool use for structured extraction, mock mode when no API key. |
| **Seed data** | Three cities: Greenville (on track), Riverside (on track), Maplewood (off track — demonstrates the suggestion feature). |

---

## Route Map

```
/                                        City grid — all cities
/cities/[id]                             Public dashboard for a city
/login                                   Admin sign in

/admin                                   City list — card grid (auth required)
/admin/cities/new                        Create a city
/admin/cities/[id]                       Manage a city's actions
/admin/cities/[id]/settings              Edit city name, baseline, target year
/admin/cities/[id]/actions/new           Add action (manual or AI import tab)
/admin/cities/[id]/actions/[id]/edit     Edit an action

/api/extract-action                      LLM free-text extraction endpoint
/api/suggest-actions                     LLM gap-aware action suggestion endpoint
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | SQLite path, e.g. `file:./dev.db` |
| `ANTHROPIC_API_KEY` | Enables live AI features (import + suggestions). Falls back to demo mode if unset. |
| `AUTH_SECRET` | Signs session JWTs — use a long random string in production |
| `ADMIN_USERNAME` | Admin login username |
| `ADMIN_PASSWORD` | Admin login password |

---

## AI Workflow

See [AI-workflow.md](./AI-workflow.md) for a full account of how AI tools were used throughout development — architecture decisions, prompts, human-driven UX iterations, corrections made, and a manual test plan.
