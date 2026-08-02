-- Pulse — QR Campaign Manager
-- Initial schema for agencies, clients, campaigns, scans, health, reports
-- Run in Supabase SQL Editor (Free tier)

-- Extensions
create extension if not exists "pgcrypto";

-- Enums
create type public.member_role as enum ('admin', 'account_manager', 'designer');
create type public.campaign_status as enum ('draft', 'live', 'paused', 'expired');
create type public.campaign_type as enum ('dynamic', 'static');
create type public.health_status as enum ('healthy', 'warning', 'critical', 'unknown');
create type public.plan_tier as enum ('free', 'pro', 'business', 'agency', 'founding');

-- Agencies (workspaces)
create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  plan public.plan_tier not null default 'free',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Agency members
create table public.agency_members (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'admin',
  display_name text,
  created_at timestamptz not null default now(),
  unique (agency_id, user_id)
);

create index agency_members_user_id_idx on public.agency_members (user_id);
create index agency_members_agency_id_idx on public.agency_members (agency_id);

-- Clients
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  name text not null,
  slug text not null,
  website text,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (agency_id, slug)
);

create index clients_agency_id_idx on public.clients (agency_id);

-- Folders
create table public.folders (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  client_id uuid references public.clients (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- Tags
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  name text not null,
  color text,
  unique (agency_id, name)
);

-- Campaigns (QR campaigns)
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  folder_id uuid references public.folders (id) on delete set null,
  name text not null,
  short_code text not null unique,
  type public.campaign_type not null default 'dynamic',
  status public.campaign_status not null default 'draft',
  destination_url text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_term text,
  utm_content text,
  -- Static payload (when type = static)
  static_content text,
  -- Design (minimal MVP)
  fg_color text not null default '#000000',
  bg_color text not null default '#FFFFFF',
  -- Health
  health_status public.health_status not null default 'unknown',
  health_checked_at timestamptz,
  health_message text,
  -- Counters (denormalized for dashboard speed)
  total_scans bigint not null default 0,
  unique_scanners bigint not null default 0,
  last_scanned_at timestamptz,
  launched_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index campaigns_agency_id_idx on public.campaigns (agency_id);
create index campaigns_client_id_idx on public.campaigns (client_id);
create index campaigns_status_idx on public.campaigns (status);
create index campaigns_health_status_idx on public.campaigns (health_status);

create table public.campaign_tags (
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (campaign_id, tag_id)
);

-- Scans
create table public.scans (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  agency_id uuid not null references public.agencies (id) on delete cascade,
  scanned_at timestamptz not null default now(),
  -- Approximate unique visitor (hashed, not raw PII)
  visitor_hash text,
  country text,
  city text,
  device_type text,
  os text,
  browser text,
  user_agent text,
  referrer text,
  success boolean not null default true,
  error_message text
);

create index scans_campaign_id_scanned_at_idx on public.scans (campaign_id, scanned_at desc);
create index scans_agency_id_scanned_at_idx on public.scans (agency_id, scanned_at desc);
create index scans_visitor_hash_idx on public.scans (campaign_id, visitor_hash);

-- Health check history
create table public.health_checks (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  status public.health_status not null,
  http_status integer,
  message text,
  checked_at timestamptz not null default now()
);

create index health_checks_campaign_id_idx on public.health_checks (campaign_id, checked_at desc);

-- Reports
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  client_id uuid references public.clients (id) on delete set null,
  title text not null,
  period_start date not null,
  period_end date not null,
  summary_markdown text,
  recommendations_json jsonb not null default '[]'::jsonb,
  metrics_json jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.report_shares (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- Insights usage (free tier AI summary caps — rule-based for MVP)
create table public.insight_usage (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  month_key text not null, -- YYYY-MM
  summary_count integer not null default 0,
  unique (agency_id, month_key)
);

-- Updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger agencies_updated_at
  before update on public.agencies
  for each row execute function public.set_updated_at();

create trigger clients_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

create trigger campaigns_updated_at
  before update on public.campaigns
  for each row execute function public.set_updated_at();

-- Helper: current user's agency ids
create or replace function public.user_agency_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select agency_id from public.agency_members where user_id = auth.uid();
$$;

create or replace function public.is_agency_member(target_agency uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.agency_members
    where agency_id = target_agency and user_id = auth.uid()
  );
$$;

create or replace function public.is_agency_admin(target_agency uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.agency_members
    where agency_id = target_agency
      and user_id = auth.uid()
      and role = 'admin'
  );
$$;

-- RLS
alter table public.agencies enable row level security;
alter table public.agency_members enable row level security;
alter table public.clients enable row level security;
alter table public.folders enable row level security;
alter table public.tags enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_tags enable row level security;
alter table public.scans enable row level security;
alter table public.health_checks enable row level security;
alter table public.reports enable row level security;
alter table public.report_shares enable row level security;
alter table public.insight_usage enable row level security;

-- Agencies
create policy "Members can view their agencies"
  on public.agencies for select
  using (id in (select public.user_agency_ids()));

create policy "Admins can update their agencies"
  on public.agencies for update
  using (public.is_agency_admin(id));

create policy "Authenticated users can create agencies"
  on public.agencies for insert
  with check (auth.uid() is not null);

-- Agency members
create policy "Members can view agency members"
  on public.agency_members for select
  using (public.is_agency_member(agency_id));

create policy "Admins can insert members"
  on public.agency_members for insert
  with check (
    public.is_agency_admin(agency_id)
    or (
      -- Allow first admin bootstrap: user inserting themselves as admin
      user_id = auth.uid()
      and role = 'admin'
      and not exists (
        select 1 from public.agency_members m where m.agency_id = agency_id
      )
    )
  );

create policy "Admins can update members"
  on public.agency_members for update
  using (public.is_agency_admin(agency_id));

create policy "Admins can delete members"
  on public.agency_members for delete
  using (public.is_agency_admin(agency_id));

-- Clients
create policy "Members can view clients"
  on public.clients for select
  using (public.is_agency_member(agency_id));

create policy "Members can insert clients"
  on public.clients for insert
  with check (public.is_agency_member(agency_id));

create policy "Members can update clients"
  on public.clients for update
  using (public.is_agency_member(agency_id));

create policy "Admins and AMs can delete clients"
  on public.clients for delete
  using (
    exists (
      select 1 from public.agency_members
      where agency_id = clients.agency_id
        and user_id = auth.uid()
        and role in ('admin', 'account_manager')
    )
  );

-- Folders
create policy "Members can manage folders"
  on public.folders for all
  using (public.is_agency_member(agency_id))
  with check (public.is_agency_member(agency_id));

-- Tags
create policy "Members can manage tags"
  on public.tags for all
  using (public.is_agency_member(agency_id))
  with check (public.is_agency_member(agency_id));

-- Campaigns
create policy "Members can view campaigns"
  on public.campaigns for select
  using (public.is_agency_member(agency_id));

create policy "Members can insert campaigns"
  on public.campaigns for insert
  with check (public.is_agency_member(agency_id));

create policy "Members can update campaigns"
  on public.campaigns for update
  using (public.is_agency_member(agency_id));

create policy "Admins and AMs can delete campaigns"
  on public.campaigns for delete
  using (
    exists (
      select 1 from public.agency_members
      where agency_id = campaigns.agency_id
        and user_id = auth.uid()
        and role in ('admin', 'account_manager')
    )
  );

-- Campaign tags
create policy "Members can manage campaign tags"
  on public.campaign_tags for all
  using (
    exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and public.is_agency_member(c.agency_id)
    )
  )
  with check (
    exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and public.is_agency_member(c.agency_id)
    )
  );

