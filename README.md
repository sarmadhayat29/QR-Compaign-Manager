# Vyru — QR Code Generator

Free, private QR Code Generator. Create URL, Text, Email, Phone, SMS, WiFi, and vCard codes with live preview, styling, logo overlay, and PNG / SVG / PDF download.

Campaign Manager features (accounts, analytics, dynamic QR, reports) remain in the codebase for a later phase and are not required to use the generator.

## Stack ($0 / open source)

- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- `qrcode` + `pdf-lib` (client-side generation)
- Dark / light mode via `next-themes`

Optional later: Supabase-backed Campaign Manager under `/dashboard`.

## Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — the generator works with no env vars.

Optional Campaign Manager: copy `.env.example` → `.env.local`, add Supabase keys, run migrations in `supabase/migrations/`. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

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
  app/(marketing)/   # primary landing + QR Generator at /
  app/(app)/         # deferred Campaign Manager routes
  features/generator # V1 generator (payloads, compose, UI)
  features/*         # campaigns, reports, … (modular, deferred)
  lib/qr.ts          # shared QR render helpers
docs/
  VYRU_DESIGN.md     # Research, design system, UX plan
  AUDIT_V1.md        # V1 pivot audit
```

## V1 scope

- Types: URL, Text, Email, Phone, SMS, WiFi, vCard
- Live preview, colors, size, error correction, logo
- Download PNG / SVG / PDF, copy encoded content
- Responsive + dark/light mode

Deferred: auth, analytics, dynamic redirects, campaigns, AI.

Design system: [docs/VYRU_DESIGN.md](docs/VYRU_DESIGN.md) · Audit: [docs/AUDIT_V1.md](docs/AUDIT_V1.md)
