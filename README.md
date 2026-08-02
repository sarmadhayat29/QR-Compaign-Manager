# Pulse — QR Campaign Manager

Agency-first platform for managing, monitoring, and reporting on QR campaigns.
**Not another QR generator.**

## Stack ($0 / open source)

- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (Auth + Postgres free tier)
- TanStack Query, Zod, React Hook Form, Recharts, pdf-lib
- Rule-based insights (LLM-ready interface — no paid AI)

## Phases shipped

1. Foundation — auth, schema, design system, dashboard shell  
2. Clients, campaigns, QR download, redirects + UTM, team invites  
3. Analytics charts, campaign overview, health monitoring  
4. Reports, PDF, private share links, summary caps  
5. Security headers, rate limits, tests, CI, deployment docs  

## Setup

```bash
cp .env.example .env.local
# Fill Supabase URL, anon key, service role key
```

Run **all** SQL files in `supabase/migrations/` (001 → 006) in the Supabase SQL Editor.

```bash
npm install
npm run dev
```

Production checklist: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)  
Security: [docs/SECURITY.md](docs/SECURITY.md)  
Testing: [docs/TESTING.md](docs/TESTING.md)

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local development |
| `npm run build` / `start` | Production build & serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests (Vitest) |
| `npm run ci` | lint + typecheck + test + build |

## Folder map

```
src/
  app/               # routes (marketing, auth, app, APIs, share)
  components/        # UI + layout
  features/          # domain modules
  lib/               # supabase, security, utils
  types/
supabase/migrations/
docs/
.github/workflows/
```

## Product principles

- Campaign management > QR generation  
- Trust: printed redirects must not silently die  
- Insights are rule-based in MVP; swap LLM later via `setInsightsProvider`  
- Built for agencies paying **$29–59/mo** after launch  
