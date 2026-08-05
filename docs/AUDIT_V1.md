# Architecture Audit V1 — Vyru / QR-code

**Date:** 2026-08-05  
**Scope:** Full-repo review of `D:\QR-code` (structure, architecture, UI/UX, security, tests, ops)  
**Status:** **Audit only — awaiting approval before any implementation**  
**Stance:** Keep the working QR generator. Prefer incremental improvements. Do not rewrite or replace `src/features/generator` unless a later product decision forces it.

> Prior draft (2026-08-02) documented the generator pivot and listed applied V1 work. This document is a **fresh** audit grounded in current code, not assumptions from that draft.

---

## Executive verdict

The repo is a **healthy dual-track Next.js 16 app**: a shippable, client-side QR generator at `/` (no Supabase required), plus a modular Campaign Manager under `(app)` that activates when Supabase is configured. Architecture and feature-folder conventions are sound. The highest-priority gaps are **security** (open redirect + health-check SSRF on redirects), **landing bundle weight** (`pdf-lib` eager import), and **housekeeping** (unused Query/sidebar, missing `.env.example`, product-copy drift on auth).

**Do not rewrite the generator.** Improve around it.

---

## 1. Current architecture

### 1.1 Tech stack

| Layer | Choice | Version / notes |
|---|---|---|
| Framework | Next.js App Router | 16.2.12 |
| UI | React / React DOM | 19.2.4 |
| Styling | Tailwind CSS 4 + CSS variables | Brand tokens (Vyru graphite/fern) |
| Components | shadcn / `@base-ui/react`, CVA, lucide | |
| Auth / DB | `@supabase/ssr` + `@supabase/supabase-js` | Optional for public `/` |
| Forms | react-hook-form + zod | Auth + campaign forms |
| QR | `qrcode` (+ shared `lib/qr.ts`) | Client compose in generator |
| PDF | `pdf-lib` | Generator download + report PDFs |
| Charts | recharts | Campaign analytics |
| Theme | next-themes | System default |
| Data client | `@tanstack/react-query` | **Provider only — unused** |
| Tests | Vitest + coverage-v8 | Node env; `*.test.ts` |

### 1.2 Mermaid — system overview

```mermaid
flowchart LR
  Browser --> Marketing["(marketing) /"]
  Browser --> Auth["(auth) login/signup"]
  Browser --> AppShell["(app) dashboard…"]
  Browser --> Redirect["/r/code"]
  Browser --> Share["/share /invite"]
  Browser --> API["/api/health /api/*/pdf"]

  Marketing --> Generator["features/generator"]
  Generator --> LibQr["lib/qr + compose"]
  AppShell --> Features["campaigns clients reports health team analytics"]
  Auth --> Supabase
  AppShell --> Supabase
  Redirect --> Supabase
  API --> Features
  API --> Supabase
  Features --> Lib["lib/env workspace url rate-limit"]
  Lib --> Supabase
```

### 1.3 Layout / routing hierarchy

```
src/app/layout.tsx                 Root: fonts, ThemeProvider, QueryProvider, Tooltip, Toaster
├── (marketing)/page.tsx           Landing + embedded QrGenerator (no segment layout)
├── (auth)/*                       login, signup, forgot-password (page-local chrome)
├── (app)/layout.tsx               AppSidebar + AppHeader + main
│   └── dashboard, onboarding, clients, campaigns, reports, settings
├── invite/[token]/page.tsx
├── share/[token]/page.tsx
├── auth/callback/route.ts
├── r/[code]/route.ts              Dynamic QR redirect + scan logging
├── api/health/run/route.ts
├── api/reports/[id]/pdf/route.ts
├── api/share/[token]/pdf/route.ts
├── sitemap.ts / robots.ts
└── not-found.tsx
```

Only **two** layouts exist (root + app shell). Marketing/auth/invite/share share root providers only.

### 1.4 Feature modules

| Module | Path | Role |
|---|---|---|
| **generator** | `src/features/generator/` | Public static QR: payloads, compose, download, history, UI |
| health | `src/features/health/` | Destination probing, rules, merge, cron + button |
| reports | `src/features/reports/` | CRUD, share, PDF, usage |
| campaigns | `src/features/campaigns/` | Forms, status, QR preview card |
| clients | `src/features/clients/` | CRUD |
| team | `src/features/team/` | Invites / members |
| auth | `src/features/auth/` | Login / signup forms |
| analytics | `src/features/analytics/` | Scan aggregations + charts |
| insights | `src/features/insights/` | Rule-based insights provider |

### 1.5 Generator architecture (keep)

