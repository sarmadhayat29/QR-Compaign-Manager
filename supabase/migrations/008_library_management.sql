-- QR library management: folders, tags, archive, activity

create table public.library_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create index library_folders_user_id_idx on public.library_folders (user_id);

alter table public.library_folders enable row level security;

create policy "library_folders_select_own"
  on public.library_folders for select using (auth.uid() = user_id);
create policy "library_folders_insert_own"
  on public.library_folders for insert with check (auth.uid() = user_id);
create policy "library_folders_update_own"
  on public.library_folders for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "library_folders_delete_own"
  on public.library_folders for delete using (auth.uid() = user_id);

alter table public.saved_qr_codes
  add column if not exists folder_id uuid references public.library_folders (id) on delete set null,
  add column if not exists tags text[] not null default '{}',
  add column if not exists archived_at timestamptz;

create index if not exists saved_qr_codes_folder_id_idx
  on public.saved_qr_codes (folder_id);
create index if not exists saved_qr_codes_archived_idx
  on public.saved_qr_codes (user_id, archived_at);
create index if not exists saved_qr_codes_tags_gin
  on public.saved_qr_codes using gin (tags);

create table public.library_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  qr_id uuid references public.saved_qr_codes (id) on delete set null,
  action text not null,
  label text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index library_activity_user_created_idx
  on public.library_activity (user_id, created_at desc);

alter table public.library_activity enable row level security;

create policy "library_activity_select_own"
  on public.library_activity for select using (auth.uid() = user_id);
create policy "library_activity_insert_own"
  on public.library_activity for insert with check (auth.uid() = user_id);
