-- Dynamic QR + scan tracking for the personal library (saved_qr_codes).
-- Independent of Campaign Manager (campaigns / scans).
-- Idempotent: IF NOT EXISTS / guarded constraints.

-- ---------------------------------------------------------------------------
-- 1. Extend saved_qr_codes
-- ---------------------------------------------------------------------------

alter table public.saved_qr_codes
  add column if not exists qr_kind text not null default 'static',
  add column if not exists short_code text,
  add column if not exists destination_url text,
  add column if not exists is_active boolean not null default true,
  add column if not exists total_scans bigint not null default 0,
  add column if not exists unique_scanners bigint not null default 0,
  add column if not exists last_scanned_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'saved_qr_codes_qr_kind_check'
  ) then
    alter table public.saved_qr_codes
      add constraint saved_qr_codes_qr_kind_check
      check (qr_kind in ('static', 'dynamic'));
  end if;
end;
$$;

-- Permanent public identifier encoded into the QR image. Null for static codes.
create unique index if not exists saved_qr_codes_short_code_uidx
  on public.saved_qr_codes (short_code)
  where short_code is not null;

create index if not exists saved_qr_codes_dynamic_lookup_idx
  on public.saved_qr_codes (short_code)
  where qr_kind = 'dynamic' and short_code is not null;

comment on column public.saved_qr_codes.qr_kind is
  'static = payload is encoded in the image; dynamic = image encodes /r/{short_code}.';
comment on column public.saved_qr_codes.short_code is
  'Public redirect id for dynamic QRs. Never change after creation — the printed image depends on it.';
comment on column public.saved_qr_codes.destination_url is
  'Current http(s) destination for dynamic QRs. Editing this does not change the QR image.';
comment on column public.saved_qr_codes.is_active is
  'When false, /r/{short_code} does not redirect. Independent of archive.';
comment on column public.saved_qr_codes.unique_scanners is
  'Count of distinct visitor_hash values (IP+UA hash per QR). Approximate uniques, not people.';

-- ---------------------------------------------------------------------------
-- 2. Scan events for library dynamic QRs
-- ---------------------------------------------------------------------------

create table if not exists public.qr_scans (
  id uuid primary key default gen_random_uuid(),
  qr_id uuid not null references public.saved_qr_codes (id) on delete cascade,
  scanned_at timestamptz not null default now(),
  -- Approximate unique visitor: sha256(qr_id|ip|ua) truncated. IP is not stored.
  visitor_hash text,
  country text,
  region text,
  city text,
  device_type text,
  os text,
  browser text,
  user_agent text,
  referrer text,
  success boolean not null default true
);

create index if not exists qr_scans_qr_id_scanned_at_idx
  on public.qr_scans (qr_id, scanned_at desc);

create index if not exists qr_scans_visitor_hash_idx
  on public.qr_scans (qr_id, visitor_hash);

comment on table public.qr_scans is
  'Scan events for personal-library dynamic QRs. Inserted by the /r/[code] route (service role).';
comment on column public.qr_scans.visitor_hash is
  'Not a person id. Same hash ≈ same IP + user-agent on this QR. NAT/VPN/shared devices collapse uniques; new devices inflate them.';

-- Recount denormalized counters from qr_scans so concurrent redirects cannot lose updates.
create or replace function public.refresh_library_scan_counters(p_qr_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.saved_qr_codes q
  set
    total_scans = coalesce((
      select count(*)::bigint from public.qr_scans s
      where s.qr_id = p_qr_id and s.success
    ), 0),
    unique_scanners = coalesce((
      select count(distinct s.visitor_hash)::bigint from public.qr_scans s
      where s.qr_id = p_qr_id and s.success and s.visitor_hash is not null
    ), 0),
    last_scanned_at = (
      select max(s.scanned_at) from public.qr_scans s
      where s.qr_id = p_qr_id and s.success
    )
  where q.id = p_qr_id;
end;
$$;

revoke all on function public.refresh_library_scan_counters(uuid) from public, anon, authenticated;
grant execute on function public.refresh_library_scan_counters(uuid) to service_role;

alter table public.qr_scans enable row level security;

drop policy if exists "qr_scans_select_own" on public.qr_scans;
create policy "qr_scans_select_own"
  on public.qr_scans for select
  using (
    exists (
      select 1
      from public.saved_qr_codes q
      where q.id = qr_scans.qr_id
        and q.user_id = auth.uid()
    )
  );

-- Inserts/updates happen via service role (bypasses RLS). No public insert policy.
