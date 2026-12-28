-- Habesha Play, Stage 7. Work in the city: deliveries, shifts, careers and city missions. Only adds things.
alter table play.players add column career text check (career in ('courier','waiter','assistant'));
create table play.jobs (
  player uuid not null references play.players(id) on delete cascade, career text not null check (career in ('courier','waiter','assistant')), points integer not null default 0 check (points >= 0), rep integer not null default 50 check (rep between 0 and 100),
  done integer not null default 0, failed integer not null default 0, earned integer not null default 0, since timestamptz not null default now(), primary key (player, career));
-- Places in metres from the middle of Harnet Avenue. The same numbers as in src/city/work.ts; a test compares them.
create table play.city_places (id text primary key, x double precision not null, z double precision not null);
insert into play.city_places values ('kitchen',62,-63.4), ('bar',-78,21.1), ('grocer',132,21.1), ('centre',-78,-63.4), ('amarket',-26,-110.5), ('acloth',-4,-110.5), ('station',206,92),
  ('a1',-183,-84), ('a2',-135,-144), ('a3',62,-84), ('a4',146,-12.5), ('a5',203.3,12.5), ('a6',-167,12.5), ('a7',-92,56.5), ('a8',48,56.5), ('a9',-22,-72), ('a10',118,56.5);
create table play.deliveries (
  id uuid primary key default gen_random_uuid(), player uuid not null references play.players(id) on delete cascade, slot bigint not null, n smallint not null, kind text not null, from_ text not null references play.city_places(id), to_ text not null references play.city_places(id),
  metres integer not null, pay integer not null, bonus integer not null, secs integer not null, accepted_at timestamptz not null default now(), collected_at timestamptz, ended_at timestamptz, result text check (result in ('great','late','lost','stopped')), coins integer not null default 0, unique (player, slot, n));
create index on play.deliveries (player, accepted_at desc); create index on play.deliveries (from_); create index on play.deliveries (to_);
create table play.shifts (id uuid primary key default gen_random_uuid(), player uuid not null references play.players(id) on delete cascade, career text not null, orders jsonb not null, started_at timestamptz not null default now(), ended_at timestamptz, good smallint, coins integer not null default 0);
create index on play.shifts (player, started_at desc);
-- City missions. Each step says how long it takes at least, in which town it happens, and sometimes at most.
create table play.quests (id text primary key, coins integer not null, xp integer not null, steps jsonb not null);
insert into play.quests values
  ('welcome', 30, 40, '[{},{"min":8},{"min":8,"bought":"macchiato"},{"min":8}]'), ('sketch', 40, 50, '[{},{"min":10},{"min":12},{"min":25},{"min":8}]'), ('film', 40, 50, '[{},{"min":15},{"min":15},{"min":3}]'),
  ('race', 35, 40, '[{},{"min":12,"max":55},{"min":30,"max":95}]'), ('cloth', 55, 60, '[{},{"min":3,"town":"village"},{"min":3}]');
create table play.quest_log (player uuid not null references play.players(id) on delete cascade, quest text not null references play.quests(id), step smallint not null default 0, at timestamptz not null default now(), done_at timestamptz, primary key (player, quest));
create index on play.quest_log (quest);
-- Work done in the city counts for the city, not for a village.
create table play.city_output (id bigint generated always as identity primary key, player uuid references play.players(id) on delete set null, kind text not null, amount integer not null, at timestamptz not null default now());
create index on play.city_output (player);
do $$ declare t text; begin foreach t in array array['jobs','city_places','deliveries','shifts','quests','quest_log','city_output'] loop execute format('alter table play.%I enable row level security', t); end loop; end $$;

create function play.rank_of(points integer) returns integer language sql immutable set search_path = '' as $$ select case when points >= 480 then 5 when points >= 260 then 4 when points >= 120 then 3 when points >= 40 then 2 else 1 end $$;
-- Higher rank and a good name pay more: ten percent for each rank, and up to ten percent more or less for the name.
create function play.wage(points integer, rep integer) returns double precision language sql immutable set search_path = '' as $$ select (1 + 0.1 * (play.rank_of(points) - 1)) * (0.9 + rep / 500.0) $$;
create function play.slot() returns bigint language sql stable set search_path = '' as $$ select floor(extract(epoch from now()) / 600)::bigint $$;

