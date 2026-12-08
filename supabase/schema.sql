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
create policy "leaderboard: insert own" on public.leaderboard for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "leaderboard: update own" on public.leaderboard for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- API access (Supabase may not grant it to new tables automatically). Row-level security above still decides which rows.
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.leaderboard to anon, authenticated;
grant insert, update on public.leaderboard to authenticated;

create index if not exists leaderboard_value_idx on public.leaderboard (collection_value desc);
create index if not exists leaderboard_level_idx on public.leaderboard (level desc);
create index if not exists leaderboard_aim_idx on public.leaderboard (aim_best desc);

-- 3. Administrators and ranking moderation.
-- Admins are listed by email in this table, which the API cannot read or change (no policies).
-- Add one with:  insert into public.admins (email) values ('their@email');
-- An admin must also have confirmed that email (they signed up with it and opened the confirmation link).
create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security;

-- Players an admin has hidden from the public ranking (offensive names, impossible scores).
create table if not exists public.leaderboard_hidden (
  user_id uuid primary key references auth.users (id) on delete cascade,
  hidden_at timestamptz not null default now()
);
alter table public.leaderboard_hidden enable row level security;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users u join public.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;

create or replace function public.is_hidden(target uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.leaderboard_hidden h where h.user_id = target);
$$;

-- Everyone sees the ranking without hidden players; a hidden player still sees their own row.
create policy "leaderboard: anyone can read" on public.leaderboard for select to anon, authenticated
  using (not public.is_hidden(user_id) or (select auth.uid()) = user_id);

-- Admin panel: every ranking entry, hidden ones included (display names and demo stats only, no emails).
create or replace function public.admin_players()
returns table (user_id uuid, display_name text, level int, collection_value bigint, cases_opened int, aim_best int, updated_at timestamptz, hidden boolean)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not an admin' using errcode = '42501'; end if;
  return query
    select l.user_id, l.display_name, l.level, l.collection_value, l.cases_opened, l.aim_best, l.updated_at, public.is_hidden(l.user_id)
    from public.leaderboard l order by l.collection_value desc;
end;
$$;

create or replace function public.admin_set_hidden(target uuid, hide boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not an admin' using errcode = '42501'; end if;
  if hide then insert into public.leaderboard_hidden (user_id) values (target) on conflict do nothing;
  else delete from public.leaderboard_hidden where user_id = target; end if;
end;
$$;

revoke execute on function public.is_admin(), public.admin_players(), public.admin_set_hidden(uuid, boolean) from public, anon;
grant execute on function public.is_admin(), public.admin_players(), public.admin_set_hidden(uuid, boolean) to authenticated;
grant execute on function public.is_hidden(uuid) to anon, authenticated;

-- 4. "Delete my account" button: removes the caller's login and, through the cascades, all their data.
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