-- Scans: members read; inserts via service role / edge (redirect route uses service)
create policy "Members can view scans"
  on public.scans for select
  using (public.is_agency_member(agency_id));

-- Health checks
create policy "Members can view health checks"
  on public.health_checks for select
  using (
    exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and public.is_agency_member(c.agency_id)
    )
  );

-- Reports
create policy "Members can view reports"
  on public.reports for select
  using (public.is_agency_member(agency_id));

create policy "Members can insert reports"
  on public.reports for insert
  with check (public.is_agency_member(agency_id));

create policy "Members can update reports"
  on public.reports for update
  using (public.is_agency_member(agency_id));

create policy "Admins and AMs can delete reports"
  on public.reports for delete
  using (
    exists (
      select 1 from public.agency_members
      where agency_id = reports.agency_id
        and user_id = auth.uid()
        and role in ('admin', 'account_manager')
    )
  );

-- Report shares
create policy "Members can manage report shares"
  on public.report_shares for all
  using (
    exists (
      select 1 from public.reports r
      where r.id = report_id and public.is_agency_member(r.agency_id)
    )
  )
  with check (
    exists (
      select 1 from public.reports r
      where r.id = report_id and public.is_agency_member(r.agency_id)
    )
  );

-- Insight usage
create policy "Members can view insight usage"
  on public.insight_usage for select
  using (public.is_agency_member(agency_id));

create policy "Members can upsert insight usage"
  on public.insight_usage for insert
  with check (public.is_agency_member(agency_id));

create policy "Members can update insight usage"
  on public.insight_usage for update
  using (public.is_agency_member(agency_id));
