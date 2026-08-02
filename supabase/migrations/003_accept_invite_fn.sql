-- Allow invitees to join via security definer function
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
