-- Habesha Play, Stage 5. All rules of the village economy. The game only asks; every amount is decided here.

create function play.stop(code text) returns void language plpgsql set search_path = '' as $$ begin raise exception using errcode = 'HP001', message = code; end $$;
create function play.level(xp integer) returns integer language sql immutable set search_path = '' as $$ select xp / 100 + 1 $$;
-- A number from 0 up to 1 that is always the same for the same words.
create function play.dice(words text) returns double precision language sql immutable set search_path = '' as $$ select ('x' || substr(md5(words), 1, 7))::bit(28)::int / 268435456.0 $$;
create function play.day() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'utc')::date $$;
-- The four seasons of the highland year pass in four real days: rain, harvest, dry, small rains.
create function play.season() returns text language sql stable set search_path = '' as $$ select (array['kremti','qewi','hagay','tsdya'])[(play.day() - date '2026-01-01') % 4 + 1] $$;

create function play.supply(c text) returns double precision language sql stable set search_path = '' as $$ select supply * power(0.5, extract(epoch from now() - at) / 10800.0) from play.market where crop = c $$;
create function play.unit(c text, supply double precision) returns double precision language sql stable set search_path = '' as $$
  select i.price * (0.88 + 0.24 * play.dice(c || play.day())) * (case play.season() when 'kremti' then 1.1 when 'qewi' then 0.9 when 'hagay' then 1.15 else 1 end) * greatest(0.35, exp(-supply / 90)) from play.items i where i.id = c $$;
-- What the traders pay for a number of units. Each unit makes the next one a little cheaper.
create function play.offer(c text, qty integer) returns integer language sql stable set search_path = '' as $$ select floor(sum(play.unit(c, play.supply(c) + k)))::int from generate_series(0, qty - 1) k $$;

create function play.pay(who uuid, amount integer, points integer, what text, ref text default '') returns void language plpgsql set search_path = '' as $$
declare left_ integer;
begin
  update play.players set coins = coins + amount, xp = xp + points where id = who and coins + amount >= 0 returning coins into left_;
  if not found then perform play.stop('coins'); end if;
  insert into play.ledger (player, coins, xp, kind, ref, balance) values (who, amount, points, what, ref, left_);
end $$;
create function play.give(who uuid, what text, n integer) returns void language plpgsql set search_path = '' as $$
begin
  if n >= 0 then insert into play.inventory values (who, what, n) on conflict (player, item) do update set qty = play.inventory.qty + excluded.qty;
  else update play.inventory set qty = qty + n where player = who and item = what and qty + n >= 0; if not found then perform play.stop('missing'); end if; end if;
end $$;
create function play.has(who uuid, what text) returns integer language sql stable set search_path = '' as $$ select coalesce((select qty from play.inventory where player = who and item = what), 0) $$;

-- Four small jobs a day, made from the farm, the market, the animals and the village itself.
create function play.daily(who uuid) returns void language plpgsql set search_path = '' as $$
declare d date := play.day(); s text := who::text || d; crop text; q integer;
begin
  if exists (select 1 from play.missions where player = who and day = d) then return; end if;
  crop := (array['barley','teff','sorghum'])[1 + floor(play.dice(s || 'c') * 3)]; q := 3 + floor(play.dice(s || 'q') * 4);
  insert into play.missions (player, day, n, kind, data, coins, xp) values
    (who, d, 1, 'deliver', jsonb_build_object('item', crop, 'qty', q, 'to', (array['letebrhan','mehret','saba','berhane'])[1 + floor(play.dice(s || 't') * 4)]), 10 + ceil(q * (select price from play.items where id = crop) * 1.6), 20),
    (who, d, 2, 'carry', jsonb_build_object('from', 'store', 'to', (array['yard','awdi','spring'])[1 + floor(play.dice(s || 'p') * 3)]), 35, 15),
    (who, d, 3, 'find', jsonb_build_object('spot', floor(play.dice(s || 'f') * 8)::int, 'for', (array['selam','tesfay','kidane'])[1 + floor(play.dice(s || 'w') * 3)]), 20, 15),
    (who, d, 4, 'harvest', jsonb_build_object('qty', 8 + 2 * floor(play.dice(s || 'h') * 4)::int), 30, 25)
  on conflict do nothing;
end $$;

