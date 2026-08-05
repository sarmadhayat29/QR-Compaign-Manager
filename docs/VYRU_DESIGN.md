# Vyru — Design Research, System & UX Plan

**Product:** Vyru  
**Date:** 2026-08-03  
**Stance:** Learn from competitors. **Do not copy** layout, copy, visuals, type taxonomy, or SEO farm structure from any site — especially QRCodePulse.

---

## 1. Competitor audit

### 1.1 QRCodePulse (qrcodepulse.com) — deep review

**Method:** Live page fetch of marketing shell + prior HTML/asset/Playwright audit (desktop + mobile landing, type catalog, URL editor). SPA renders most UI client-side; crawlers get a clipped static blurb.

#### Site structure
| Surface | What they ship |
|---|---|
| `/` | Long marketing: hero, type tiles, how-it-works, industry cards, capability grid, frames, blog, SEO essay, tool indexes |
| `/qr-code-generator` | Intermediate “all types” picker |
| `/qr-code-generator/{type}` | Wizard editor (DATA → STYLE → READY) + live preview |
| Dozens of `/qr-code-for-*` | Near-duplicate SEO landings |
| Blog / converters / dashboard | Content + utility mega-site + account surfaces |

**IA takeaway:** SEO + ads mega-tool. Path to a downloadable code is multi-hop: home → catalog → data → style → ready.

#### Design system (observed)
- Fonts: Inter + Outfit (+ Space Grotesk) — default SaaS stack
- Color: Purple/magenta primary, pink wash, soft violet glows
- Shape: Large radii, glass/pill chrome, floating cards
- Motifs: Gradient headlines, emoji badges, faux live counters, brand-logo trust row
- Theme: Light default + dark toggle; `theme-color` meta blue vs purple UI — inconsistency
- Atmosphere: Dot grid + pastel gradient — busy vs calm

Opposite of Linear / Vercel / Stripe / Notion: those use restrained neutrals, sharp hierarchy, sparse chrome, almost no decorative glow.

#### Strengths
- Live preview in the editor
- Broad type coverage and customization (colors, logo, frames)
- Clear “static = free, no watermark / no expiry” promise for the free path
- PNG (+ SVG/PDF) export exists
- Dark mode available

#### Weaknesses / poor UX
- **Multi-hop wizard** delays the “I have a PNG” moment
- **Ad slots** between type chips and editor; cookie consent steals mobile first viewport
- Dual H1 / incomplete animated headline risk (“…QR code for”)
- Primary CTA opens a **catalog**, not an editor
- Unverified social proof (live counters, logo walls)
- Privacy copy vs AdSense/Monetag scripts — trust damage
- Gradient text + low-contrast secondary CTAs — a11y risk
- 50+ type sprawl = choice overload
- SEO content farm under the tool competes with the task
- Purple-glow “AI SaaS” look feels generic in 2026

#### How Vyru does better (usability, not bloat)
1. One workspace: type + fields + style + sticky preview + download
2. Zero ads, zero cookie wall for generation
3. Brand-first static headline (complete, not animated suffix)
4. Seven high-value types done well
5. Factual trust only (private, local, formats) — no fake counters
6. Calm graphite + fern system; no purple glow, no cream+terracotta
7. Neutral black/white default QR for print reliability
8. Explicit PNG / SVG / PDF hierarchy + quiet-zone control

**Explicit: we do not clone their type grid, frames library, gradient hero, logo wall, or SEO page factory.**

---

### 1.2 QR Code Monkey

| | |
|---|---|
| **Strengths** | Best-known free static tool; rich visual customization (shapes, colors, logo); PNG/SVG/PDF/EPS; no account for static |
| **Weaknesses** | Dated UI density; dynamic upsell into Bitly/Egoditor ecosystem; customization can produce unscannable codes; weak mobile hierarchy; little guidance on quiet zone / contrast |
| **Vyru better** | Scan-reliability defaults first; fewer but clearer style controls; live validation + empty/error states; modern calm chrome |

### 1.3 Uniqode (formerly Beaconstac)

| | |
|---|---|
| **Strengths** | Enterprise compliance (SOC2/HIPAA/ISO), bulk, analytics, GA4/retargeting, API — procurement-ready |
| **Weaknesses** | Expensive for simple static needs; annual-heavy billing; overkill IA for “make a URL QR”; marketing weight before the tool |
| **Vyru better** | Instant static path with no account; campaigns deferred off `/`; generator is the product |

