-- Personal QR library + profiles (consumer accounts)
-- Independent of agencies/campaigns — anonymous generator unchanged

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = user_id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = user_id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table public.saved_qr_codes (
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index saved_qr_codes_user_id_idx on public.saved_qr_codes (user_id);
create index saved_qr_codes_user_favorite_idx
  on public.saved_qr_codes (user_id, is_favorite)
  where is_favorite = true;
create index saved_qr_codes_user_updated_idx
  on public.saved_qr_codes (user_id, updated_at desc);
create index saved_qr_codes_user_downloaded_idx
  on public.saved_qr_codes (user_id, last_downloaded_at desc nulls last);

alter table public.saved_qr_codes enable row level security;

create policy "saved_qr_select_own"
  on public.saved_qr_codes for select
  using (auth.uid() = user_id);

create policy "saved_qr_insert_own"
  on public.saved_qr_codes for insert
  with check (auth.uid() = user_id);

create policy "saved_qr_update_own"
  on public.saved_qr_codes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "saved_qr_delete_own"
  on public.saved_qr_codes for delete
  using (auth.uid() = user_id);

-- Auto-create profile on signup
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
