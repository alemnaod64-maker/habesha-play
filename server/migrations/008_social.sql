-- Habesha Play, Stage 11. Friends, events, daily trade orders and bicycle rental. Only adds things.
-- Friends: a short code each player can give to someone they know. Nobody can list or search other players.
alter table play.players add column friend_code text unique not null default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
create table play.friends (me uuid not null references play.players(id) on delete cascade, pal uuid not null references play.players(id) on delete cascade, since timestamptz not null default now(), primary key (me, pal), check (me <> pal));
create index on play.friends (pal);
create table play.friend_asks (from_ uuid not null references play.players(id) on delete cascade, to_ uuid not null references play.players(id) on delete cascade, at timestamptz not null default now(), primary key (from_, to_), check (from_ <> to_));
create index on play.friend_asks (to_);
-- Events on real dates. The game only gives a small gift once a year and says what the day is; it invents no customs.
create table play.events (id text primary key, month smallint not null check (month between 1 and 12), day smallint not null check (day between 1 and 31), days smallint not null default 1 check (days between 1 and 7), coins integer not null, xp integer not null);
insert into play.events values ('independence', 5, 24, 1, 15, 20), ('martyrs', 6, 20, 1, 15, 20), ('enkutatash', 9, 11, 2, 15, 20), ('meskel', 9, 27, 2, 15, 20);
create table play.event_claims (player uuid not null references play.players(id) on delete cascade, event text not null references play.events(id), year smallint not null, at timestamptz not null default now(), primary key (player, event, year));
-- Trade orders: four a day for everybody, the same ones. Bring the goods to the town and be paid a little over their worth.
create table play.order_done (player uuid not null references play.players(id) on delete cascade, day date not null, n smallint not null check (n between 1 and 4), pay integer not null, at timestamptz not null default now(), primary key (player, day, n));
-- A bicycle for a while. It is rented, so there is nothing to look after.
create table play.rentals (player uuid primary key references play.players(id) on delete cascade, until timestamptz not null);
do $$ declare t text; begin foreach t in array array['friends','friend_asks','events','event_claims','order_done','rentals'] loop execute format('alter table play.%I enable row level security', t); end loop; end $$;

create function play.event_start(e play.events, y integer) returns date language sql immutable set search_path = '' as $$ select make_date(y, e.month, e.day) $$;
-- The four orders of a day: which goods, how many, where, how much. The same for everybody and for every run.
create function play.orders_of(d date) returns table (n integer, item text, qty integer, town text, pay integer) language sql stable set search_path = '' as $$
  with k as (select g as n from generate_series(1, 4) g), w as (select item, home, row_number() over (order by item) - 1 as r from play.wares),
  pick as (select k.n, w.item, w.home, 3 + abs(hashtext(d::text || 'q' || k.n)) % 4 as qty,
    (select t.id from (select id, row_number() over (order by id) - 1 as r, count(*) over () as c from play.towns where id not in ('village')) t where t.id <> w.home and t.r = abs(hashtext(d::text || 't' || k.n)) % (t.c) limit 1) as town
    from k join w on w.r = abs(hashtext(d::text || 'i' || k.n)) % 11)
  select p.n, p.item, p.qty, coalesce(p.town, 'asmara'), floor(i.price * p.qty * (1.2 + 0.3 * least(1, play.km(p.home, coalesce(p.town, 'asmara')) / 350)))::int from pick p join play.items i on i.id = p.item order by p.n $$;

