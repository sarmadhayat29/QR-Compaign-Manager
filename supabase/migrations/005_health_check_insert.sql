-- Allow members to insert health check history for their agency campaigns
create policy "Members can insert health checks"
  on public.health_checks for insert
  with check (
    exists (
      select 1 from public.campaigns c
      where c.id = campaign_id and public.is_agency_member(c.agency_id)
    )
  );
