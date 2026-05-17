# City Climate Action Tracker

A web app for city climate teams to manage climate actions and for the public to track progress toward net zero.

## Stack

- **Next.js 16** (App Router, Server Actions, TypeScript)
- **Tailwind CSS 4**
- **Prisma 7** + SQLite (via libsql adapter)
- **Anthropic API** (claude-haiku — free-text action extraction)

## Setup

```bash
npm install
npx prisma migrate dev
npm run db:seed      # loads sample San Jose data
npm run dev
```

Add your `ANTHROPIC_API_KEY` to `.env` before running.

Open [http://localhost:3000](http://localhost:3000) for the public dashboard.  
Open [http://localhost:3000/admin](http://localhost:3000/admin) for the admin panel.

## Features

### Admin (`/admin`)
- **City settings** — set baseline emissions and net zero target year
- **Action CRUD** — add, edit, delete climate actions (title, sector, reduction, status, start year)
- **AI import** — paste free text from a policy doc; Claude extracts a structured action for review before saving

### Public (`/`)
- Summary cards: baseline emissions, total planned reduction, on-track status (green/red)
- Progress bar toward net zero
- Sector breakdown with proportional bars
- Full action list with sector and status badges

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | SQLite path, e.g. `file:./dev.db` |
| `ANTHROPIC_API_KEY` | Required for the AI import feature |

## AI Workflow

See [AI-workflow.md](./AI-workflow.md) for a full account of how AI tools were used, which outputs were accepted, and where corrections were needed.
