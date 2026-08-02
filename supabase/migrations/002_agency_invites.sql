-- Team invites (Phase 2)
create type public.invite_status as enum ('pending', 'accepted', 'revoked');

create table public.agency_invites (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  email text not null,
  role public.member_role not null default 'account_manager',
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  status public.invite_status not null default 'pending',
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

create index agency_invites_agency_id_idx on public.agency_invites (agency_id);
create index agency_invites_token_idx on public.agency_invites (token);

alter table public.agency_invites enable row level security;

create policy "Members can view invites"
  on public.agency_invites for select
  using (public.is_agency_member(agency_id));

create policy "Admins can insert invites"
  on public.agency_invites for insert
  with check (public.is_agency_admin(agency_id));

create policy "Admins can update invites"
  on public.agency_invites for update
  using (public.is_agency_admin(agency_id));

create policy "Admins can delete invites"
  on public.agency_invites for delete
  using (public.is_agency_admin(agency_id));

-- Allow authenticated users to read a pending invite by token (accept flow)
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

grant execute on function public.get_invite_by_token(text) to authenticated;
