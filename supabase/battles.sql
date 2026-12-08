-- SKINOVA online case battles. Run after schema.sql: Supabase → SQL Editor → New query → paste → Run.
-- Then run battle-cases.sql (the case contents and odds the server rolls from).
-- Safe to run again (everything is "if not exists" / "or replace").
--
-- Every round is rolled here, in the database, when the last seat is filled: no player's browser decides
-- or can change a result. Rounds are only shown once their start time has passed, so nobody sees a drop early.
-- Battles use fictional demo dollars only. The tables have no policies: the API reaches them only through
-- the functions below, which check who is calling.

-- 1. Cases the server can roll: price in cents and items as [skin id, weight, value in cents].
create table if not exists public.battle_cases (
  case_id text primary key,
  name text not null,
  price bigint not null check (price > 0),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0)
);
alter table public.battle_cases enable row level security;
drop policy if exists "battle_cases: anyone can read" on public.battle_cases;
create policy "battle_cases: anyone can read" on public.battle_cases for select to anon, authenticated using (true);
grant select on public.battle_cases to anon, authenticated;

-- 2. Battles and their seats.
create table if not exists public.battles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  join_key text not null,
  view_key text not null,
  host uuid references auth.users (id) on delete set null,
  format text not null check (format in ('1v1', '2v2')),
  mode text not null check (mode in ('classic', 'crazy')),
  visibility text not null check (visibility in ('public', 'private')),
  case_ids text[] not null check (cardinality(case_ids) between 1 and 10),
  cost bigint not null check (cost > 0),
  round_ms int not null default 6500,
  created_at timestamptz not null default now(),
  starts_at timestamptz,
  ended_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  rolls jsonb,
  winner_team int,
  pot bigint
);
alter table public.battles enable row level security;

create table if not exists public.battle_seats (
  battle_id uuid not null references public.battles (id) on delete cascade,
  seat int not null check (seat between 0 and 3),
  team int not null check (team between 0 and 1),
  user_id uuid references auth.users (id) on delete set null,
  is_bot boolean not null default false,
  name text not null,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  total bigint,
  rounds_won int,
  prize bigint,
  primary key (battle_id, seat)
);
alter table public.battle_seats enable row level security;

create unique index if not exists battle_seats_user_once on public.battle_seats (battle_id, user_id) where user_id is not null;
create index if not exists battle_seats_user_idx on public.battle_seats (user_id);
create index if not exists battles_open_idx on public.battles (created_at) where starts_at is null and cancelled_at is null;
create index if not exists battles_public_idx on public.battles (visibility, created_at desc);
create index if not exists battles_ended_idx on public.battles (ended_at);

-- 3. Internal helpers (not callable through the API).
create or replace function public._battle_size(p_format text) returns int
language sql immutable set search_path = '' as $$ select case p_format when '2v2' then 4 else 2 end $$;

create or replace function public._battle_team(p_format text, p_seat int) returns int
language sql immutable set search_path = '' as $$ select case p_format when '2v2' then p_seat / 2 else p_seat end $$;

/** The seat on the other team that a winning seat takes the items of (1v1: the opponent; 2v2: the seat across). */
create or replace function public._battle_pair(p_format text, p_seat int) returns int
language sql immutable set search_path = '' as $$ select case p_format when '2v2' then (p_seat + 2) % 4 else 1 - p_seat end $$;

create or replace function public._battle_status(b public.battles) returns text
language sql stable set search_path = '' as $$
  select case
    when b.cancelled_at is not null then 'cancelled'
    when b.starts_at is null then 'waiting'
    when now() < b.starts_at then 'ready'
    when now() < b.ended_at then 'live'
    else 'finished' end
$$;

create or replace function public._battle_name(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select p.display_name from public.profiles p where p.id = p_user),
    (select l.display_name from public.leaderboard l where l.user_id = p_user),
    'Player')
$$;