-- Gebeta is played again from its moves with the same rules as src/games/gebeta.ts. Returns win, loss, draw or null when the moves are not legal or not finished.
create function play.gebeta(moves text) returns text language plpgsql immutable set search_path = '' as $$
declare holes integer[] := array_fill(4, array[12]); store integer[] := array[0,0]; me integer := 0; quiet integer := 0; m integer; at_ integer; hand integer; sown integer; took boolean; k integer; side integer; done boolean := false; other integer;
begin
  if moves is null or length(moves) not between 2 and 400 or moves !~ '^[0-9ab]+$' then return null; end if;
  for i in 1 .. length(moves) loop
    if done then return null; end if;
    m := strpos('0123456789ab', substr(moves, i, 1)) - 1; if m / 6 <> me or holes[m + 1] = 0 then return null; end if;
    at_ := m; hand := holes[at_ + 1]; holes[at_ + 1] := 0; sown := 0; took := false;
    while hand > 0 loop
      at_ := (at_ + 1) % 12; holes[at_ + 1] := holes[at_ + 1] + 1; hand := hand - 1; sown := sown + 1;
      if holes[at_ + 1] = 4 then side := case when hand = 0 then me else at_ / 6 end; store[side + 1] := store[side + 1] + 4; holes[at_ + 1] := 0; took := true; exit when hand = 0;
      elsif hand = 0 and holes[at_ + 1] > 1 and sown < 400 then hand := holes[at_ + 1]; holes[at_ + 1] := 0; end if;
    end loop;
    quiet := case when took then 0 else quiet + 1 end; other := 1 - me; k := 0; for h in 1 .. 6 loop k := k + holes[other * 6 + h]; end loop;
    if quiet >= 40 then for h in 1 .. 12 loop store[(h - 1) / 6 + 1] := store[(h - 1) / 6 + 1] + holes[h]; end loop; done := true;
    elsif k = 0 then for h in 1 .. 12 loop store[me + 1] := store[me + 1] + holes[h]; end loop; done := true; end if;
    me := other;
  end loop;
  if not done then return null; end if;
  return case when store[1] > store[2] then 'win' when store[1] < store[2] then 'loss' else 'draw' end;
end $$;

create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'name', p.name, 'coins', p.coins, 'xp', p.xp, 'level', play.level(p.xp), 'water', p.water, 'jar', case when play.has(who, 'big-jar') > 0 then 8 else 4 end,
    'given', coalesce((select sum(amount) from play.output where player = who), 0), 'now', floor(extract(epoch from now()) * 1000), 'season', play.season(), 'saved', floor(extract(epoch from p.saved_at) * 1000),
    'items', coalesce((select jsonb_object_agg(item, qty) from play.inventory where player = who and qty > 0), '{}'),
    'plots', coalesce((select jsonb_agg(jsonb_build_object('n', n, 'state', state, 'crop', crop, 'planted', floor(extract(epoch from planted_at) * 1000), 'ripe', floor(extract(epoch from ripe_at) * 1000), 'need', need, 'watered', watered) order by n) from play.plots where player = who), '[]'),
    'prices', (select jsonb_object_agg(id, round(play.unit(id, play.supply(id))::numeric, 1)) from play.crops),
    'missions', coalesce((select jsonb_agg(jsonb_build_object('n', n, 'kind', kind, 'data', data, 'coins', coins, 'xp', xp, 'progress', progress, 'started', started_at is not null, 'done', done_at is not null) order by n) from play.missions where player = who and day = play.day()), '[]'),
    'paidWins', (select count(*) from play.matches where player = who and paid and ended_at >= play.day()::timestamp at time zone 'utc'))
  from play.players p where p.id = who $$;

create function play.catalog() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('items', (select jsonb_object_agg(id, jsonb_build_object('kind', kind, 'price', price, 'once', once)) from play.items), 'crops', (select jsonb_object_agg(id, jsonb_build_object('minutes', minutes, 'yield', yield, 'waterings', waterings)) from play.crops), 'plots', jsonb_build_array(0, 0, 80, 160, 280, 440), 'wins', jsonb_build_array(8, 15, 25)) $$;

