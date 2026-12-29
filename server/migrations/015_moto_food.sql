-- Stage 12b: a motorbike to buy, and food deliveries in Asmara. Only adds things.
-- The motorbike: cheap, fast, a small tank that goes far.
insert into play.vehicles values ('moto', 900, 10, 700);
-- The speed check for reported driving knows the motorbike (the same function as in 012, one line changed).
create or replace function play.act_valid(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare out_ jsonb; balls jsonb; r play.arcade_runs; run play.car_runs; g play.garage; v play.vehicles; o record; sc int; secs float8; m float8; top float8; today date := (now() at time zone 'Africa/Asmara')::date;
begin
  if action = 'arcadeStart' then
    out_ := play.act_casino(who, action, b);
    if b->>'game' = 'balloons' then
      select jsonb_agg(jsonb_build_object('x', round(((random() - 0.5) * 8)::numeric, 3), 'speed', round((1.7 + random() * 0.9)::numeric, 3), 'phase', round((random() * 6.28)::numeric, 3))) into balls from generate_series(1, 30);
      update play.arcade_runs set balloons = balls where id = (out_->>'run')::bigint; out_ := out_ || jsonb_build_object('balloons', balls);
    end if;
    return out_;
  elsif action = 'arcadeEnd' then
    select * into r from play.arcade_runs where id = (b->>'run')::bigint and player = who; if not found then perform play.stop('bad'); end if; if r.done_at is not null then perform play.stop('already'); end if;
    secs := extract(epoch from now() - r.started_at); if secs > 900 then perform play.stop('late'); end if;
    sc := case r.game when 'balloons' then play.replay_balloons(r.balloons, b->'log', secs) else play.replay_bricks(b->'log', secs) end; if sc is null then perform play.stop('bad'); end if;
    return play.act_casino(who, action, jsonb_build_object('run', r.id, 'score', sc));
  elsif action = 'drive' then
    select * into g from play.garage where id = (b->>'car')::bigint and player = who; m := (b->>'metres')::float; secs := (b->>'secs')::float;
    top := case g.vehicle when 'family' then 19 when 'moto' then 18 else 14 end; if m > (secs + 1) * top * 1.1 then perform play.stop('bad'); end if;
    out_ := play.act_casino(who, action, b); update play.car_runs set metres = metres + m where player = who and day = today and car = g.id and done_at is null; return out_;
  elsif action = 'carStart' then
    select * into g from play.garage where id = (b->>'car')::bigint and player = who; if not found then perform play.stop('needCar'); end if; select * into v from play.vehicles where id = g.vehicle;
    select * into o from play.car_offers(today) x where x.n = (b->>'n')::int; if found and g.fuel * v.metres < o.metres then perform play.stop('noFuel'); end if;
    out_ := play.act_casino(who, action, b); update play.car_runs set car = g.id, metres = 0 where player = who and day = today and n = o.n; return out_;
  elsif action = 'carFinish' then
    out_ := play.act_casino(who, action, b);
    select * into o from play.car_offers(today) x where x.n = (b->>'n')::int; select * into run from play.car_runs where player = who and day = today and n = o.n;
    if run.car is null then perform play.stop('notStarted'); end if;
    select * into g from play.garage where id = run.car and player = who; if not found then perform play.stop('needCar'); end if; select * into v from play.vehicles where id = g.vehicle;
    -- The straight distance of the job is the least fuel it can have used.
    if run.metres < o.metres - 15 then update play.garage set fuel = greatest(0, fuel - (o.metres - 15 - run.metres) / v.metres) where id = g.id returning * into g; end if;
    return out_ || jsonb_build_object('fuel', g.fuel);
  end if;
  return play.act_casino(who, action, b);
end $$;

-- Food deliveries start at the restaurant on Nakfa Street ('k0') and go to places of the city. Metres from the middle of Harnet Avenue.
-- d1 is Bahti Meskerem Square (real); the others are game places on real or game streets.
insert into play.checkpoints values ('k0', 62, -73), ('d1', 255, 0), ('d2', -85, -92), ('d3', 125, 62), ('d4', -160, 130), ('d5', 200, -78), ('d6', -30, 62);
create table play.food_runs (player uuid not null references play.players(id) on delete cascade, day date not null, n smallint not null check (n between 1 and 4), started_at timestamptz not null default now(), done_at timestamptz, pay integer, primary key (player, day, n));
alter table play.food_runs enable row level security;
-- Four deliveries a day, the same for everybody.
create function play.food_offers(d date) returns table (n integer, to_ text, metres integer, pay integer) language sql stable set search_path = '' as $$
  select k.n, 'd' || (1 + abs(hashtext(d::text || 'food' || k.n)) % 6), play.metres('k0', 'd' || (1 + abs(hashtext(d::text || 'food' || k.n)) % 6)), 12 + play.metres('k0', 'd' || (1 + abs(hashtext(d::text || 'food' || k.n)) % 6)) / 12
  from generate_series(1, 4) as k(n) order by k.n $$;

alter function play.act(uuid, text, jsonb) rename to act_stars;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; o record; r play.food_runs; secs double precision; today date := (now() at time zone 'Africa/Asmara')::date;
begin
  -- Taking a new car leaves an old taken car behind, unless the police are still after you.
  if action in ('steal', 'hijack') and not exists (select 1 from play.wanted where player = who) then delete from play.garage where player = who and stolen; end if;
  if action in ('foodStart', 'foodFinish') then
    select * into p from play.players where id = who; if p.town <> 'asmara' then perform play.stop('elsewhere'); end if;
    select * into o from play.food_offers(today) x where x.n = (b->>'n')::int; if not found then perform play.stop('bad'); end if;
    if action = 'foodStart' then
      if exists (select 1 from play.food_runs where player = who and day = today and n = o.n and done_at is not null) then perform play.stop('already'); end if;
      insert into play.food_runs (player, day, n) values (who, today, o.n) on conflict (player, day, n) do update set started_at = now(); return jsonb_build_object('n', o.n, 'to', o.to_);
    end if;
    select * into r from play.food_runs where player = who and day = today and n = o.n; if not found then perform play.stop('notStarted'); end if; if r.done_at is not null then perform play.stop('already'); end if;
    -- Nothing goes faster than a motorbike; food left for ten minutes is cold.
    secs := extract(epoch from now() - r.started_at); if secs < o.metres / 19.0 + 2 then perform play.stop('tooSoon'); end if; if secs > 600 then perform play.stop('late'); end if;
    update play.food_runs set done_at = now(), pay = o.pay where player = who and day = today and n = o.n; perform play.pay(who, o.pay, 6, 'food', 'n' || o.n); return jsonb_build_object('coins', o.pay, 'xp', 6);
  end if;
  return play.act_stars(who, action, b);
end $$;

alter function play.state(uuid) rename to state_stars;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select play.state_stars(who) || jsonb_build_object('food', coalesce((select jsonb_agg(jsonb_build_object('n', o.n, 'to', o.to_, 'metres', o.metres, 'pay', o.pay, 'started', r.started_at is not null and r.done_at is null, 'done', r.done_at is not null) order by o.n)
    from play.food_offers((now() at time zone 'Africa/Asmara')::date) o left join play.food_runs r on r.player = who and r.day = (now() at time zone 'Africa/Asmara')::date and r.n = o.n), '[]')) $$;
revoke all on all functions in schema play from public;
