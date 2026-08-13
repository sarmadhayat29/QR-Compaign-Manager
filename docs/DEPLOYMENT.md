# Deployment (Vercel + Supabase free tiers)

Vyru is designed for **$0 development** and a free production footprint:

| Service | Free tier use |
|---|---|
| Vercel Hobby | Next.js hosting |
| Supabase Free | Auth + Postgres + RLS |
| No paid AI / email / Redis | Rule-based insights + in-memory rate limits |

## 1. Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Run SQL migrations in order (SQL Editor):

```
supabase/migrations/001_initial_schema.sql
supabase/migrations/002_agency_invites.sql
supabase/migrations/003_accept_invite_fn.sql
supabase/migrations/004_invite_anon_read.sql
supabase/migrations/005_health_check_insert.sql
supabase/migrations/006_shared_report_fn.sql
supabase/migrations/007_user_qr_library.sql
supabase/migrations/008_library_management.sql
supabase/migrations/009_schema_hardening.sql
supabase/migrations/010_consolidated_schema_sync.sql
supabase/migrations/011_dynamic_library_qr.sql
```

If the database was created before the personal library (007/008) and you see
`Could not find the table 'public.saved_qr_codes'`, run **010** alone in the SQL
Editor — it is idempotent and creates the missing personal-library schema.

3. Auth settings (recommended for launch):
   - Site URL: your Vercel URL
   - Redirect URLs: `https://YOUR_DOMAIN/auth/callback`
   - For local: disable “Confirm email” or use a test inbox

4. Copy from **Project Settings → API**:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (server only)

## 2. Vercel

1. Import the GitHub repo (or deploy from CLI: `npx vercel`).
2. Set environment variables:

```
NEXT_PUBLIC_APP_NAME=Vyru
NEXT_PUBLIC_APP_URL=https://YOUR_DOMAIN
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
CRON_SECRET=long-random-string
```

`NEXT_PUBLIC_*` values are inlined at **build** time. If they are missing during deploy, `/r/` returns `{"error":"Not configured"}`, sitemap/Open Graph URLs become `http://localhost:3000`, and auth/library features stay off even if you add the keys later — redeploy after setting them.

3. Deploy. Confirm:
   - `/` marketing page loads
   - `/signup` creates agency
   - Create campaign → Live → `/r/CODE` redirects
   - Reports → PDF + share link

## 3. Optional health cron (still free)

Vercel Hobby allows limited cron jobs. Or call manually:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://YOUR_DOMAIN/api/health/run?agencyId=UUID"
```

## 4. Local verification before deploy

```bash
npm install
cp .env.example .env.local
# fill keys
npm run ci
```

`npm run ci` runs lint → typecheck → unit tests → production build.

## 5. Post-launch checklist

- [ ] Founding plan seats capped (first 50) before marketing
- [ ] Privacy policy + terms pages (legal)
- [ ] Supabase backups awareness (free tier limits)
- [ ] Monitor 429s on `/r/` if traffic spikes
- [ ] Plan upgrade path for Redis rate limits (Upstash free) if needed