-- One request. Returns what happened, for the message on the screen.
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; f play.plots; c play.crops; i play.items; m play.missions; g play.matches; k integer := 0; q integer; total integer; cost integer; s text := play.season(); r text; won boolean := false; spot integer;
begin
  select * into p from play.players where id = who;
  if action in ('plot','plough','plant','water','harvest') then
    k := (b->>'n')::int; if k is null or k not between 1 and 6 then perform play.stop('bad'); end if;
    select * into f from play.plots where player = who and n = k; if not found and action <> 'plot' then perform play.stop('notYours'); end if;
  end if;
  case action
  when 'plot' then
    if f.n is not null then perform play.stop('already'); end if;
    if k > 1 and not exists (select 1 from play.plots where player = who and n = k - 1) then perform play.stop('order'); end if;
    cost := (array[0, 0, 80, 160, 280, 440])[k]; if cost > 0 then perform play.pay(who, -cost, 0, 'plot', k::text); end if;
    insert into play.plots (player, n) values (who, k); return jsonb_build_object('coins', -cost);
  when 'plough' then
    if f.state <> 'rough' then perform play.stop('already'); end if; update play.plots set state = 'ready' where player = who and n = k; perform play.pay(who, 0, 1, 'plough', k::text); return jsonb_build_object('xp', 1);
  when 'plant' then
    if f.state <> 'ready' then perform play.stop('soil'); end if; select * into c from play.crops where id = b->>'crop'; if not found then perform play.stop('bad'); end if;
    perform play.give(who, c.id || '-seed', -1);
    q := case when c.id = 'sorghum' then least(c.waterings, case s when 'kremti' then 0 else 1 end) else c.waterings + case s when 'kremti' then -1 when 'hagay' then 1 else 0 end end;
    update play.plots set state = 'growing', crop = c.id, planted_at = now(), ripe_at = now() + make_interval(mins => c.minutes), need = q, watered = 0 where player = who and n = k;
    insert into play.output (village, player, kind, amount) select p.village, who, 'seed', -price from play.items where id = c.id || '-seed';
    perform play.pay(who, 0, 2, 'plant', c.id); return jsonb_build_object('xp', 2);
  when 'fill' then
    q := case when play.has(who, 'big-jar') > 0 then 8 else 4 end; if p.water >= q then perform play.stop('full'); end if; update play.players set water = q where id = who; return '{}';
  when 'water' then
    if f.state <> 'growing' or f.watered >= f.need then perform play.stop('wet'); end if;
    if now() < f.planted_at + (f.ripe_at - f.planted_at) * (f.watered::float8 / (f.need + 1)) then perform play.stop('wet'); end if;
    if now() >= f.ripe_at then perform play.stop('ripe'); end if; if p.water < 1 then perform play.stop('dry'); end if;
    update play.players set water = water - 1 where id = who; update play.plots set watered = watered + 1 where player = who and n = k; return '{}';
  when 'harvest' then
    if f.state <> 'growing' then perform play.stop('soil'); end if; if now() < f.ripe_at then perform play.stop('early'); end if; select * into c from play.crops where id = f.crop;
    q := greatest(1, floor(c.yield * case when f.need = 0 then 1 else 0.4 + 0.6 * f.watered / f.need end)::int); if play.has(who, 'sickle') > 0 then q := q + 1; end if;
    perform play.give(who, c.id, q); update play.plots set state = 'rough', crop = null, planted_at = null, ripe_at = null, need = 0, watered = 0 where player = who and n = k;
    update play.missions set progress = progress + q where player = who and day = play.day() and kind = 'harvest' and done_at is null; perform play.pay(who, 0, 8, 'harvest', c.id); return jsonb_build_object('item', c.id, 'qty', q, 'xp', 8);
  when 'buy' then
    select * into i from play.items where id = b->>'item' and kind <> 'crop'; q := (b->>'qty')::int; if i.id is null or q is null or q not between 1 and 20 then perform play.stop('bad'); end if;
    if i.once and (q > 1 or play.has(who, i.id) > 0) then perform play.stop('already'); end if; if not i.once and play.has(who, i.id) + q > 99 then perform play.stop('full'); end if;
    perform play.pay(who, -i.price * q, 0, 'buy', i.id); perform play.give(who, i.id, q); return jsonb_build_object('item', i.id, 'qty', q, 'coins', -i.price * q);
  when 'sell' then
    select * into c from play.crops where id = b->>'item'; q := (b->>'qty')::int; if c.id is null or q is null or q not between 1 and 50 then perform play.stop('bad'); end if;
    perform 1 from play.market where crop = c.id for update; perform play.give(who, c.id, -q); total := play.offer(c.id, q);
    update play.market set supply = play.supply(c.id) + q, at = now() where crop = c.id; insert into play.output (village, player, kind, amount) values (p.village, who, 'crops', total);
    perform play.pay(who, total, q, 'sell', c.id || ' x' || q); return jsonb_build_object('item', c.id, 'qty', q, 'coins', total, 'xp', q);
  when 'use' then
    select * into i from play.items where id = b->>'item' and kind in ('food','feed'); if not found then perform play.stop('bad'); end if; perform play.give(who, i.id, -1); return jsonb_build_object('used', i.id);
  when 'begin', 'finish' then
    select * into m from play.missions where player = who and day = play.day() and n = (b->>'n')::int; if not found then perform play.stop('newDay'); end if; if m.done_at is not null then perform play.stop('already'); end if;
    if action = 'begin' then if m.kind not in ('carry','find') then perform play.stop('bad'); end if; update play.missions set started_at = now() where player = who and day = m.day and n = m.n; return '{}'; end if;
    if m.kind = 'deliver' then perform play.give(who, m.data->>'item', -(m.data->>'qty')::int);
    elsif m.kind = 'harvest' then if m.progress < (m.data->>'qty')::int then perform play.stop('notYet'); end if;
    elsif m.started_at is null or now() < m.started_at + interval '15 seconds' then perform play.stop('notYet');
    elsif m.kind = 'find' then spot := (b->>'spot')::int; if spot is distinct from (m.data->>'spot')::int then perform play.stop('notHere'); end if; end if;
    update play.missions set done_at = now() where player = who and day = m.day and n = m.n;
    if m.kind in ('deliver','carry') then insert into play.output (village, player, kind, amount) values (p.village, who, 'service', m.coins); end if;
    perform play.pay(who, m.coins, m.xp, 'mission', m.kind); return jsonb_build_object('coins', m.coins, 'xp', m.xp);
  when 'match' then
    if (b->>'level')::int is null or (b->>'level')::int not between 0 and 2 then perform play.stop('bad'); end if; delete from play.matches where player = who and ended_at is null;
    insert into play.matches (player, game, level) values (who, 'gebeta', (b->>'level')::int) returning * into g; return jsonb_build_object('match', g.id);
  when 'result' then
    select * into g from play.matches where id = (b->>'match')::uuid and player = who and ended_at is null; if not found then perform play.stop('already'); end if;
    r := play.gebeta(b->>'moves'); if r is null then perform play.stop('moves'); end if; if now() < g.started_at + make_interval(secs => length(b->>'moves') * 0.5) then perform play.stop('notYet'); end if;
    won := r = 'win' and (select count(*) from play.matches where player = who and paid and ended_at >= play.day()::timestamp at time zone 'utc') < 3;
    update play.matches set ended_at = now(), moves = b->>'moves', outcome = r, paid = won where id = g.id;
    if won then perform play.pay(who, (array[8, 15, 25])[g.level + 1], (array[10, 20, 30])[g.level + 1], 'gebeta', g.id::text); return jsonb_build_object('coins', (array[8, 15, 25])[g.level + 1], 'xp', (array[10, 20, 30])[g.level + 1]); end if; return jsonb_build_object('limit', r = 'win');
  when 'keep' then
    if jsonb_typeof(b->'save') is distinct from 'object' or length(b::text) > 120000 then perform play.stop('bad'); end if; update play.players set save = b->'save', saved_at = now() where id = who; return '{}';
  else perform play.stop('bad'); end case;
  return '{}';
