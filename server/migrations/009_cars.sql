-- Habesha Play, Stage 11 part 2. Cars, fuel, theft, police and car jobs in Asmara. Only adds things.
-- Two cars to buy. Names, tank in litres and price. Fuel costs 3 coins a litre; one litre lasts 400 m (300 m for the family car).
create table play.vehicles (id text primary key, price integer not null, tank integer not null, metres integer not null);
insert into play.vehicles values ('city', 1600, 35, 400), ('family', 3200, 50, 300);
-- Cars that stand at the kerb of Harnet Avenue. Anybody can try to take one; the owner is not a player.
create table play.parked (id text primary key, vehicle text not null references play.vehicles(id));
insert into play.parked values ('p1','city'), ('p2','family'), ('p3','city'), ('p4','city'), ('p5','family'), ('p6','city');
-- Places on the street in metres from the middle of Harnet Avenue, for car jobs. The same numbers are in src/cars/cars.ts; a test compares them.
create table play.checkpoints (id text primary key, x double precision not null, z double precision not null);
insert into play.checkpoints values ('c1',-200,0), ('c2',-120,0), ('c3',-50,0), ('c4',20,0), ('c5',90,0), ('c6',160,0), ('c7',-50,-78), ('c8',160,-78);
create table play.garage (id bigint generated always as identity primary key, player uuid not null references play.players(id) on delete cascade, vehicle text not null references play.vehicles(id), fuel double precision not null check (fuel >= 0), stolen boolean not null default false, reported_at timestamptz not null default now(), since timestamptz not null default now());
create index on play.garage (player);
create unique index on play.garage (player, vehicle) where not stolen;
create unique index on play.garage (player) where stolen;
create table play.wanted (player uuid primary key references play.players(id) on delete cascade, since timestamptz not null default now());
create table play.thefts (player uuid not null references play.players(id) on delete cascade, spot text not null references play.parked(id), at timestamptz not null default now());
create index on play.thefts (player, at desc);
create table play.crimes (id bigint generated always as identity primary key, player uuid references play.players(id) on delete set null, what text not null, fine integer not null, at timestamptz not null default now());
create table play.car_runs (player uuid not null references play.players(id) on delete cascade, day date not null, n smallint not null check (n between 1 and 3), started_at timestamptz not null default now(), done_at timestamptz, pay integer, primary key (player, day, n));
do $$ declare t text; begin foreach t in array array['vehicles','parked','checkpoints','garage','wanted','thefts','crimes','car_runs'] loop execute format('alter table play.%I enable row level security', t); end loop; end $$;

create function play.metres(a text, b text) returns integer language sql stable set search_path = '' as $$ select round(sqrt(power(p.x - q.x, 2) + power(p.z - q.z, 2)))::int from play.checkpoints p, play.checkpoints q where p.id = a and q.id = b $$;
-- Three jobs a day, the same for everybody: take a car from one place to another.
create function play.car_offers(d date) returns table (n integer, from_ text, to_ text, metres integer, pay integer) language sql stable set search_path = '' as $$
  with k as (select g as n from generate_series(1, 3) g), c as (select id, row_number() over (order by id) - 1 as r from play.checkpoints),
  pick as (select k.n, a.id as f, (select b.id from c b where b.r = (a.r + 1 + abs(hashtext(d::text || 't' || k.n)) % 7) % 8) as t from k join c a on a.r = abs(hashtext(d::text || 'f' || k.n)) % 8)
  select p.n, p.f, p.t, play.metres(p.f, p.t), 15 + play.metres(p.f, p.t) / 15 from pick p order by p.n $$;

