-- Habesha Play, Stage 8. Moving from the village to the city. Only adds things: nobody loses coins, XP, fields, goods or history by moving.
-- `village` stays the place a player comes from. `home` is where the player lives now.
alter table play.players add column home text not null default 'village' check (home in ('village','asmara')), add column letter_at timestamptz, add column rested date;
alter table play.players drop constraint players_career_check; alter table play.players add constraint players_career_check check (career in ('courier','waiter','assistant','clerk'));
alter table play.jobs drop constraint jobs_career_check; alter table play.jobs add constraint jobs_career_check check (career in ('courier','waiter','assistant','clerk'));
alter table play.items drop constraint items_kind_check; alter table play.items add constraint items_kind_check check (kind in ('crop','seed','tool','food','feed','cloth','paper'));
-- An invented paper of the game, not a real document. It is never for sale.
insert into play.items values ('letter','paper',1,true);
-- Rooms are paid for seven days ahead. When the time is over the door is locked; there are no debts and nothing is lost.
create table play.rooms (id text primary key, price integer not null check (price > 0), xp integer not null);
insert into play.rooms values ('small',40,5), ('large',90,10), ('flat',180,20);
create table play.homes (player uuid primary key references play.players(id) on delete cascade, room text not null references play.rooms(id), until timestamptz not null, since timestamptz not null default now());
create index on play.homes (room);
create table play.moves (id bigint generated always as identity primary key, player uuid not null references play.players(id) on delete cascade, to_ text not null check (to_ in ('village','asmara')), at timestamptz not null default now());
create index on play.moves (player);
alter table play.rooms enable row level security; alter table play.homes enable row level security; alter table play.moves enable row level security;
alter table play.quests add column resident boolean not null default false;
insert into play.quests (id, coins, xp, steps, resident) values
  ('homecoming', 50, 60, '[{},{"min":3,"town":"village","gives":"pasta"},{"min":3}]', true), ('stairs', 35, 45, '[{},{"min":8},{"min":8},{"min":8}]', true);

-- What a room costs now. Days already paid for another room are taken into account.
create function play.unused(who uuid) returns double precision language sql stable set search_path = '' as $$ select coalesce((select greatest(0, extract(epoch from h.until - now()) / 604800.0) * r.price from play.homes h join play.rooms r on r.id = h.room where h.player = who), 0) $$;
create function play.rent(who uuid, want text) returns integer language sql stable set search_path = '' as $$ select case when exists (select 1 from play.homes where player = who and room = want) then r.price else greatest(0, ceil(r.price - play.unused(who)))::int end from play.rooms r where r.id = want $$;
create function play.worked(who uuid) returns integer language sql stable set search_path = '' as $$ select coalesce(sum(done), 0)::int from play.jobs where player = who $$;
create function play.given(who uuid) returns integer language sql stable set search_path = '' as $$ select coalesce(sum(amount), 0)::int from play.output where player = who $$;
create function play.housed(who uuid) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from play.homes where player = who and until > now()) $$;
-- The post of the job centre: which tray each letter belongs in.
create function play.trays() returns jsonb language sql immutable set search_path = '' as $$ select '{"impero":"harnet","cathedral":"harnet","opera":"harnet","bar":"harnet","grocer":"harnet","semhar":"nakfa","kitchen":"nakfa","jobcentre":"nakfa","tagliero":"sematat","tesfay":"bus","letebrhan":"bus","osman":"bus"}'::jsonb $$;