-- The offers change every ten minutes. The same player always gets the same offer for the same time and number.
create function play.contract(who uuid, slot_ bigint, k integer) returns jsonb language plpgsql stable set search_path = '' as $$
declare j play.jobs; s text := who::text || slot_ || '/' || k; what text; a play.city_places; b play.city_places; m integer; pay_ integer; factor double precision; pace double precision;
begin
  select * into j from play.jobs where player = who and career = 'courier'; if not found then return null; end if;
  what := (array['food','groceries','parcel','cloth','documents','fragile','grain'])[1 + floor(play.dice(s || 'k') * least(7, 3 + play.rank_of(j.points)))];
  select * into a from play.city_places where id = case what when 'food' then case when play.dice(s || 'f') < 0.5 then 'kitchen' else 'bar' end when 'groceries' then 'grocer' when 'parcel' then 'station' when 'cloth' then 'acloth' when 'documents' then 'centre' when 'fragile' then 'acloth' else 'amarket' end;
  select * into b from play.city_places where id = 'a' || (1 + floor(play.dice(s || 't') * 10))::int; m := round(abs(a.x - b.x) + abs(a.z - b.z));
  factor := case what when 'documents' then 1.25 when 'fragile' then 1.45 when 'grain' then 1.5 when 'food' then 1.1 else 1 end; pace := case what when 'food' then 3.2 when 'documents' then 3.2 when 'grain' then 1.9 when 'fragile' then 2.1 else 2.6 end;
  pay_ := round((10 + m * 0.06) * factor * play.wage(j.points, j.rep)); return jsonb_build_object('slot', slot_, 'n', k, 'kind', what, 'from', a.id, 'to', b.id, 'metres', m, 'pay', pay_, 'bonus', ceil(pay_ * 0.3), 'secs', 25 + ceil(m / pace));
end $$;

create function play.today(at timestamptz) returns boolean language sql stable set search_path = '' as $$ select at >= play.day()::timestamp at time zone 'utc' $$;
create function play.credit(who uuid, what text, good boolean, gain integer, name_ integer, amount integer) returns void language sql set search_path = '' as $$
  update play.jobs set points = points + gain, rep = greatest(0, least(100, rep + name_)), done = done + case when good then 1 else 0 end, failed = failed + case when good then 0 else 1 end, earned = earned + amount where player = who and career = what $$;

-- What guests and customers want in one shift.
create function play.orders(what text) returns jsonb language plpgsql volatile set search_path = '' as $$
declare out_ jsonb := '[]'; prices jsonb := '{"soap":3,"sugar":4,"oil":9,"pasta":5,"candles":2,"tea":6}'; dishes text[] := array['shiro','pasta','zigni','salad']; items jsonb; total integer; last_ integer := 0; t integer; k text; q integer;
begin
  if what = 'waiter' then for i in 1 .. 5 loop loop t := 1 + floor(random() * 4); exit when t <> last_; end loop; last_ := t; out_ := out_ || jsonb_build_array(jsonb_build_object('table', t, 'dish', dishes[1 + floor(random() * 4)])); end loop; return out_; end if;
  for i in 1 .. 4 loop items := '{}'; total := 0; for k in select key from jsonb_object_keys(prices) key order by random() limit 2 + (i > 2)::int loop q := 1 + floor(random() * 3); items := items || jsonb_build_object(k, q); total := total + q * (prices->>k)::int; end loop;
    out_ := out_ || jsonb_build_array(jsonb_build_object('items', items, 'total', total, 'paid', case when random() < 0.5 then (total / 10 + 1) * 10 else (total / 50 + 1) * 50 end)); end loop; return out_;
end $$;