alter function play.act(uuid, text, jsonb) rename to act_social;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; v play.vehicles; g play.garage; s play.parked; w play.wanted; o record; r play.car_runs; fine integer; litres double precision; cost integer; today date := (now() at time zone 'Africa/Asmara')::date; secs double precision; m double precision;
begin
  if action in ('buyCar','refuel','steal','chase','arrest','escape','repaint','drive','carStart','carFinish') then
    select * into p from play.players where id = who; if p.town <> 'asmara' then perform play.stop('elsewhere'); end if;
    if action = 'buyCar' then
      select * into v from play.vehicles where id = b->>'vehicle'; if not found then perform play.stop('bad'); end if; if exists (select 1 from play.garage where player = who and vehicle = v.id and not stolen) then perform play.stop('already'); end if;
      perform play.pay(who, -v.price, 0, 'car', v.id); insert into play.garage (player, vehicle, fuel) values (who, v.id, v.tank) returning * into g; return jsonb_build_object('car', g.id, 'coins', -v.price);
    elsif action = 'refuel' then
      select * into g from play.garage where id = (b->>'car')::bigint and player = who; if not found then perform play.stop('bad'); end if; select * into v from play.vehicles where id = g.vehicle;
      litres := least(v.tank - g.fuel, coalesce((b->>'litres')::float, 0)); if litres < 1 then perform play.stop('full'); end if; litres := floor(litres); cost := litres * 3; perform play.pay(who, -cost, 0, 'fuel', g.vehicle); update play.garage set fuel = fuel + litres where id = g.id; return jsonb_build_object('litres', litres, 'coins', -cost);
    elsif action = 'steal' then
      select * into s from play.parked where id = b->>'spot'; if not found then perform play.stop('badSpot'); end if;
      if exists (select 1 from play.wanted where player = who) then perform play.stop('wanted'); end if; if exists (select 1 from play.garage where player = who and stolen) then perform play.stop('hasHot'); end if;
      if exists (select 1 from play.thefts where player = who and at > now() - interval '20 minutes') then perform play.stop('again'); end if;
      insert into play.thefts (player, spot) values (who, s.id); insert into play.garage (player, vehicle, fuel, stolen) values (who, s.vehicle, 10, true) returning * into g; insert into play.wanted (player) values (who); return jsonb_build_object('car', g.id);
    elsif action = 'chase' then
      if not exists (select 1 from play.garage where player = who and stolen) then perform play.stop('notHot'); end if; insert into play.wanted (player) values (who) on conflict do nothing; return '{}';
    elsif action = 'arrest' then
      select * into w from play.wanted where player = who; if not found then perform play.stop('notWanted'); end if; if now() - w.since < interval '6 seconds' then perform play.stop('tooSoon'); end if;
      fine := least(p.coins, 60); delete from play.garage where player = who and stolen; delete from play.wanted where player = who; insert into play.crimes (player, what, fine) values (who, 'theft', fine); perform play.pay(who, -fine, 0, 'fine', 'theft'); return jsonb_build_object('fine', fine);
    elsif action = 'escape' then
      select * into w from play.wanted where player = who; if not found then perform play.stop('notWanted'); end if; if now() - w.since < interval '45 seconds' then perform play.stop('tooSoon'); end if; delete from play.wanted where player = who; return '{}';
    elsif action = 'repaint' then
      select * into g from play.garage where id = (b->>'car')::bigint and player = who and stolen; if not found then perform play.stop('bad'); end if; if exists (select 1 from play.wanted where player = who) then perform play.stop('wanted'); end if;
      perform play.pay(who, -120, 0, 'repaint', g.vehicle); update play.garage set stolen = false where id = g.id; return jsonb_build_object('coins', -120);
    elsif action = 'drive' then
      select * into g from play.garage where id = (b->>'car')::bigint and player = who; if not found then perform play.stop('bad'); end if; select * into v from play.vehicles where id = g.vehicle;
      secs := (b->>'secs')::float; m := (b->>'metres')::float; if secs is null or m is null or secs < 1 or secs > 120 or m < 0 or m > secs * 24 or extract(epoch from now() - g.reported_at) < secs - 3 then perform play.stop('bad'); end if;
      update play.garage set fuel = greatest(0, fuel - m / v.metres), reported_at = now() where id = g.id returning * into g; return jsonb_build_object('fuel', g.fuel);
    elsif action = 'carStart' then
      select * into o from play.car_offers(today) x where x.n = (b->>'n')::int; if not found then perform play.stop('bad'); end if; if not exists (select 1 from play.garage where player = who) then perform play.stop('needCar'); end if;
      insert into play.car_runs (player, day, n) values (who, today, o.n) on conflict (player, day, n) do update set started_at = now() where play.car_runs.done_at is null; if exists (select 1 from play.car_runs where player = who and day = today and n = o.n and done_at is not null) then perform play.stop('already'); end if; return jsonb_build_object('n', o.n);
    else
      select * into o from play.car_offers(today) x where x.n = (b->>'n')::int; if not found then perform play.stop('bad'); end if;
      select * into r from play.car_runs where player = who and day = today and n = o.n; if not found then perform play.stop('notStarted'); end if; if r.done_at is not null then perform play.stop('already'); end if;
      secs := extract(epoch from now() - r.started_at); if secs < o.metres / 16.0 + 2 then perform play.stop('tooSoon'); end if; if secs > 900 then perform play.stop('late'); end if;
      update play.car_runs set done_at = now(), pay = o.pay where player = who and day = today and n = o.n; perform play.pay(who, o.pay, 8, 'carjob', 'n' || o.n); return jsonb_build_object('coins', o.pay, 'xp', 8);
    end if;
  end if;
  return play.act_social(who, action, b);
end $$;

alter function play.state(uuid) rename to state_social;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select play.state_social(who) || jsonb_build_object('cars', jsonb_build_object(
    'catalog', (select jsonb_agg(jsonb_build_object('id', id, 'price', price, 'tank', tank) order by price) from play.vehicles),
    'garage', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'vehicle', g.vehicle, 'fuel', round(g.fuel::numeric, 1), 'stolen', g.stolen) order by g.id) from play.garage g where g.player = who), '[]'),
    'wanted', (select extract(epoch from since) * 1000 from play.wanted where player = who),
    'fine', least(60, p.coins), 'repaint', 120,
    'jobs', coalesce((select jsonb_agg(jsonb_build_object('n', o.n, 'from', o.from_, 'to', o.to_, 'metres', o.metres, 'pay', o.pay, 'started', r.started_at is not null and r.done_at is null, 'done', r.done_at is not null) order by o.n)
      from play.car_offers((now() at time zone 'Africa/Asmara')::date) o left join play.car_runs r on r.player = who and r.day = (now() at time zone 'Africa/Asmara')::date and r.n = o.n), '[]')))
  from play.players p where p.id = who $$;
revoke all on all functions in schema play from public;
