# Security plan

## Threat model (MVP)

| Threat | Mitigation |
|---|---|
| Open redirects / XSS via destination | Allow only `http`/`https`; block private IPs & dangerous schemes |
| QR phishing abuse | Account required to create campaigns; rate limits on `/r/` |
| Data leaks across agencies | Postgres RLS on all tenant tables |
| Share link leakage | Revocable tokens + optional expiry; no index in robots |
| Service role exposure | Server-only env; never `NEXT_PUBLIC_` |
| Cron abuse | `CRON_SECRET` required in production for `/api/health/run` |
| Clickjacking | `X-Frame-Options: DENY` + CSP `frame-ancestors 'none'` |
| Scan PII | Visitor hash (SHA-256 of IP+UA+campaign); truncate UA/referrer |

## AuthZ

- Roles: `admin`, `account_manager`, `designer`
- Designers can manage campaigns; cannot delete clients/campaigns or manage billing/team
- Admins only for invites

## Trust policy (product)

Printed dynamic QR redirects **remain active** after cancel/downgrade (editing & insights pause). Do not implement silent deactivation.

## Rate limits ($0)

In-memory per instance:

- `/r/[code]`: 120 req/min/IP, 300 req/min/code
- `/api/health/run`: 10 req/min/IP

Upgrade path: Upstash Redis free tier.

## GDPR-ready posture (MVP)

- Minimal analytics fields
- Client/agency deletion cascades via FK
- Privacy policy stub recommended before paid ads
- Approximate uniques — not exact people tracking

## Reporting security

- Private share pages are unlisted (`robots` disallow `/share/`)
- PDF endpoints: auth for agency PDFs; token validation for shared PDFs
