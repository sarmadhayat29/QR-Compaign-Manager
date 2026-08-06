-- Consolidated schema sync — aligns Supabase with the current application
-- Safe to run once on databases that have 001–006 (campaign manager) but are
-- missing personal-library migrations 007/008, or on fully migrated databases.
-- Idempotent: uses IF NOT EXISTS / guarded DO blocks throughout.

-- ---------------------------------------------------------------------------
-- 1. Personal library: profiles
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = user_id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 2. Personal library: folders (must exist before saved_qr_codes.folder_id FK)
-- ---------------------------------------------------------------------------

create table if not exists public.library_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create index if not exists library_folders_user_id_idx
  on public.library_folders (user_id);

alter table public.library_folders enable row level security;

drop policy if exists "library_folders_select_own" on public.library_folders;
create policy "library_folders_select_own"
  on public.library_folders for select using (auth.uid() = user_id);

drop policy if exists "library_folders_insert_own" on public.library_folders;
create policy "library_folders_insert_own"
  on public.library_folders for insert with check (auth.uid() = user_id);

drop policy if exists "library_folders_update_own" on public.library_folders;
create policy "library_folders_update_own"
  on public.library_folders for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "library_folders_delete_own" on public.library_folders;
create policy "library_folders_delete_own"
  on public.library_folders for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 3. Personal library: saved_qr_codes (007 base + 008 extensions)
-- ---------------------------------------------------------------------------

create table if not exists public.saved_qr_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  content_type text not null,
  payload text not null default '',
  fields jsonb not null default '{}'::jsonb,
  style jsonb not null default '{}'::jsonb,
  preview_data_url text,
  is_favorite boolean not null default false,
  download_count integer not null default 0,
  last_downloaded_at timestamptz,
  last_opened_at timestamptz,
  folder_id uuid references public.library_folders (id) on delete set null,
  tags text[] not null default '{}',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Partial installs: 007 without 008
alter table public.saved_qr_codes
  add column if not exists folder_id uuid references public.library_folders (id) on delete set null,
  add column if not exists tags text[] not null default '{}',
  add column if not exists archived_at timestamptz;

create index if not exists saved_qr_codes_user_id_idx
  on public.saved_qr_codes (user_id);

create index if not exists saved_qr_codes_user_favorite_idx
  on public.saved_qr_codes (user_id, is_favorite)
  where is_favorite = true;

create index if not exists saved_qr_codes_user_updated_idx
  on public.saved_qr_codes (user_id, updated_at desc);

create index if not exists saved_qr_codes_user_downloaded_idx
  on public.saved_qr_codes (user_id, last_downloaded_at desc nulls last);

create index if not exists saved_qr_codes_folder_id_idx
  on public.saved_qr_codes (folder_id);

create index if not exists saved_qr_codes_archived_idx
  on public.saved_qr_codes (user_id, archived_at);

create index if not exists saved_qr_codes_tags_gin
  on public.saved_qr_codes using gin (tags);

alter table public.saved_qr_codes enable row level security;

drop policy if exists "saved_qr_select_own" on public.saved_qr_codes;
create policy "saved_qr_select_own"
  on public.saved_qr_codes for select
  using (auth.uid() = user_id);

drop policy if exists "saved_qr_insert_own" on public.saved_qr_codes;
create policy "saved_qr_insert_own"
  on public.saved_qr_codes for insert
  with check (auth.uid() = user_id);

drop policy if exists "saved_qr_update_own" on public.saved_qr_codes;
create policy "saved_qr_update_own"
  on public.saved_qr_codes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "saved_qr_delete_own" on public.saved_qr_codes;
create policy "saved_qr_delete_own"
  on public.saved_qr_codes for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 4. Personal library: activity feed
-- ---------------------------------------------------------------------------

create table if not exists public.library_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  qr_id uuid references public.saved_qr_codes (id) on delete set null,
  action text not null,
  label text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists library_activity_user_created_idx
  on public.library_activity (user_id, created_at desc);

alter table public.library_activity enable row level security;

drop policy if exists "library_activity_select_own" on public.library_activity;
create policy "library_activity_select_own"
  on public.library_activity for select using (auth.uid() = user_id);

drop policy if exists "library_activity_insert_own" on public.library_activity;
create policy "library_activity_insert_own"
  on public.library_activity for insert with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 5. Signup hook: auto-create profile
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, display_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 6. Campaign manager patches (only when base schema from 001 exists)
-- ---------------------------------------------------------------------------

do $$
begin
  if to_regclass('public.health_checks') is not null then
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'health_checks'
      and policyname = 'Members can insert health checks'
  ) then
    execute $sql$
      create policy "Members can insert health checks"
        on public.health_checks for insert
        with check (
          exists (
            select 1 from public.campaigns c
            where c.id = campaign_id and public.is_agency_member(c.agency_id)
          )
        )
    $sql$;
  end if;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. RPC functions referenced by the app (create or replace)