### 1.4 QR TIGER

| | |
|---|---|
| **Strengths** | Broad types, integrations (Canva/HubSpot), analytics, editable dynamic codes, polished marketing |
| **Weaknesses** | Feature surface can feel dashboard-heavy; design edits sometimes require recreate on lower tiers; freemium gates confuse first-time static users |
| **Vyru better** | No tier maze on the free generator; content and style on one screen |

### 1.5 Flowcode

| | |
|---|---|
| **Strengths** | Strong brand campaign positioning; high-quality designed codes; conversion/marketing narrative |
| **Weaknesses** | Premium pricing; caps on lower plans; agency features expensive; not ideal for one-off private static files |
| **Vyru better** | File-first mental model (you own the PNG/SVG/PDF); no scan caps on static |

### 1.6 Bitly QR

| | |
|---|---|
| **Strengths** | Trusted brand for links; QR attached to short-link workflow; analytics at higher tiers |
| **Weaknesses** | QR is secondary to link shortening; free QR often non-editable / ads on free scans; city analytics expensive; weak standalone generator UX |
| **Vyru better** | QR-native UX; no short-link dependency for static codes |

### 1.7 QR.io

| | |
|---|---|
| **Strengths** | Fast signup funnel; many types; trial marketing volume |
| **Weaknesses** | Trial/deactivation trust issues widely reported; reactivation friction; reviews inflated by trial period; security/enterprise depth lag |
| **Vyru better** | Honest free static forever; no hostage codes; no trial trap |

---

## 2. Design system

### 2.1 Brand

| Token | Value |
|---|---|
| Name | **Vyru** |
| Tagline | Private QR codes — live preview, customize, download. |
| Feel | Signal-precise, calm, file-first. Linear/Vercel/Stripe/Notion restraint — not purple-glow SaaS, not cream+terracotta editorial. |

### 2.2 Color (exact HEX)

#### Light

| Role | HEX | Rationale | Contrast intent |
|---|---|---|---|
| Primary (ink UI) | `#121816` | Near-black with a green cast — decisive chrome, buttons | On `#FFFFFF` / `#F6F8F7` ≥ AAA for large text; body ≥ AA |
| Primary foreground | `#F6F8F7` | Soft cool paper on ink controls | AA+ on primary |
| Secondary | `#E8EEEA` | Quiet fill for chips / secondary surfaces | — |
| Secondary foreground | `#1A2420` | Readable on secondary | AA |
| Accent / brand | `#1B7A4E` | Fern — growth/signal without purple or terracotta | Brand text on light bg ≥ AA; brand fill + white text ≥ AA |
| Accent foreground | `#F4FBF7` | On brand fills | AA |
| Success | `#15803D` | Clear positive (aligned with fern family) | AA on light |
| Warning | `#B45309` | Amber caution without cream canvas | AA on light |
| Error | `#DC2626` | Standard destructive, high recognition | AA on light |
| Background | `#F6F8F7` | Cool paper (not cream `#F4F1EA`) | — |
| Surface / card | `#FFFFFF` | Elevated work surfaces | — |
| Border | `#D5DDD8` | Soft green-gray hairline | Visible but quiet |
| Foreground (body) | `#121816` | Primary text | AAA on background |
| Muted text | `#5C6B64` | Secondary copy | ≥ AA on background (aim 4.5:1) |
| Ring / focus | `#2A9B68` | Focus ring related to brand | Visible 2px+ |

#### Dark

| Role | HEX | Rationale | Contrast intent |
|---|---|---|---|
| Background | `#0B100E` | Deep forest night | — |
| Surface | `#151C19` | Slightly lifted panels | — |
| Foreground | `#E8F0EC` | Soft mint-gray text | AA+ on bg |
| Muted text | `#9AADA4` | Secondary | ≥ AA on bg |
| Primary (UI) | `#E8F0EC` | Inverted chrome | On dark surfaces |
| Primary foreground | `#0F1613` | Ink on light buttons in dark mode | AA |
| Brand / accent | `#3ECF8E` | Luminous fern for dark UI | Brand on dark ≥ AA |
| Accent foreground | `#0B100E` | On brand fills | AA |
| Secondary | `#1E2924` | Quiet fills | — |
| Border | `#2A3530` | Soft separation | — |
| Success | `#4ADE80` | Readable success on dark | AA |
| Warning | `#FBBF24` | Warning on dark | AA |
| Error | `#F87171` | Softer red for dark | AA |
| Ring | `#3ECF8E` | Match brand | — |

