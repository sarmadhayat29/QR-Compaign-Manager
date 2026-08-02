-- Public report share lookup (no auth required)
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
