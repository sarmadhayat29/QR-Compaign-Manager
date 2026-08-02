# Testing strategy

## Unit tests (Vitest)

Run:

```bash
npm test
```

Covered:

- Destination URL validation & UTM helpers
- Slug / short-code generation
- Rate limiter
- Device detection & visitor hashing
- Plan limits
- Rule-based insights
- Campaign health rule merging

## Manual QA checklist (pre-launch)

### Auth & workspace
- [ ] Signup creates agency + admin membership
- [ ] Login / logout / forgot password
- [ ] Invite link joins without creating a second agency

### Campaigns
- [ ] Create dynamic campaign, Go live, download PNG/SVG
- [ ] `/r/CODE` redirects with UTM params
- [ ] Pause campaign → redirect returns 410
- [ ] Edit destination without changing short code

### Analytics & health
- [ ] Dashboard shows WoW + charts after scans
- [ ] Health check flags a broken URL (use a deliberate 404)
- [ ] Needs Attention lists never-scanned live campaigns

### Reports
- [ ] Generate agency + client-scoped report
- [ ] Free plan blocks after 3 summaries/month
- [ ] PDF downloads
- [ ] Share link works in incognito; revoke stops access

### Security
- [ ] Reject `javascript:` and `http://127.0.0.1` destinations
- [ ] Rapid `/r/` hits eventually return 429
- [ ] App routes redirect to login when signed out

## CI

GitHub Actions (free): `.github/workflows/ci.yml` runs `npm run ci` on push/PR.