alter function play.act(uuid, text, jsonb) rename to act_trade;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; j play.jobs; d play.deliveries; h play.shifts; q play.quests; l play.quest_log; o jsonb; want text; c integer := 0; n_ integer; shaken integer; took double precision; near double precision; score integer := 0; res text; one jsonb; step jsonb; tip integer := 0;
begin
  if action not in ('apply','quit','accept','collect','handover','stop','shift','shiftEnd','quest') then return play.act_trade(who, action, b); end if;
  select * into p from play.players where id = who; select * into j from play.jobs where player = who and career = p.career;
  if action <> 'quest' and p.town <> 'asmara' then perform play.stop('inCity'); end if;
  select * into d from play.deliveries where player = who and ended_at is null;
  case action
  when 'apply' then
    want := b->>'career'; if want is null or want not in ('courier','waiter','assistant') then perform play.stop('bad'); end if; if want = p.career then return '{}'; end if; if d.id is not null then perform play.stop('busy'); end if;
    -- Requirements: a waiter has made three good deliveries; a shop assistant is a level 3 player or a waiter of rank 2.
    if want = 'waiter' and coalesce((select done from play.jobs where player = who and career = 'courier'), 0) < 3 then perform play.stop('needDeliveries'); end if;
    if want = 'assistant' and play.level(p.xp) < 3 and coalesce((select play.rank_of(points) from play.jobs where player = who and career = 'waiter'), 0) < 2 then perform play.stop('needLevel'); end if;
    insert into play.jobs (player, career) values (who, want) on conflict do nothing; update play.players set career = want where id = who; return jsonb_build_object('career', want);
  when 'quit' then if d.id is not null then perform play.stop('busy'); end if; update play.players set career = null where id = who; return '{}';
  when 'accept' then
    if p.career is distinct from 'courier' then perform play.stop('noJob'); end if; if d.id is not null then perform play.stop('busy'); end if; n_ := (b->>'n')::int; if n_ is null or n_ not between 1 and 4 or (b->>'slot')::bigint is distinct from play.slot() then perform play.stop('gone'); end if;
    if (select count(*) from play.deliveries where player = who and play.today(accepted_at)) >= 20 then perform play.stop('enough'); end if; if exists (select 1 from play.deliveries where player = who and slot = play.slot() and n = n_) then perform play.stop('gone'); end if;
    o := play.contract(who, play.slot(), n_); insert into play.deliveries (player, slot, n, kind, from_, to_, metres, pay, bonus, secs) values (who, play.slot(), n_, o->>'kind', o->>'from', o->>'to', (o->>'metres')::int, (o->>'pay')::int, (o->>'bonus')::int, (o->>'secs')::int); return '{}';
  when 'collect' then if d.id is null or d.collected_at is not null then perform play.stop('gone'); end if; if now() < d.accepted_at + interval '2 seconds' then perform play.stop('notYet'); end if; update play.deliveries set collected_at = now() where id = d.id; return '{}';
  when 'handover' then
    if d.id is null or d.collected_at is null then perform play.stop('gone'); end if; took := extract(epoch from now() - d.collected_at); select sqrt(power(f.x - t.x, 2) + power(f.z - t.z, 2)) into near from play.city_places f, play.city_places t where f.id = d.from_ and t.id = d.to_;
    -- Nobody runs faster than eight metres a second.
    if took < near / 8 then perform play.stop('notYet'); end if; shaken := greatest(0, least(3, coalesce((b->>'shaken')::int, 0)));
    if took > d.secs * 2 or (d.kind = 'fragile' and shaken = 3) then res := 'lost'; elsif took > d.secs then res := 'late'; c := d.pay; else res := 'great'; tip := floor(d.bonus * (1 - shaken / 3.0)); c := d.pay + tip; end if;
    update play.deliveries set ended_at = now(), result = res, coins = c where id = d.id; perform play.credit(who, 'courier', res <> 'lost', case res when 'great' then 12 when 'late' then 5 else 0 end, case res when 'great' then 3 when 'late' then 0 else -8 end, c);
    if c > 0 then insert into play.city_output (player, kind, amount) values (who, 'delivery', c); end if; perform play.pay(who, c, case res when 'great' then 12 when 'late' then 6 else 0 end, 'delivery', d.kind); return jsonb_build_object('coins', c, 'tip', tip, 'result', res);
  when 'stop' then if d.id is null then perform play.stop('gone'); end if; update play.deliveries set ended_at = now(), result = 'stopped' where id = d.id; perform play.credit(who, 'courier', false, 0, -4, 0); return '{}';
  when 'shift' then
    if p.career is null or p.career not in ('waiter','assistant') then perform play.stop('noJob'); end if; delete from play.shifts where player = who and ended_at is null and started_at < now() - interval '15 minutes'; update play.shifts set ended_at = now(), good = 0 where player = who and ended_at is null;
    if (select count(*) from play.shifts where player = who and career = p.career and play.today(started_at)) >= 3 then perform play.stop('enough'); end if; insert into play.shifts (player, career, orders) values (who, p.career, play.orders(p.career)) returning * into h; return jsonb_build_object('shift', h.id, 'orders', h.orders);
  when 'shiftEnd' then
    select * into h from play.shifts where id = (b->>'shift')::uuid and player = who and ended_at is null; if not found then perform play.stop('gone'); end if; took := extract(epoch from now() - h.started_at); if took > 900 then update play.shifts set ended_at = now(), good = 0 where id = h.id; return jsonb_build_object('good', 0, 'of', jsonb_array_length(h.orders)); end if;
    if took < (case h.career when 'waiter' then 20 else 8 end) then perform play.stop('notYet'); end if; if jsonb_typeof(b->'answers') is distinct from 'array' then perform play.stop('bad'); end if;
    for i in 0 .. jsonb_array_length(h.orders) - 1 loop one := h.orders->i; if h.career = 'waiter' then if b->'answers'->>i = one->>'dish' then score := score + 1; end if; elsif b->'answers'->i->'items' = one->'items' and (b->'answers'->i->>'change') = ((one->>'paid')::int - (one->>'total')::int)::text then score := score + 1; end if; end loop;
    n_ := jsonb_array_length(h.orders); if score = n_ and took <= (case h.career when 'waiter' then 150 else 120 end) then tip := 10; end if; c := round(score * case h.career when 'waiter' then 7 else 9 end * play.wage(j.points, j.rep)) + tip;
    update play.shifts set ended_at = now(), good = score, coins = c where id = h.id;
    perform play.credit(who, h.career, score * 2 > n_, score * 4, case when score = n_ then 4 when score * 2 > n_ then 1 else -6 end, c); if c > 0 then insert into play.city_output (player, kind, amount) values (who, h.career, c); end if; perform play.pay(who, c, score * 4, 'shift', h.career); return jsonb_build_object('coins', c, 'tip', tip, 'good', score, 'of', n_);
  when 'quest' then
    select * into q from play.quests where id = b->>'id'; if not found then perform play.stop('bad'); end if; n_ := (b->>'step')::int; select * into l from play.quest_log where player = who and quest = q.id; if l.done_at is not null then perform play.stop('already'); end if;
    if n_ is null or n_ <> coalesce(l.step + 1, 0) or n_ >= jsonb_array_length(q.steps) then perform play.stop('order'); end if; step := q.steps->n_; if p.town <> coalesce(step->>'town', 'asmara') then perform play.stop(case when step ? 'town' then 'inVillage' else 'inCity' end); end if;
    if n_ = 0 then insert into play.quest_log (player, quest) values (who, q.id); return '{}'; end if; took := extract(epoch from now() - l.at); if took < coalesce((step->>'min')::int, 0) then perform play.stop('notYet'); end if;
    if step ? 'max' and took > (step->>'max')::int then delete from play.quest_log where player = who and quest = q.id; return '{"again":true}'; end if;
    if step ? 'bought' and not exists (select 1 from play.ledger where player = who and kind = 'buy' and ref = step->>'bought' and at > (select max(at) - interval '30 minutes' from play.quest_log where player = who and quest = q.id)) then perform play.stop('buyFirst'); end if;
    if n_ < jsonb_array_length(q.steps) - 1 then update play.quest_log set step = n_, at = now() where player = who and quest = q.id; return '{}'; end if;
    update play.quest_log set step = n_, at = now(), done_at = now() where player = who and quest = q.id; perform play.pay(who, q.coins, q.xp, 'quest', q.id); return jsonb_build_object('coins', q.coins, 'xp', q.xp, 'done', true);
  end case;
