-- ============================================================
-- ReelSaver Supabase Database Schema (Owner-Only RLS)
-- Paste this entire script into Supabase Dashboard -> SQL Editor -> Run
-- ============================================================

-- 1. Saved Places table
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null check (category in ('Cafe', 'Food', 'Stay', 'Shopping')),
  city text not null default '',
  address text not null default '',
  image text not null default '',
  distance text not null default '',
  source text not null default 'Saved from Instagram Reel',
  creator_handle text not null default '',
  reel_caption text not null default '',
  reel_url text not null default '',
  gps text not null default '',
  confidence text not null default '95%',
  notes text not null default '',
  status text not null default 'inbox' check (status in ('inbox', 'todo', 'visited')),
  has_reminder boolean not null default false,
  reminder_label text not null default '',
  on_map boolean not null default true,
  rating text not null default '',
  map_top_pct text not null default '45%',
  map_left_pct text not null default '50%',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (private by default)
alter table public.places enable row level security;

-- Drop old policies if re-running script
drop policy if exists "Users can view own places" on public.places;
drop policy if exists "Users can insert own places" on public.places;
drop policy if exists "Users can update own places" on public.places;
drop policy if exists "Users can delete own places" on public.places;

-- Explicit table privileges for authenticated users (required by newer Supabase projects)
grant usage on schema public to authenticated, anon;
grant select, insert, update, delete on public.places to authenticated;
grant select, insert, update, delete on public.lists to authenticated;
grant select, insert, update, delete on public.list_items to authenticated;
grant select on public.lists to anon;
grant select on public.list_items to anon;

-- Owner-only RLS Policies
create policy "Users can view own places"
  on public.places for select
  using (auth.uid() = user_id);

create policy "Users can insert own places"
  on public.places for insert
  with check (auth.uid() = user_id);

create policy "Users can update own places"
  on public.places for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own places"
  on public.places for delete
  using (auth.uid() = user_id);

-- Performance index
create index if not exists idx_places_user_status
  on public.places (user_id, status, created_at desc);

-- Auto-update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_places_updated_at on public.places;
create trigger set_places_updated_at
  before update on public.places
  for each row execute function public.handle_updated_at();

-- 2. Collaborative Lists (ready for Flow 4: shared hit-lists)
create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  is_public boolean not null default false,
  share_slug text unique default encode(gen_random_bytes(6), 'hex'),
  created_at timestamptz not null default now()
);

create table if not exists public.list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists(id) on delete cascade,
  place_id uuid not null references public.places(id) on delete cascade,
  added_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (list_id, place_id)
);

alter table public.lists enable row level security;
alter table public.list_items enable row level security;

drop policy if exists "Owners manage own lists" on public.lists;
drop policy if exists "Anyone can view public lists" on public.lists;
drop policy if exists "Owners manage own list items" on public.list_items;
drop policy if exists "Anyone can view items in public lists" on public.list_items;

create policy "Owners manage own lists"
  on public.lists for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Anyone can view public lists"
  on public.lists for select
  using (is_public = true);

create policy "Owners manage own list items"
  on public.list_items for all
  using (exists (
    select 1 from public.lists l
    where l.id = list_id and l.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.lists l
    where l.id = list_id and l.owner_id = auth.uid()
  ));

create policy "Anyone can view items in public lists"
  on public.list_items for select
  using (exists (
    select 1 from public.lists l
    where l.id = list_id and l.is_public = true
  ));
