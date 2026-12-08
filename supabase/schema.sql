-- SKINOVA accounts: run once in Supabase → SQL Editor → New query → Run.
-- Safe to run again (everything is "if not exists" / "or replace").

-- 1. Private save of each account (demo balance, collection, progress). Only its owner can read or write it.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Player' check (char_length(display_name) between 1 and 24),
  save jsonb not null default '{}'::jsonb check (pg_column_size(save) < 1000000),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
drop policy if exists "profiles: insert own" on public.profiles;
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: read own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: insert own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- 2. Public ranking of real players. Display names and demo stats only: emails are never stored here.
create table if not exists public.leaderboard (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 24),
  level int not null default 1 check (level between 1 and 1000),
  collection_value bigint not null default 0 check (collection_value between 0 and 100000000000),
  cases_opened int not null default 0 check (cases_opened >= 0),
  aim_best int not null default 0 check (aim_best between 0 and 1000),
  updated_at timestamptz not null default now()
);
alter table public.leaderboard enable row level security;

drop policy if exists "leaderboard: anyone can read" on public.leaderboard;
drop policy if exists "leaderboard: insert own" on public.leaderboard;
drop policy if exists "leaderboard: update own" on public.leaderboard;
create policy "leaderboard: anyone can read" on public.leaderboard for select to anon, authenticated using (true);
create policy "leaderboard: insert own" on public.leaderboard for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "leaderboard: update own" on public.leaderboard for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create index if not exists leaderboard_value_idx on public.leaderboard (collection_value desc);
create index if not exists leaderboard_level_idx on public.leaderboard (level desc);
create index if not exists leaderboard_aim_idx on public.leaderboard (aim_best desc);

-- 3. "Delete my account" button: removes the caller's login and, through the cascades, all their data.
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