**Why not purple / cream+terracotta:** Competitors (Pulse) and AI-default SaaS cluster there. Fern + cool graphite is ownable and print-adjacent (QR codes are black marks on paper).

### 2.3 Typography

| Role | Family | Why |
|---|---|---|
| Display / brand | **Bricolage Grotesque** | Expressive, slightly irregular grotesk — modern, not Inter/Outfit/Roboto |
| Body / UI | **Figtree** | Geometric humanist; excellent UI metrics; pairs with Bricolage |
| Mono / payloads | **Geist Mono** | Encoded payload readability |

#### Scale

| Element | Size / weight |
|---|---|
| Hero brand (H1) | `clamp(2.75rem, 8vw, 5.5rem)` / 700, tracking tight, leading ~0.95 |
| Section H2 | `1.875–2.25rem` / 600 |
| Subsection H3 | `1.125–1.25rem` / 600 |
| Body | `1rem` / 400–500, line-height 1.6 |
| Small / meta | `0.8125–0.875rem` |
| Button | `0.875rem` medium |

### 2.4 Shape, shadow, spacing

| Token | Value |
|---|---|
| Radius base | `10px` (0.625rem) |
| Radius sm / lg | 0.6× / 1.4× base |
| Shadow | Single soft: `0 1px 2px rgb(18 24 22 / 0.06), 0 8px 24px rgb(18 24 22 / 0.06)` — no multi-layer glow |
| Buttons | Solid primary ink; outline secondary; brand used sparingly for status / links |
| Cards | Allowed **only** as interaction containers (generator panels, type links) — **never in hero** |
| Spacing scale | 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 |

### 2.5 Motion (performance-first)

**Choice: CSS-first** (no Framer Motion in V1) to keep the generator bundle lean. Framer Motion remains optional later for complex orchestration.

Ship 2–3 intentional motions:
1. Hero rise-in (opacity + translateY)
2. Soft atmosphere drift on brand wash
3. Sticky mobile export slide / FAQ chevron

All honor `prefers-reduced-motion: reduce`.

---

## 3. UX plan

### 3.1 Landing (`/`) — section map

| Order | Section | One job |
|---|---|---|
| 1 | Hero | Brand **Vyru** as hero signal + one sentence + CTA into generator |
| 2 | Generator | Core product — create & download |
| 3 | Features | Why Vyru (privacy, live, exports, no ads) |
| 4 | Types | Seven types, link into `#generator` |
| 5 | Customization | Showcase style controls without a frames marketplace |
| 6 | How it works | Three beats, same page |
| 7 | FAQ | Privacy / formats / expiry |
| 8 | CTA + footer | Conversion close + factual footer |

**First viewport rules:** One composition; brand-first; atmospheric (not flat) background; no cards in hero; no stats strip / logo wall / floating badges.

### 3.2 Generator UX

- Sticky live preview on desktop (`lg:sticky`)
- Real-time compose (debounced)
- Colors, size, margin, error correction, logo
- Quiet presets (Ink / Inverted / Soft / Fern)
- PNG primary + SVG / PDF + copy payload + reset
- Optional localStorage recent history
- Types: URL, Text, Email, Phone, SMS, WiFi, vCard
- States: empty / validating / updating / ready / error (`aria-live`, `aria-invalid`)
- Mobile sticky export when ready
- No wizard, no ads, no auth gate on `/`

### 3.3 Non-goals (V1 marketing)

No auth, billing, analytics, campaigns, AI, dynamic redirects, AdSense, or SEO type-page farm on the generator surface.

---

## 4. Implementation record

| Area | Status |
|---|---|
| Brand strings → Vyru | Done — `APP_NAME`, env defaults, README, PDF footer, health UA, auth/dashboard chrome, FAQ, deployment docs |
| CSS tokens light + dark (HEX-aligned) | Done — `globals.css` fern + graphite system |
| Typography Bricolage + Figtree | Done — `layout.tsx` |
| Landing polish + customization section | Done — hero, features, types, customize, how, FAQ, CTA |
| Generator sticky preview + history | Done — desktop sticky preview, localStorage recent, fern preset, reset all |
| CSS motion (no framer-motion) | Done — rise / drift / scroll reveal; honors reduced motion |
| `npm run build` + `npm test` | Done — 31 tests pass; production build succeeds |

### Preview locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 — generator works with no env vars.