end $$;

alter function play.state(uuid) rename to state_trade;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select play.state_trade(who) || jsonb_build_object('work', jsonb_build_object(
    'career', p.career, 'slot', play.slot(), 'left', greatest(0, 20 - (select count(*) from play.deliveries where player = who and play.today(accepted_at))),
    'shifts', greatest(0, 3 - (select count(*) from play.shifts s where s.player = who and s.career = p.career and play.today(s.started_at))),
    'jobs', coalesce((select jsonb_object_agg(career, jsonb_build_object('rank', play.rank_of(points), 'points', points, 'rep', rep, 'done', done, 'failed', failed, 'earned', earned)) from play.jobs where player = who), '{}'),
    'offers', case when p.career = 'courier' then coalesce((select jsonb_agg(play.contract(who, play.slot(), k) order by k) from generate_series(1, 4) k where not exists (select 1 from play.deliveries where player = who and slot = play.slot() and n = k)), '[]') else '[]' end,
    'now', (select jsonb_build_object('kind', kind, 'from', from_, 'to', to_, 'metres', metres, 'pay', pay, 'bonus', bonus, 'secs', secs, 'collected', floor(extract(epoch from collected_at) * 1000)) from play.deliveries where player = who and ended_at is null),
    'last', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'to', to_, 'result', result, 'coins', coins) order by ended_at desc) from (select * from play.deliveries where player = who and ended_at is not null order by ended_at desc limit 8) x), '[]'),
    'quests', coalesce((select jsonb_object_agg(quest, jsonb_build_object('step', step, 'done', done_at is not null, 'at', floor(extract(epoch from at) * 1000))) from play.quest_log where player = who), '{}'),
    'city', coalesce((select sum(amount) from play.city_output), 0), 'mine', coalesce((select sum(amount) from play.city_output where player = who), 0)))
  from play.players p where p.id = who $$;
revoke all on all functions in schema play from public;