-- ---------------------------------------------------------------------------

create or replace function public.get_invite_by_token(invite_token text)
returns table (
  id uuid,
  agency_id uuid,
  agency_name text,
  email text,
  role public.member_role,
  status public.invite_status
)
language sql
stable
security definer
set search_path = public
as $$
  select
    i.id,
    i.agency_id,
    a.name as agency_name,
    i.email,
    i.role,
    i.status
  from public.agency_invites i
  join public.agencies a on a.id = i.agency_id
  where i.token = invite_token
  limit 1;
$$;

grant execute on function public.get_invite_by_token(text) to anon, authenticated;

create or replace function public.accept_agency_invite(invite_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.agency_invites%rowtype;
  uid uuid := auth.uid();
  existing_other int;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into inv
  from public.agency_invites
  where token = invite_token
  for update;

  if not found then
    raise exception 'Invite not found';
  end if;

  if inv.status <> 'pending' then
    raise exception 'Invite is no longer valid';
  end if;

  if lower(inv.email) <> lower(coalesce(auth.jwt() ->> 'email', '')) then
    raise exception 'Sign in with the invited email address';
  end if;

  select count(*) into existing_other
  from public.agency_members
  where user_id = uid
    and agency_id <> inv.agency_id;

  if existing_other > 0 then
    raise exception 'Already a member of another agency';
  end if;

  insert into public.agency_members (agency_id, user_id, role, display_name)
  values (
    inv.agency_id,
    uid,
    inv.role,
    coalesce(auth.jwt() ->> 'email', inv.email)
  )
  on conflict (agency_id, user_id) do nothing;

  update public.agency_invites
  set status = 'accepted', accepted_at = now()
  where id = inv.id;

  return inv.agency_id;
end;
$$;

grant execute on function public.accept_agency_invite(text) to authenticated;

create or replace function public.get_shared_report(share_token text)
returns table (
  share_id uuid,
  report_id uuid,
  title text,
  period_start date,
  period_end date,
  summary_markdown text,
  recommendations_json jsonb,
  metrics_json jsonb,
  agency_name text,
  client_name text,
  created_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.id as share_id,
    r.id as report_id,
    r.title,
    r.period_start,
    r.period_end,
    r.summary_markdown,
    r.recommendations_json,
    r.metrics_json,
    a.name as agency_name,
    c.name as client_name,
    r.created_at,
    s.expires_at,
    s.revoked_at
  from public.report_shares s
  join public.reports r on r.id = s.report_id
  join public.agencies a on a.id = r.agency_id
  left join public.clients c on c.id = r.client_id
  where s.token = share_token
  limit 1;
$$;

grant execute on function public.get_shared_report(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 8. Schema hardening (from 009): triggers, analytics indexes, comments
-- ---------------------------------------------------------------------------

do $$
begin
  if to_regprocedure('public.set_updated_at()') is not null
     and to_regclass('public.profiles') is not null then
    execute 'drop trigger if exists profiles_updated_at on public.profiles';
    execute 'create trigger profiles_updated_at
      before update on public.profiles
      for each row execute function public.set_updated_at()';
  end if;

  if to_regprocedure('public.set_updated_at()') is not null
     and to_regclass('public.saved_qr_codes') is not null then
    execute 'drop trigger if exists saved_qr_codes_updated_at on public.saved_qr_codes';
    execute 'create trigger saved_qr_codes_updated_at
      before update on public.saved_qr_codes
      for each row execute function public.set_updated_at()';
  end if;
end;
$$;

do $$
begin
  if to_regclass('public.scans') is not null then
    execute 'create index if not exists scans_campaign_browser_idx
      on public.scans (campaign_id, browser)
      where browser is not null';

    execute 'create index if not exists scans_campaign_referrer_idx
      on public.scans (campaign_id, referrer)
      where referrer is not null';

    execute 'create index if not exists scans_campaign_device_idx
      on public.scans (campaign_id, device_type)
      where device_type is not null';
  end if;
end;
$$;

do $$
begin
  if to_regclass('public.folders') is not null then
    execute $sql$
      comment on table public.folders is
      'Campaign Manager: optional folders per agency/client for organizing campaigns.'
    $sql$;
  end if;

  if to_regclass('public.tags') is not null then
    execute $sql$
      comment on table public.tags is
      'Campaign Manager: reusable tags scoped to an agency (via campaign_tags).'
    $sql$;
  end if;

  if to_regclass('public.library_folders') is not null then
    execute $sql$
      comment on table public.library_folders is
      'Personal library: user-scoped folders for saved_qr_codes.'
    $sql$;
  end if;

  if to_regclass('public.saved_qr_codes') is not null then
    execute $sql$
      comment on column public.saved_qr_codes.tags is
      'Personal library: free-form tag strings on a saved QR (not agency tags).'
    $sql$;
  end if;
end;
$$;
