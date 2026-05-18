# City Climate Action Tracker

A web app for city climate teams to manage climate actions and for the public to track progress toward net zero.

## Stack

- **Next.js 16** (App Router, Server Actions, TypeScript)
- **Tailwind CSS 4**
- **Prisma 7** + SQLite (via libsql adapter)
- **Anthropic API** (claude-haiku — free-text action extraction)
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
ANTHROPIC_API_KEY=""        # required for AI import feature
AUTH_SECRET=""              # any random string
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="your-password"
```

Open [http://localhost:3000](http://localhost:3000) for the public dashboard.
Open [http://localhost:3000/admin](http://localhost:3000/admin) for the admin panel (requires login).

---

## Features

### Core requirements

| Feature | Route |
|---|---|
| Set city baseline emissions and net zero target year | `/admin/cities/[id]/settings` |
| Add, edit, delete climate actions | `/admin/cities/[id]` |
| AI free-text import — paste policy text, Claude extracts a structured action for review | `/admin/cities/[id]/import` |
| Public dashboard — summary cards, progress bar, sector breakdown, on-track indicator | `/cities/[id]` |

### Stretch goals (all implemented)

| Feature | Details |
|---|---|
| **Emissions projection chart** | Line chart on the public dashboard showing required pace (dashed) vs projected reductions (stepped) year by year. Built with Recharts. |
| **Persistence** | SQLite database via Prisma 7 + libsql adapter. All data survives restarts. |
| **Multiple cities** | Full multi-city support. Public home page shows a city grid; each city has its own dashboard and admin section. |
| **Admin authentication** | Auth.js v5 credentials login protects all `/admin` routes. Session stored as a signed JWT cookie. |

### Additional features

| Feature | Details |
|---|---|
| **Search & filter actions** | Live search by title, filter by sector and status, on both public and admin views. |
| **Sortable admin table** | Click any column header (title, sector, CO₂ reduction, status, start year) to sort asc/desc. |
| **City comparison grid** | Public home page (`/`) shows all cities side by side with on-track badges, progress bars, and sector colour dots. |
| **Seed data** | Three sample cities (Greenville, Riverside, Maplewood) with realistic actions across all five sectors. |

---

## Route Map

```
/                              City grid — all cities
/cities/[id]                   Public dashboard for a city
/login                         Admin sign in

/admin                         City list (auth required)
/admin/cities/new              Create a city
/admin/cities/[id]             Manage a city's actions (search, filter, sort)
/admin/cities/[id]/settings    Edit city name, baseline, target year
/admin/cities/[id]/actions/new          Add an action manually
/admin/cities/[id]/actions/[id]/edit    Edit an action
/admin/cities/[id]/import      AI free-text import
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | SQLite path, e.g. `file:./dev.db` |
| `ANTHROPIC_API_KEY` | Required for the AI import feature |
| `AUTH_SECRET` | Secret used to sign session JWTs — any random string |
| `ADMIN_USERNAME` | Admin login username |
| `ADMIN_PASSWORD` | Admin login password |

---

## AI Workflow

See [AI-workflow.md](./AI-workflow.md) for a full account of how AI tools were used throughout development — architecture decisions, prompts, where output was accepted as-is, and where corrections were needed. Includes a manual test plan.
