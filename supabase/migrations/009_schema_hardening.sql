-- Schema hardening: align triggers, indexes, and documentation with current app
-- Safe to run on existing databases (idempotent where possible)

-- ---------------------------------------------------------------------------
-- updated_at triggers (profiles + personal library were missing these)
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

-- ---------------------------------------------------------------------------
-- Analytics breakdown indexes (browser / referrer charts on campaign detail)
-- ---------------------------------------------------------------------------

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

-- ---------------------------------------------------------------------------
-- Clarify parallel folder/tag models (agency campaigns vs personal library)
-- ---------------------------------------------------------------------------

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

-- ---------------------------------------------------------------------------
-- Ensure scan inserts from redirect route can use service role only
-- (members read via RLS; writes use admin client — no policy change needed)
-- ---------------------------------------------------------------------------