alter function play.act(uuid, text, jsonb) rename to act_world;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; o record; e play.events; f uuid; k text; today date := (now() at time zone 'Africa/Asmara')::date; u timestamptz;
begin
  select * into p from play.players where id = who;
  if action = 'friendAsk' then
    k := upper(trim(coalesce(b->>'code', ''))); select id into f from play.players where friend_code = k; if f is null then perform play.stop('noCode'); end if; if f = who then perform play.stop('self'); end if;
    if exists (select 1 from play.friends where me = who and pal = f) then perform play.stop('already'); end if;
    if (select count(*) from play.friends where me = who) >= 50 or (select count(*) from play.friend_asks where from_ = who) >= 20 then perform play.stop('tooMany'); end if;
    if exists (select 1 from play.friend_asks where from_ = f and to_ = who) then delete from play.friend_asks where from_ = f and to_ = who; insert into play.friends (me, pal) values (who, f), (f, who); return '{"friends":true}'; end if;
    insert into play.friend_asks (from_, to_) values (who, f) on conflict do nothing; return '{"asked":true}';
  elsif action = 'friendYes' then
    select id into f from play.players where friend_code = upper(trim(coalesce(b->>'code', ''))); if f is null or not exists (select 1 from play.friend_asks where from_ = f and to_ = who) then perform play.stop('noCode'); end if;
    delete from play.friend_asks where from_ = f and to_ = who; insert into play.friends (me, pal) values (who, f), (f, who) on conflict do nothing; return '{"friends":true}';
  elsif action = 'friendNo' then
    select id into f from play.players where friend_code = upper(trim(coalesce(b->>'code', ''))); if f is null then perform play.stop('noCode'); end if;
    delete from play.friend_asks where (from_ = f and to_ = who) or (from_ = who and to_ = f); delete from play.friends where (me = who and pal = f) or (me = f and pal = who); return '{}';
  elsif action = 'event' then
    select * into e from play.events where id = b->>'id'; if not found then perform play.stop('bad'); end if;
    if not (today between play.event_start(e, extract(year from today)::int) and play.event_start(e, extract(year from today)::int) + e.days - 1) then perform play.stop('notToday'); end if;
    insert into play.event_claims (player, event, year) values (who, e.id, extract(year from today)::int) on conflict do nothing; if not found then perform play.stop('already'); end if;
    perform play.pay(who, e.coins, e.xp, 'event', e.id); return jsonb_build_object('coins', e.coins, 'xp', e.xp);
  elsif action = 'order' then
    select * into o from play.orders_of(today) x where x.n = (b->>'n')::int; if not found then perform play.stop('bad'); end if; if p.town <> o.town then perform play.stop('notHere'); end if;
    insert into play.order_done (player, day, n, pay) values (who, today, o.n, o.pay) on conflict do nothing; if not found then perform play.stop('already'); end if;
    perform play.give(who, o.item, -o.qty); perform play.pay(who, o.pay, o.qty * 2, 'order', o.item || ' x' || o.qty);
    insert into play.traders (player, points) values (who, o.qty) on conflict (player) do update set points = play.traders.points + o.qty;
    return jsonb_build_object('coins', o.pay, 'xp', o.qty * 2);
  elsif action = 'rentBike' then
    if (b->>'what') is distinct from 'bicycle' then perform play.stop('bad'); end if; if exists (select 1 from play.rentals where player = who and until > now()) then perform play.stop('rented'); end if;
    perform play.pay(who, -8, 0, 'bike', 'bicycle'); u := now() + interval '20 minutes'; insert into play.rentals values (who, u) on conflict (player) do update set until = u; return jsonb_build_object('coins', -8, 'until', extract(epoch from u) * 1000);
  end if;
  return play.act_world(who, action, b);
end $$;

alter function play.state(uuid) rename to state_world;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select play.state_world(who) || jsonb_build_object(
    'social', jsonb_build_object('code', p.friend_code,
      'friends', coalesce((select jsonb_agg(jsonb_build_object('code', q.friend_code, 'name', q.name, 'level', play.level(q.xp), 'xp', q.xp, 'wins', (select count(*) from play.matches m where m.player = q.id and m.outcome = 'win')) order by q.xp desc, q.name) from play.friends f join play.players q on q.id = f.pal where f.me = who), '[]'),
      'asked', coalesce((select jsonb_agg(q.friend_code) from play.friend_asks f join play.players q on q.id = f.to_ where f.from_ = who), '[]'),
      'incoming', coalesce((select jsonb_agg(jsonb_build_object('code', q.friend_code, 'name', q.name)) from play.friend_asks f join play.players q on q.id = f.from_ where f.to_ = who), '[]')),
    'events', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'coins', e.coins, 'xp', e.xp, 'days', e.days,
        'start', case when d.today <= play.event_start(e, y.y) + e.days - 1 then play.event_start(e, y.y) else play.event_start(e, y.y + 1) end,
        'open', d.today between play.event_start(e, y.y) and play.event_start(e, y.y) + e.days - 1,
        'claimed', exists (select 1 from play.event_claims c where c.player = who and c.event = e.id and c.year = y.y)) order by e.month, e.day)
      from play.events e, (select (now() at time zone 'Africa/Asmara')::date as today) d, (select extract(year from (now() at time zone 'Africa/Asmara')::date)::int as y) y), '[]'),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('n', o.n, 'item', o.item, 'qty', o.qty, 'town', o.town, 'pay', o.pay, 'done', exists (select 1 from play.order_done x where x.player = who and x.day = (now() at time zone 'Africa/Asmara')::date and x.n = o.n)) order by o.n) from play.orders_of((now() at time zone 'Africa/Asmara')::date) o), '[]'),
    'bike', (select extract(epoch from until) * 1000 from play.rentals where player = who and until > now()))
  from play.players p where p.id = who $$;
revoke all on all functions in schema play from public;