end $$;

create function play.clean(v text) returns text language sql immutable set search_path = '' as $$ select left(btrim(regexp_replace(coalesce(v, ''), '[[:cntrl:]<>]', '', 'g')), 20) $$;

-- The only door. `key` is a new number for every request that changes something, so a repeat gives the first answer again.
create function public.hp(action text, token text default null, key uuid default null, body jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare who uuid; p play.players; a jsonb; t text; h jsonb; origin_ bytea;
begin
  body := coalesce(body, '{}');
  if jsonb_typeof(body) <> 'object' or length(body::text) > 130000 then return '{"error":"bad"}'; end if;
  if action = 'join' then
    begin h := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then h := null; end;
    origin_ := sha256(convert_to(coalesce(h->>'cf-connecting-ip', h->>'x-forwarded-for', 'direct'), 'utf8')); perform pg_advisory_xact_lock(7001);
    delete from play.joins where at < now() - interval '1 day';
    if (select count(*) from play.joins where origin = origin_ and at > now() - interval '1 hour') >= 6 or (select count(*) from play.joins where at > now() - interval '1 hour') >= 300 then return '{"error":"slow"}'; end if;
    if play.clean(body->>'name') = '' then return '{"error":"name"}'; end if;
    insert into play.joins (origin) values (origin_);
    -- The secret is shown once. Only its fingerprint is stored.
    t := substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 12) || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12) || substr(replace(gen_random_uuid()::text, '-', ''), 21, 12);
    insert into play.players (secret, name) values (sha256(convert_to(t, 'utf8')), play.clean(body->>'name')) returning id into who;
    perform play.pay(who, 100, 0, 'welcome'); perform play.give(who, 'barley-seed', 2); perform play.daily(who);
    return jsonb_build_object('ok', '{}'::jsonb, 'token', t, 'state', play.state(who), 'catalog', play.catalog());
  end if;
  select * into p from play.players where secret = sha256(convert_to(coalesce(token, ''), 'utf8')) for update; if not found then return '{"error":"who"}'; end if; who := p.id;
  if p.minute > now() - interval '1 minute' then if p.calls >= 120 then return '{"error":"slow"}'; end if; update play.players set calls = calls + 1, seen_at = now() where id = who; else update play.players set calls = 1, minute = now(), seen_at = now() where id = who; delete from play.requests where player = who and at < now() - interval '1 day'; end if;
  perform play.daily(who);
  if action = 'state' then return jsonb_build_object('ok', '{}'::jsonb, 'state', play.state(who), 'catalog', play.catalog());
  elsif action = 'load' then return jsonb_build_object('ok', '{}'::jsonb, 'save', p.save, 'state', play.state(who), 'catalog', play.catalog());
  elsif action = 'history' then return jsonb_build_object('ok', '{}'::jsonb, 'rows', coalesce((select jsonb_agg(jsonb_build_object('coins', coins, 'xp', xp, 'kind', kind, 'ref', ref, 'balance', balance, 'at', floor(extract(epoch from at) * 1000)) order by id desc) from (select * from play.ledger where player = who and coins <> 0 order by id desc limit 30) l), '[]'));
  elsif action = 'rank' then
    return (with sums as (select player, sum(amount) as total from play.output where player is not null group by player), ranked as (select x.id, x.name, play.level(x.xp) as level, coalesce(s.total, 0) as total, rank() over (order by coalesce(s.total, 0) desc, x.xp desc, x.created_at) as place from play.players x left join sums s on s.player = x.id)
      select jsonb_build_object('ok', '{}'::jsonb, 'players', (select jsonb_agg(jsonb_build_object('place', place, 'name', name, 'level', level, 'total', total, 'me', id = who) order by place) from (select * from ranked order by place limit 100) z), 'me', (select place from ranked where id = who), 'count', (select count(*) from ranked),
        'villages', (select jsonb_agg(v order by (v->>'total')::bigint desc) from (select jsonb_build_object('id', w.id, 'name', w.name, 'people', (select count(*) from play.players y where y.village = w.id), 'total', coalesce(sum(o.amount), 0), 'week', coalesce(sum(o.amount) filter (where o.at > now() - interval '7 days'), 0), 'crops', coalesce(sum(o.amount) filter (where o.kind = 'crops'), 0), 'service', coalesce(sum(o.amount) filter (where o.kind = 'service'), 0), 'seed', coalesce(sum(o.amount) filter (where o.kind = 'seed'), 0)) v from play.villages w left join play.output o on o.village = w.id group by w.id) q)));
  elsif action = 'rename' then if play.clean(body->>'name') = '' then return '{"error":"name"}'; end if; update play.players set name = play.clean(body->>'name') where id = who; return jsonb_build_object('ok', '{}'::jsonb, 'state', play.state(who));
  elsif action = 'erase' then delete from play.players where id = who; return '{"ok":{}}'; end if;
  if key is null then return '{"error":"bad"}'; end if;
  select answer into a from play.requests r where r.player = who and r.key = hp.key;
  if a is null then
    begin a := play.act(who, action, body); exception when sqlstate 'HP001' then return jsonb_build_object('error', sqlerrm, 'state', play.state(who)); when invalid_text_representation or numeric_value_out_of_range then return '{"error":"bad"}'; end;
    insert into play.requests (player, key, answer) values (who, hp.key, a);
  end if;
  return jsonb_build_object('ok', a, 'state', play.state(who));
end $$;

revoke all on all functions in schema play from public;
revoke all on function public.hp(text, text, uuid, jsonb) from public;
do $$ begin if exists (select 1 from pg_roles where rolname = 'anon') then grant execute on function public.hp(text, text, uuid, jsonb) to anon, authenticated; end if; end $$;