```
types.ts       → content/style contracts
payload.ts     → pure builders + validation (well tested)
compose.ts     → PNG/SVG + logo overlay
download.ts    → blob/dataURL/PDF helpers
history.ts     → localStorage recent list
qr-generator.tsx → client UI orchestration (~1090 lines — split UI only)
lib/qr.ts      → thin qrcode wrapper (also campaigns)
```

Campaigns intentionally use `QrPreviewCard` + `lib/qr` for short-link / campaign styling — product split, not a competing generator.

### 1.6 State management

| Area | Pattern |
|---|---|
| Generator | Local React state + `useTransition`; `localStorage` history (`vyru-qr-history`); no URL sync |
| Auth / forms | RHF + Zod; `useSearchParams` for `next` / invite |
| App data | RSC load + `"use server"` actions; local loading/error |
| Theme | `next-themes` class strategy |
| TanStack Query | Wired globally; **no `useQuery` / `useMutation` consumers** |

No Redux/Zustand. Conventions fit App Router.

### 1.7 Styling & responsive

- Tailwind v4 `@theme inline` + CSS vars; light/dark; `prefers-reduced-motion`
- Fonts: Bricolage Grotesque (display), Figtree (body), Geist Mono
- Marketing atmosphere utilities (`vyru-atmosphere`, grid, rise/drift)
- Generator: `lg` two-column + sticky preview; mobile sticky export dock
- App shell: sidebar `hidden md:flex`; Sheet on small screens

Consistent with `docs/VYRU_DESIGN.md` direction; naming mix (`vyru-*` CSS vs package `qr-code-generator`) is cosmetic.

---

## 2. Problems found (prioritized)

### Critical

| ID | Finding | Location |
|---|---|---|
| C1 | **Open redirect:** `next` query used unsanitized after password login (`router.push(next)`) and OAuth callback (``redirect(`${origin}${next}`)``). Values like `//evil.com` or `/\evil` are not allowlisted to same-origin relative paths. | `features/auth/login-form.tsx`, `app/auth/callback/route.ts` |
| C2 | **SSRF via redirect hop:** `checkDestinationUrl` validates private hosts only on the **initial** URL, then follows `Location` with `redirect: "manual"` without re-checking the next host. A public open-redirector can bounce health checks into metadata/private networks. | `features/health/checker.ts` |

### High

| ID | Finding | Location |
|---|---|---|
| H1 | Private-host allowlist incomplete: no `169.254.169.254`, limited IPv6 private coverage; duplicated (and weaker) logic in health vs `validateDestinationUrl`. | `lib/url.ts`, `health/checker.ts` |
| H2 | **No committed `.env.example`**; README/DEPLOYMENT tell users to copy it. `.gitignore` has `.env*` which would ignore `.env.example` unless `!.env.example` is added. | repo root, `.gitignore` |
| H3 | **`pdf-lib` statically imported** in `generator/download.ts`, pulling PDF into the landing client graph even when users only download PNG/SVG. | `features/generator/download.ts` |
| H4 | Auth/signup UX and copy still Campaign Manager–centric while V1 primary surface is the generator. | `(auth)/*`, signup form |

### Medium

| ID | Finding | Location |
|---|---|---|
| M1 | CSP allows `'unsafe-inline'` and `'unsafe-eval'` on scripts — weak XSS mitigation. | `next.config.ts` |
| M2 | In-memory rate limits are per serverless instance — bypassable at scale (docs already mention Upstash path). | `lib/rate-limit.ts` |
| M3 | TanStack Query provider wraps every page with zero consumers — noise + small cost. | `query-provider.tsx`, `app/layout.tsx` |
| M4 | `components/ui/sidebar.tsx` unused; app uses custom `AppSidebar` + Sheet. | `components/ui/sidebar.tsx` |
| M5 | `qr-generator.tsx` monolith (~1090 lines) — maintainability, not correctness. | `features/generator` |
| M6 | `ActionResult<T>` redefined in five action modules; three near-identical delete buttons. | `features/*/actions.ts`, `delete-*-button.tsx` |
| M7 | Content-type control uses `role="tablist"`/`tab` without arrow-key navigation / `tabpanel` / `aria-controls`. | `qr-generator.tsx` |
| M8 | Logo ECL elevation inconsistent: live preview bumps to **Q**, export path bumps to **H**. | `qr-generator.tsx` |
| M9 | Health cron: valid `CRON_SECRET` + any `agencyId` can scan that tenant (expected for cron, but high privilege); `CRON_SECRET` outside Zod env schema. | `api/health/run/route.ts` |
| M10 | Download/copy QR logic duplicated between generator helpers and `qr-preview-card.tsx`. | campaigns vs generator |

### Low