alter function play.act(uuid, text, jsonb) rename to act_work;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; r play.rooms; h play.homes; j play.jobs; s play.shifts; q play.quests; step jsonb; want text; cost integer; left_ double precision; o jsonb; score integer := 0; c integer := 0; tip integer := 0; took double precision; n_ integer;
begin
  select * into p from play.players where id = who;
  if action = 'letter' then
    if p.letter_at is not null then perform play.stop('already'); end if; if p.town <> 'village' then perform play.stop('inVillage'); end if;
    if play.given(who) < 40 then perform play.stop('needVillage'); end if; if play.level(p.xp) < 2 then perform play.stop('needLevel2'); end if;
    update play.players set letter_at = now() where id = who; perform play.give(who, 'letter', 1); return '{"letter":true}';
  elsif action = 'rent' then
    if p.town <> 'asmara' then perform play.stop('inCity'); end if; if p.letter_at is null then perform play.stop('needLetter'); end if;
    select * into r from play.rooms where id = b->>'room'; if not found then perform play.stop('bad'); end if; select * into h from play.homes where player = who; cost := play.rent(who, r.id);
    if h.room = r.id then
      if h.until > now() + interval '21 days' then perform play.stop('paidAhead'); end if; if cost > 0 then perform play.pay(who, -cost, 0, 'rent', r.id); end if; update play.homes set until = greatest(until, now()) + interval '7 days' where player = who;
    else
      left_ := play.unused(who); if cost > 0 then perform play.pay(who, -cost, 0, 'rent', r.id); end if;
      insert into play.homes (player, room, until) values (who, r.id, now() + interval '7 days') on conflict (player) do update set room = r.id, until = now() + interval '7 days' * greatest(1, left_ / r.price), since = now();
    end if; return jsonb_build_object('room', r.id, 'coins', -cost);
  elsif action = 'move' then
    want := b->>'to'; if want is null or want not in ('village','asmara') then perform play.stop('bad'); end if; if want = p.home then perform play.stop('already'); end if;
    if want = 'asmara' then
      if p.town <> 'asmara' then perform play.stop('inCity'); end if; if p.letter_at is null then perform play.stop('needLetter'); end if; if play.worked(who) < 3 then perform play.stop('needWork'); end if; if not play.housed(who) then perform play.stop('needRoom'); end if;
    elsif p.town <> 'village' then perform play.stop('inVillage'); end if;
    tip := case when want = 'asmara' and not exists (select 1 from play.moves where player = who and to_ = 'asmara') then 80 else 0 end;
    -- Office work is for people who live in the city.
    update play.players set home = want, career = case when want = 'village' and career = 'clerk' then null else career end where id = who; insert into play.moves (player, to_) values (who, want);
    if tip > 0 then perform play.pay(who, 0, tip, 'move', want); end if; return jsonb_build_object('home', want, 'xp', tip);
  elsif action = 'sleep' then
    if p.town <> 'asmara' then perform play.stop('inCity'); end if; if not play.housed(who) then perform play.stop('needRoom'); end if; if p.rested = play.day() then return '{"xp":0}'; end if;
    select x.xp into tip from play.homes y join play.rooms x on x.id = y.room where y.player = who; update play.players set rested = play.day() where id = who; perform play.pay(who, 0, tip, 'rest', ''); return jsonb_build_object('xp', tip);
  elsif action = 'buy' and b->>'item' = 'letter' then perform play.stop('bad');
  elsif action = 'travel' and p.home = 'asmara' and b->>'to' in ('village','asmara') and b->>'to' <> p.town then
    -- People who live in the city have a ticket for residents.
    cost := least(p.coins, 2); update play.players set town = b->>'to' where id = who; if cost > 0 then perform play.pay(who, -cost, 0, 'bus', b->>'to'); end if; return jsonb_build_object('coins', -cost, 'town', b->>'to');
  elsif action = 'apply' and b->>'career' = 'clerk' then
    if p.town <> 'asmara' then perform play.stop('inCity'); end if; if p.career = 'clerk' then return '{}'; end if; if p.home <> 'asmara' then perform play.stop('resident'); end if; if exists (select 1 from play.deliveries where player = who and ended_at is null) then perform play.stop('busy'); end if;
    insert into play.jobs (player, career) values (who, 'clerk') on conflict do nothing; update play.players set career = 'clerk' where id = who; return '{"career":"clerk"}';
  elsif action = 'shift' and p.career = 'clerk' then
    if p.town <> 'asmara' then perform play.stop('inCity'); end if; if p.home <> 'asmara' then perform play.stop('resident'); end if; update play.shifts set ended_at = now(), good = 0 where player = who and ended_at is null;
    if (select count(*) from play.shifts where player = who and career = 'clerk' and play.today(started_at)) >= 3 then perform play.stop('enough'); end if;
    insert into play.shifts (player, career, orders) values (who, 'clerk', (select jsonb_agg(jsonb_build_object('to', k)) from (select k from jsonb_object_keys(play.trays()) k order by random() limit 8) x)) returning * into s; return jsonb_build_object('shift', s.id, 'orders', s.orders);
  elsif action = 'shiftEnd' and p.career = 'clerk' then
    select * into s from play.shifts where id = (b->>'shift')::uuid and player = who and ended_at is null; if not found then perform play.stop('gone'); end if; if p.town <> 'asmara' then perform play.stop('inCity'); end if;
    n_ := jsonb_array_length(s.orders); took := extract(epoch from now() - s.started_at); if s.career <> 'clerk' or took > 900 then update play.shifts set ended_at = now(), good = 0 where id = s.id; return jsonb_build_object('good', 0, 'of', n_); end if;
    if took < 8 then perform play.stop('notYet'); end if; if jsonb_typeof(b->'answers') is distinct from 'array' then perform play.stop('bad'); end if; select * into j from play.jobs where player = who and career = 'clerk';
    for i in 0 .. n_ - 1 loop if b->'answers'->>i = play.trays()->>(s.orders->i->>'to') then score := score + 1; end if; end loop;
    if score = n_ and took <= 90 then tip := 10; end if; c := round(score * 6 * play.wage(j.points, j.rep)) + tip; update play.shifts set ended_at = now(), good = score, coins = c where id = s.id;
    perform play.credit(who, 'clerk', score * 2 > n_, score * 3, case when score = n_ then 4 when score * 2 > n_ then 1 else -6 end, c); if c > 0 then insert into play.city_output (player, kind, amount) values (who, 'clerk', c); end if; perform play.pay(who, c, score * 3, 'shift', 'clerk'); return jsonb_build_object('coins', c, 'tip', tip, 'good', score, 'of', n_);
  elsif action = 'quest' then
    select * into q from play.quests where id = b->>'id'; if found and q.resident and p.home <> 'asmara' then perform play.stop('resident'); end if;
    -- A gift is only taken when the step itself succeeds: an error undoes everything.
    n_ := (b->>'step')::int; step := q.steps->n_; o := play.act_work(who, action, b); if step ? 'gives' then perform play.give(who, step->>'gives', -1); end if; return o;
  end if;
  return play.act_work(who, action, b);
end $$;

alter function play.state(uuid) rename to state_work;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select play.state_work(who) || jsonb_build_object('home', jsonb_build_object(
    'lives', p.home, 'letter', p.letter_at is not null, 'given', play.given(who), 'worked', play.worked(who), 'rested', p.rested is not distinct from play.day(), 'moved', exists (select 1 from play.moves where player = who and to_ = 'asmara'),
    'room', (select room from play.homes where player = who), 'until', (select floor(extract(epoch from until) * 1000) from play.homes where player = who),
    'rooms', (select jsonb_object_agg(id, jsonb_build_object('price', price, 'xp', xp, 'pay', play.rent(who, id))) from play.rooms), 'residents', (select count(*) from play.players where home = 'asmara')))
  from play.players p where p.id = who $$;
revoke all on all functions in schema play from public;