/** One opening of a case with its published odds: returns [skin id, value in cents]. */
create or replace function public._battle_roll(p_case text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_items jsonb;
  v_total bigint;
  v_pick bigint;
  v_acc bigint := 0;
  e jsonb;
begin
  select c.items into v_items from public.battle_cases c where c.case_id = p_case;
  if v_items is null then raise exception 'unknown case %', p_case; end if;
  select sum((x ->> 1)::bigint) into v_total from jsonb_array_elements(v_items) x;
  v_pick := floor(random() * v_total)::bigint;
  for e in select x from jsonb_array_elements(v_items) x loop
    v_acc := v_acc + (e ->> 1)::bigint;
    if v_pick < v_acc then return jsonb_build_array(e ->> 0, (e ->> 2)::bigint); end if;
  end loop;
  e := v_items -> (jsonb_array_length(v_items) - 1);
  return jsonb_build_array(e ->> 0, (e ->> 2)::bigint);
end;
$$;

/** Rolls every round for every seat, picks the winner and schedules the start. Called once, when the battle is full. */
create or replace function public._battle_resolve(p_id uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  b public.battles;
  n int;
  r int;
  s int;
  v_roll jsonb;
  v_round jsonb;
  v_rolls jsonb := '[]'::jsonb;
  v_tot bigint[];
  v_won int[];
  v_team bigint[] := array[0, 0]::bigint[];
  v_best bigint;
  v_win int;
  v_start timestamptz;
begin
  select * into b from public.battles where id = p_id for update;
  if b.rolls is not null then return; end if;
  n := public._battle_size(b.format);
  v_tot := array_fill(0::bigint, array[n]);
  v_won := array_fill(0, array[n]);
  for r in 1 .. cardinality(b.case_ids) loop
    v_round := '[]'::jsonb;
    for s in 0 .. n - 1 loop
      v_roll := public._battle_roll(b.case_ids[r]);
      v_round := v_round || jsonb_build_array(v_roll);
      v_tot[s + 1] := v_tot[s + 1] + (v_roll ->> 1)::bigint;
    end loop;
    -- Round winner: best drop (lowest in Crazy mode). Tied seats all win the round.
    select case when b.mode = 'crazy' then min((x ->> 1)::bigint) else max((x ->> 1)::bigint) end into v_best from jsonb_array_elements(v_round) x;
    for s in 0 .. n - 1 loop
      if ((v_round -> s) ->> 1)::bigint = v_best then v_won[s + 1] := v_won[s + 1] + 1; end if;
    end loop;
    v_rolls := v_rolls || jsonb_build_array(v_round);
  end loop;
  for s in 0 .. n - 1 loop
    v_team[public._battle_team(b.format, s) + 1] := v_team[public._battle_team(b.format, s) + 1] + v_tot[s + 1];
  end loop;
  if v_team[1] = v_team[2] then v_win := floor(random() * 2)::int;
  elsif b.mode = 'crazy' then v_win := case when v_team[1] < v_team[2] then 0 else 1 end;
  else v_win := case when v_team[1] > v_team[2] then 0 else 1 end;
  end if;
  for s in 0 .. n - 1 loop
    update public.battle_seats set
      total = v_tot[s + 1],
      rounds_won = v_won[s + 1],
      prize = case when team = v_win then v_tot[s + 1] + v_tot[public._battle_pair(b.format, s) + 1] else 0 end
    where battle_id = p_id and seat = s;
  end loop;
  v_start := now() + interval '5 seconds';
  update public.battles set
    rolls = v_rolls,
    winner_team = v_win,
    pot = (select sum(x) from unnest(v_tot) x),
    starts_at = v_start,
    ended_at = v_start + make_interval(secs => cardinality(b.case_ids) * b.round_ms / 1000.0)
  where id = p_id;
end;
$$;

/** Unblocks the lobby: open battles expire after 15 minutes, a host gone for 2 minutes cancels, a player gone for 90 seconds frees the seat. */
create or replace function public._battle_cleanup() returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.battles set cancelled_at = now(), cancel_reason = 'expired'
    where starts_at is null and cancelled_at is null and created_at < now() - interval '15 minutes';
  update public.battles b set cancelled_at = now(), cancel_reason = 'host_left'
    where b.starts_at is null and b.cancelled_at is null
      and exists (select 1 from public.battle_seats s where s.battle_id = b.id and s.user_id = b.host and s.last_seen < now() - interval '2 minutes');
  delete from public.battle_seats s using public.battles b
    where s.battle_id = b.id and b.starts_at is null and b.cancelled_at is null
      and not s.is_bot and s.user_id is distinct from b.host and s.last_seen < now() - interval '90 seconds';
end;
$$;

/** What a caller may see of a battle. Private battles need a seat or one of the two links. */
create or replace function public._battle_view(p_id uuid, p_key text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  b public.battles;
  v_uid uuid := auth.uid();
  v_me int;
  v_status text;
  v_shown int := 0;
  v_keys jsonb;
begin
  select * into b from public.battles where id = p_id;
  if not found then raise exception 'battle not found' using errcode = 'P0002'; end if;
  if v_uid is not null then select s.seat into v_me from public.battle_seats s where s.battle_id = p_id and s.user_id = v_uid; end if;
  if b.visibility = 'private' and v_me is null and coalesce(p_key, '') not in (b.join_key, b.view_key) then
    raise exception 'invite link needed' using errcode = '42501';
  end if;
  v_status := public._battle_status(b);
  if b.starts_at is not null and now() >= b.starts_at then
    v_shown := least(cardinality(b.case_ids), floor(extract(epoch from now() - b.starts_at) * 1000 / b.round_ms)::int + 1);
  end if;
  v_keys := case
    when v_me is not null or p_key = b.join_key then jsonb_build_object('join', b.join_key, 'view', b.view_key)
    when p_key = b.view_key then jsonb_build_object('view', b.view_key)
  end;
  return jsonb_build_object(
    'code', b.code, 'format', b.format, 'mode', b.mode, 'visibility', b.visibility,
    'cases', to_jsonb(b.case_ids), 'cost', b.cost, 'round_ms', b.round_ms,
    'created_at', b.created_at, 'starts_at', b.starts_at, 'ended_at', b.ended_at,
    'status', v_status, 'cancel_reason', b.cancel_reason, 'server_now', now(),
    'you', v_me, 'is_host', coalesce(b.host = v_uid, false), 'keys', v_keys,
    'rounds', coalesce((select jsonb_agg(x.r order by x.i) from jsonb_array_elements(b.rolls) with ordinality x(r, i) where x.i <= v_shown), '[]'::jsonb),
    'winner_team', case when v_status = 'finished' then b.winner_team end,
    'pot', case when v_status = 'finished' then b.pot end,
    'seats', coalesce((select jsonb_agg(jsonb_build_object(
        'seat', s.seat, 'team', s.team, 'name', s.name, 'bot', s.is_bot,
        'me', v_uid is not null and s.user_id = v_uid, 'host', s.user_id = b.host,
        'online', s.is_bot or s.last_seen > now() - interval '45 seconds',
        'total', case when v_status = 'finished' then s.total end,
        'rounds_won', case when v_status = 'finished' then s.rounds_won end,
        'prize', case when v_status = 'finished' then s.prize end
      ) order by s.seat) from public.battle_seats s where s.battle_id = p_id), '[]'::jsonb)
  );
end;
$$;

-- 4. API (called with the anon key; the signed-in player is auth.uid()).
create or replace function public.battle_create(p_format text, p_mode text, p_visibility text, p_cases text[])
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_cost bigint;
  v_found int;
  v_id uuid;
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if p_format not in ('1v1', '2v2') or p_mode not in ('classic', 'crazy') or p_visibility not in ('public', 'private') then
    raise exception 'invalid options' using errcode = '22023';
  end if;
  if p_cases is null or cardinality(p_cases) not between 1 and 10 then raise exception 'pick 1 to 10 cases' using errcode = '22023'; end if;
  select coalesce(sum(c.price), 0), count(c.case_id) into v_cost, v_found
    from unnest(p_cases) x(id) left join public.battle_cases c on c.case_id = x.id;
  if v_found <> cardinality(p_cases) then raise exception 'unknown case' using errcode = '22023'; end if;
  perform public._battle_cleanup();
  if (select count(*) from public.battle_seats s join public.battles b on b.id = s.battle_id
      where s.user_id = v_uid and b.starts_at is null and b.cancelled_at is null) >= 3 then
    raise exception 'too many open battles' using errcode = '53400';
  end if;
  if (select count(*) from public.battles b where b.host = v_uid and b.created_at > now() - interval '1 hour') >= 40 then
    raise exception 'too many battles, wait a bit' using errcode = '53400';
  end if;
  insert into public.battles (code, join_key, view_key, host, format, mode, visibility, case_ids, cost)
  values (
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
    substr(replace(gen_random_uuid()::text, '-', ''), 1, 20),
    substr(replace(gen_random_uuid()::text, '-', ''), 1, 20),
    v_uid, p_format, p_mode, p_visibility, p_cases, v_cost)
  returning id into v_id;
  insert into public.battle_seats (battle_id, seat, team, user_id, name) values (v_id, 0, 0, v_uid, public._battle_name(v_uid));
  return public._battle_view(v_id, null);
end;
$$;

create or replace function public.battle_join(p_code text, p_key text default null, p_team int default null)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  b public.battles;
  n int;
  v_seat int;
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '28000'; end if;
  perform public._battle_cleanup();
  select * into b from public.battles where code = upper(p_code) for update;
  if not found then raise exception 'battle not found' using errcode = 'P0002'; end if;
  if exists (select 1 from public.battle_seats s where s.battle_id = b.id and s.user_id = v_uid) then
    return public._battle_view(b.id, p_key);
  end if;
  if b.cancelled_at is not null then raise exception 'battle cancelled' using errcode = '55000'; end if;
  if b.starts_at is not null then raise exception 'battle already started' using errcode = '55000'; end if;
  if b.visibility = 'private' and coalesce(p_key, '') <> b.join_key then raise exception 'invite link needed' using errcode = '42501'; end if;
  if (select count(*) from public.battle_seats s join public.battles x on x.id = s.battle_id
      where s.user_id = v_uid and x.starts_at is null and x.cancelled_at is null) >= 3 then
    raise exception 'too many open battles' using errcode = '53400';
  end if;
  n := public._battle_size(b.format);
  select min(g) into v_seat from generate_series(0, n - 1) g
    where not exists (select 1 from public.battle_seats s where s.battle_id = b.id and s.seat = g)
      and (p_team is null or public._battle_team(b.format, g) = p_team);
  if v_seat is null then raise exception 'battle full' using errcode = '55000'; end if;
  insert into public.battle_seats (battle_id, seat, team, user_id, name)
    values (b.id, v_seat, public._battle_team(b.format, v_seat), v_uid, public._battle_name(v_uid));
  if (select count(*) from public.battle_seats s where s.battle_id = b.id) = n then perform public._battle_resolve(b.id); end if;
  return public._battle_view(b.id, p_key);
end;
$$;

/** Leaves a battle that has not started. The host leaving cancels it for everyone. */
create or replace function public.battle_leave(p_code text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  b public.battles;
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '28000'; end if;
  select * into b from public.battles where code = upper(p_code) for update;
  if not found then raise exception 'battle not found' using errcode = 'P0002'; end if;
  if not exists (select 1 from public.battle_seats s where s.battle_id = b.id and s.user_id = v_uid) then
    return jsonb_build_object('left', true);
  end if;
  if b.starts_at is not null then raise exception 'battle already started' using errcode = '55000'; end if;
  if b.cancelled_at is not null then return jsonb_build_object('left', true); end if;
  if b.host = v_uid then
    update public.battles set cancelled_at = now(), cancel_reason = 'host_cancelled' where id = b.id;
  else
    delete from public.battle_seats s where s.battle_id = b.id and s.user_id = v_uid;
  end if;
  return jsonb_build_object('left', true);
end;
$$;

/** Host only: fills the empty seats with labelled bots so the battle never waits forever. */
create or replace function public.battle_fill_bots(p_code text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  b public.battles;
  n int;
  g int;
  v_names text[] := array['Bot Alfa', 'Bot Bravo', 'Bot Charlie', 'Bot Delta'];
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '28000'; end if;
  select * into b from public.battles where code = upper(p_code) for update;
  if not found then raise exception 'battle not found' using errcode = 'P0002'; end if;
  if b.host is distinct from v_uid then raise exception 'only the host can do that' using errcode = '42501'; end if;
  if b.cancelled_at is not null then raise exception 'battle cancelled' using errcode = '55000'; end if;
  if b.starts_at is not null then return public._battle_view(b.id, null); end if;
  n := public._battle_size(b.format);
  for g in 0 .. n - 1 loop
    if not exists (select 1 from public.battle_seats s where s.battle_id = b.id and s.seat = g) then
      insert into public.battle_seats (battle_id, seat, team, is_bot, name) values (b.id, g, public._battle_team(b.format, g), true, v_names[g + 1]);
    end if;
  end loop;
  perform public._battle_resolve(b.id);
  return public._battle_view(b.id, null);
end;
$$;

/** Current state of a battle. Seated players calling it count as connected. */
create or replace function public.battle_view(p_code text, p_key text default null)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  perform public._battle_cleanup();
  select b.id into v_id from public.battles b where b.code = upper(p_code);
  if v_id is null then raise exception 'battle not found' using errcode = 'P0002'; end if;
  if auth.uid() is not null then
    update public.battle_seats set last_seen = now() where battle_id = v_id and user_id = auth.uid();
  end if;
  return public._battle_view(v_id, p_key);
end;
$$;

/** Public battles: open ones to join, running ones to watch, and the ones that ended in the last 30 minutes. */
create or replace function public.battle_lobby()
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public._battle_cleanup();
  return coalesce((
    select jsonb_agg(row order by sort, created_at desc) from (
      select
        case public._battle_status(b) when 'waiting' then 0 when 'ready' then 1 when 'live' then 1 else 2 end as sort,
        b.created_at,
        jsonb_build_object(
          'code', b.code, 'format', b.format, 'mode', b.mode, 'cases', to_jsonb(b.case_ids), 'cost', b.cost,
          'status', public._battle_status(b), 'created_at', b.created_at, 'starts_at', b.starts_at, 'ended_at', b.ended_at,
          'winner_team', case when public._battle_status(b) = 'finished' then b.winner_team end,
          'pot', case when public._battle_status(b) = 'finished' then b.pot end,
          'size', public._battle_size(b.format),
          'seats', coalesce((select jsonb_agg(jsonb_build_object('seat', s.seat, 'team', s.team, 'name', s.name, 'bot', s.is_bot, 'me', s.user_id = auth.uid()) order by s.seat)
                    from public.battle_seats s where s.battle_id = b.id), '[]'::jsonb)
        ) as row
      from public.battles b
      where b.visibility = 'public' and b.cancelled_at is null
        and (b.starts_at is null or b.ended_at > now() - interval '30 minutes')
      order by b.created_at desc
      limit 40
    ) t), '[]'::jsonb);
end;
$$;

/** The caller's last battles (finished, running, waiting and cancelled). */
create or replace function public.battle_history(p_limit int default 30)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '28000'; end if;
  return coalesce((
    select jsonb_agg(row order by created_at desc) from (
      select b.created_at, jsonb_build_object(
        'code', b.code, 'format', b.format, 'mode', b.mode, 'visibility', b.visibility, 'cases', to_jsonb(b.case_ids), 'cost', b.cost,
        'status', public._battle_status(b), 'created_at', b.created_at, 'ended_at', b.ended_at, 'cancel_reason', b.cancel_reason,
        'you', s.seat, 'team', s.team,
        'won', case when public._battle_status(b) = 'finished' then s.team = b.winner_team end,
        'total', case when public._battle_status(b) = 'finished' then s.total end,
        'prize', case when public._battle_status(b) = 'finished' then s.prize end,
        'rounds_won', case when public._battle_status(b) = 'finished' then s.rounds_won end,
        'pot', case when public._battle_status(b) = 'finished' then b.pot end,
        'view_key', b.view_key,
        'players', (select jsonb_agg(jsonb_build_object('name', o.name, 'bot', o.is_bot, 'team', o.team) order by o.seat) from public.battle_seats o where o.battle_id = b.id)
      ) as row
      from public.battle_seats s join public.battles b on b.id = s.battle_id
      where s.user_id = v_uid
      order by b.created_at desc
      limit least(greatest(p_limit, 1), 60)
    ) t), '[]'::jsonb);
end;
$$;

/** The caller's battle numbers: all time and this week (weeks start Monday 00:00 UTC). */
create or replace function public.battle_stats()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_week timestamptz := date_trunc('week', now());
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '28000'; end if;
  return (
    select jsonb_build_object(
      'played', count(*), 'wins', count(*) filter (where s.team = b.winner_team),
      'rounds_won', coalesce(sum(s.rounds_won), 0), 'net', coalesce(sum(s.prize - b.cost), 0),
      'week_played', count(*) filter (where b.ended_at >= v_week), 'week_wins', count(*) filter (where b.ended_at >= v_week and s.team = b.winner_team),
      'best_drop', (select max(((b2.rolls -> (r.i - 1)) -> s2.seat ->> 1)::bigint)
                     from public.battle_seats s2 join public.battles b2 on b2.id = s2.battle_id
                     cross join lateral generate_series(1, cardinality(b2.case_ids)) r(i)
                     where s2.user_id = v_uid and b2.ended_at <= now() and b2.cancelled_at is null)
    )
    from public.battle_seats s join public.battles b on b.id = s.battle_id
    where s.user_id = v_uid and b.cancelled_at is null and b.ended_at <= now()
  );
end;
$$;

/** Weekly ranking of real players (bots excluded): most battles won, then best demo balance result. */
create or replace function public.battle_ranking()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_week timestamptz := date_trunc('week', now());
begin
  return jsonb_build_object(
    'week_start', v_week, 'week_end', v_week + interval '7 days',
    'rows', coalesce((
      select jsonb_agg(row order by wins desc, net desc, played desc) from (
        select count(*) filter (where s.team = b.winner_team) as wins, sum(s.prize - b.cost) as net, count(*) as played,
          jsonb_build_object(
            'name', (array_agg(s.name order by b.ended_at desc))[1],
            'me', s.user_id = auth.uid(),
            'played', count(*), 'wins', count(*) filter (where s.team = b.winner_team),
            'rounds_won', sum(s.rounds_won), 'net', sum(s.prize - b.cost)
          ) as row
        from public.battle_seats s join public.battles b on b.id = s.battle_id
        where not s.is_bot and s.user_id is not null and b.cancelled_at is null
          and b.ended_at >= v_week and b.ended_at <= now()
          and not public.is_hidden(s.user_id)
        group by s.user_id
        order by wins desc, net desc, played desc
        limit 25
      ) t), '[]'::jsonb)
  );
end;
$$;

-- 5. Who can call what. Helpers are internal; viewing, the lobby and the ranking are open to guests.
revoke execute on function public._battle_size(text), public._battle_team(text, int), public._battle_pair(text, int),
  public._battle_status(public.battles), public._battle_name(uuid), public._battle_roll(text), public._battle_resolve(uuid),
  public._battle_cleanup(), public._battle_view(uuid, text) from public, anon, authenticated;
revoke execute on function public.battle_create(text, text, text, text[]), public.battle_join(text, text, int), public.battle_leave(text),
  public.battle_fill_bots(text), public.battle_view(text, text), public.battle_lobby(), public.battle_history(int),
  public.battle_stats(), public.battle_ranking() from public, anon;
grant execute on function public.battle_view(text, text), public.battle_lobby(), public.battle_ranking() to anon, authenticated;
grant execute on function public.battle_create(text, text, text, text[]), public.battle_join(text, text, int), public.battle_leave(text),
  public.battle_fill_bots(text), public.battle_history(int), public.battle_stats() to authenticated;