| ID | Finding | Location |
|---|---|---|
| L1 | CI workflow still sets `NEXT_PUBLIC_APP_NAME: Pulse` vs product Vyru. | `.github/workflows/ci.yml` |
| L2 | Middleware protects `/team`; real route is `/settings/team` (already covered by `/settings`). | `lib/supabase/middleware.ts` |
| L3 | Destructive deletes use `window.confirm()` — weak a11y/mobile UX. | delete buttons |
| L4 | Charts lack robust non-visual alternatives; logo file input weakly associated. | analytics, generator |
| L5 | Test gaps: `compose`, `history`, `download`, `lib/qr`, health redirect/SSRF paths, PDF builder. | vitest suite |
| L6 | Overlapping security headers in `vercel.json` vs `next.config.ts`. | deploy config |
| L7 | No HSTS header in app config (may be OK if platform sets it). | `next.config.ts` |
| L8 | `/r/` trusts write-time destination validation (no re-validate at redirect). | `r/[code]/route.ts` |

### Strengths (not problems)

- Security headers + CSP baseline, `poweredByHeader: false`, no-store on `/r` and `/api`
- Generator works without env; middleware pass-through when Supabase unset
- Share/invite token flows with revoked/expiry checks in UI
- Destination validation + rate limits on redirects/health
- Generator a11y basics (labels, `aria-invalid`, live preview region) and reduced motion
- Feature-folder modularity; payload unit tests are strong
- Design system tokens and marketing composition are intentional, not generic purple-AI defaults

---

## 3. Recommended improvements

Ordered for impact after approval. None require replacing the generator.

1. **Sanitize `next`** — allow only same-origin relative paths starting with `/` and not `//`.
2. **Harden SSRF** — shared `isBlockedHost()` used by `validateDestinationUrl` and health checker; re-check **every** redirect hop; block link-local / metadata ranges.
3. **Ship `.env.example`** + `!.env.example` gitignore exception; document `CRON_SECRET` in Zod or docs checklist.
4. **Dynamic-import `pdf-lib`** inside `downloadQrPdf` only.
5. **Split generator UI** into Content / Style / Preview / Export components (same module).
6. **DRY** — shared `ActionResult`, `ConfirmDeleteButton` (Dialog), campaign card reuses `triggerDownload` / SVG helpers.
7. **Remove or adopt** TanStack Query; delete unused `ui/sidebar` if confirmed unused.
8. **Unify logo ECL** to one policy (prefer H for both preview and export when logo present).
9. **A11y** — keyboard tabs; Dialog deletes; `aria-busy` on export.
10. **Align copy/branding** — auth pages + CI app name with Vyru generator V1.
11. **Tests** — compose/history; mocked fetch redirect-to-private; optional PDF unit.
12. **Later (scale)** — durable rate limit; tighten CSP when Next nonce strategy is feasible.

---

## 4. Refactoring plan (phased, approval-gated)

**No code changes until each phase is explicitly approved.**

### Phase 0 — Scope freeze (complete via this audit)

- Confirm generator is primary V1; Campaign Manager stays modular under `(app)`.
- Deliverables: this doc + canvas.

### Phase 1 — Security & ops (approve first)

- Fix open redirect (`next` allowlist) on login + callback.
- Shared private-host / metadata blocking; health redirect hop checks.
- Add `.env.example` + gitignore exception.
- Optional: put `CRON_SECRET` into env documentation/schema.

### Phase 2 — Generator incremental polish

- Dynamic `pdf-lib` import.
- Split `qr-generator.tsx` panels (no API/behavior rewrite).
- Unify ECL bump; tab keyboard a11y; minor export busy states.

### Phase 3 — Simplify & DRY

- Remove unused Query provider (or start using it deliberately — prefer remove).
- Remove unused `ui/sidebar` if still unreferenced.
- Extract `ActionResult`, `ConfirmDeleteButton`, share download helpers.

### Phase 4 — Product surface consistency

- Soften auth/signup toward generator-first or clear “Campaign Manager (beta)” framing.
- Fix CI brand env; optional `(marketing)` / `(auth)` layouts to reduce chrome duplication.

### Phase 5 — Tests & scale readiness

- Expand unit tests listed in §3.
- When Campaign Manager traffic matters: Upstash (or equivalent) rate limits; consider re-validate destination on `/r/` redirect.

---

## 5. Folder structure for future phases

Incremental target after Phases 2–3 — **no big-bang move**:

```
src/
  app/                      # App Router groups unchanged
  features/
    generator/              # KEEP
      components/           # ContentFields, StylePanel, PreviewPane, ExportBar
      qr-generator.tsx      # thin orchestrator
      payload.ts
      compose.ts
      download.ts
      history.ts
      types.ts
      index.ts
    campaigns/
    clients/
    reports/
    health/
    team/
    auth/
    analytics/
    insights/
  components/
    ui/                     # drop unused sidebar
    marketing/
    layout/
    shared/                 # PageHeader, EmptyState, StatCard, ConfirmDeleteButton
  lib/
    action-result.ts        # shared ActionResult
    url.ts                  # single host blocklist
    qr.ts
    env.ts
    …
  hooks/
```

Campaign Manager features stay; do not collapse into generator.

---

## 6. Reusable UI components

### 6.1 Existing (keep)

| Component | Location | Notes |
|---|---|---|
| Button, Input, Label, Textarea | `components/ui` | Form primitives |
| Select, Switch, Tabs, Dialog, Sheet | `components/ui` | Overlays / controls |
| Card, Badge, Table, Skeleton | `components/ui` | App surfaces |
| Tooltip, Dropdown, Avatar, Sonner | `components/ui` | Chrome |
| PageHeader, EmptyState, StatCard | `components/shared` | App pages |
| AppSidebar, AppHeader, ThemeToggle | `components/layout` | Custom shell (not shadcn sidebar) |
| SiteHeader, SiteFooter, Landing* | `components/marketing` | Landing |
| QrGenerator module | `features/generator` | **V1 core — keep** |
| QrPreviewCard | `features/campaigns` | Campaign QR; share downloads later |

### 6.2 Recommended extractions

| Extract | From | Why |
|---|---|---|
| `ConfirmDeleteButton` | 3 delete buttons | Accessible Dialog + toast + navigate |
| `ActionResult<T>` | 5 `actions.ts` files | Single shared type |
| `ColorField` | generator style panel | Repeated color + hex |
| `GeneratorContentFields` | `qr-generator.tsx` | Per-type fields |
| `GeneratorStylePanel` | `qr-generator.tsx` | Style + logo |
| `GeneratorPreviewPane` | `qr-generator.tsx` | Live preview region |
| `GeneratorExportBar` | `qr-generator.tsx` | Export + mobile dock |
| Reuse `triggerDownload` / SVG helpers | `qr-preview-card.tsx` | DRY with generator |

### 6.3 Candidates to remove (after confirmation)

| Item | Reason |
|---|---|
| `components/ui/sidebar.tsx` (+ related hook usage if exclusive) | Unused vs custom sidebar |
| TanStack Query dependency + provider | No consumers |

---

## 7. Accessibility & responsive notes

**Good:** generator labels/`aria-invalid`/`aria-describedby`, preview `aria-live`, FAQ accordion wiring, theme toggle labels, reduced-motion, responsive generator and app shell.

**Gaps:** incomplete tab pattern; `confirm()` deletes; export busy without `aria-busy`; charts limited text alternatives; logo input association.

---

## 8. Performance notes

| Topic | Assessment |
|---|---|
| Landing | Full client `QrGenerator` on `/` is expected; **eager `pdf-lib`** is the clear win |
| Preview | Debounce (~220ms), size cap 640, cancel flag — good |
| Dashboard | recharts client islands — acceptable |
| Root QueryProvider | Unnecessary work on every route |
| `optimizePackageImports` | Already set for lucide/recharts/date-fns |

---

## 9. Test coverage map

**Present:** `generator/payload`, `health/checker` (rules/merge), `insights/provider`, `lib/url`, `slug`, `plans`, `rate-limit`, `request-meta`.

**Gaps:** `compose` / `history` / `download` / `lib/qr`; health private-host + redirect hops (mocked `fetch`); reports PDF; analytics pure helpers; no `*.test.tsx` / RTL.

---

## 10. Docs vs code (spot checks)

| Claim | Reality |
|---|---|
| Generator primary at `/` | Yes |
| Generator needs no env | Yes |
| Security headers present | Yes (`next.config.ts`) |
| `.env.example` exists | **No** |
| Prior AUDIT “changes applied” (generator module, ECL, etc.) | Matches tree |
| CI app name Vyru | **Still Pulse** in workflow env |

Design docs (`VYRU_DESIGN`, `QRIZO_UI`, competitor notes) used as context only; findings above are code-verified.

---

## 11. What not to do

- Do **not** rewrite the generator or swap `qrcode` without a product reason.
- Do **not** delete Campaign Manager code in V1 — keep modular deferral.
- Do **not** implement Phases 1–5 until approved.

---

## 12. Deliverables

| Artifact | Path |
|---|---|
| This written audit | `docs/AUDIT_V1.md` |
| Interactive canvas | `C:\Users\User\.cursor\projects\d-QR-code\canvases\project-architecture-audit.canvas.tsx` |

**Confirmation:** Audit documentation only — application source, behavioral tests, and dependency manifests were not modified for this audit.
