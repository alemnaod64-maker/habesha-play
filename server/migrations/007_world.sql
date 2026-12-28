-- Habesha Play, Stage 10. More towns, the bus network and trade between towns. Only adds things.
-- Coordinates are real where the place is real. Invented villages have none: they hang on a town (`hub`) by a short bus ride.
create table play.towns (id text primary key, lat double precision, lon double precision, hub text references play.towns(id), check ((lat is null) = (hub is not null)));
insert into play.towns values ('asmara',15.33,38.93,null), ('keren',15.7778,38.4581,null), ('massawa',15.61,39.45,null), ('mendefera',14.8872,38.8153,null), ('dekemhare',15.067,39.033,null), ('adi-keyh',14.833,39.367,null), ('tesseney',15.11,36.6575,null), ('barentu',15.1167,37.6,null), ('assab',13.0078,42.7411,null), ('akordat',15.55,37.883,null),
  ('village',null,null,'asmara'), ('geza-awlie',null,null,'mendefera'), ('hilat-dom',null,null,'akordat');
alter table play.players drop constraint players_town_check; alter table play.players add constraint players_town_check foreign key (town) references play.towns(id);
create index on play.players (town);
alter table play.items drop constraint items_kind_check; alter table play.items add constraint items_kind_check check (kind in ('crop','seed','tool','food','feed','cloth','paper','ware'));
-- One product for each town but Asmara, which only buys. It can only be bought in its own town, and sold anywhere else but the home village.
insert into play.items values ('silver','ware',26,false), ('fish','ware',9,false), ('honey','ware',14,false), ('grapes','ware',7,false), ('beles','ware',4,false), ('cotton','ware',11,false), ('sesame','ware',8,false), ('salt','ware',5,false), ('banana','ware',6,false), ('basket','ware',12,false), ('mat','ware',10,false);
create table play.wares (item text primary key references play.items(id), home text not null unique references play.towns(id));
insert into play.wares values ('silver','keren'), ('fish','massawa'), ('honey','mendefera'), ('grapes','dekemhare'), ('beles','adi-keyh'), ('cotton','tesseney'), ('sesame','barentu'), ('salt','assab'), ('banana','akordat'), ('basket','geza-awlie'), ('mat','hilat-dom');
create table play.ware_supply (town text not null references play.towns(id), item text not null references play.wares(item), supply double precision not null, at timestamptz not null default now(), primary key (town, item));
create index on play.ware_supply (item);
-- What trade brought to each town: the margin only, so carrying goods in circles adds nothing.
create table play.town_trade (id bigint generated always as identity primary key, town text not null references play.towns(id), player uuid references play.players(id) on delete set null, amount integer not null, at timestamptz not null default now());
create index on play.town_trade (town); create index on play.town_trade (player);
-- Signs that tell about real places. Each is worth something once.
create table play.sights (id text primary key, town text not null references play.towns(id));
insert into play.sights values ('t-tigu','keren'), ('t-dearit','keren'), ('t-kstation','keren'), ('t-kmarket','keren'), ('t-hanafi','massawa'), ('t-palace','massawa'), ('t-banco','massawa'), ('t-coral','massawa'), ('t-mhill','mendefera'), ('t-deco','dekemhare'), ('t-qohaito','adi-keyh'), ('t-gash','tesseney'), ('t-barentu','barentu'), ('t-assab','assab'), ('t-amosque','akordat'), ('t-arail','akordat'), ('t-hidmo','geza-awlie'), ('t-dom','hilat-dom');
create table play.album (player uuid not null references play.players(id) on delete cascade, sight text not null references play.sights(id), at timestamptz not null default now(), primary key (player, sight));
create index on play.album (sight);
do $$ declare t text; begin foreach t in array array['towns','wares','ware_supply','town_trade','sights','album'] loop execute format('alter table play.%I enable row level security', t); end loop; end $$;

-- Straight distance in kilometres between two places, by way of their towns.
create function play.km(a text, b text) returns double precision language sql stable set search_path = '' as $$
  select 6371 * 2 * asin(sqrt(least(1, power(sin(radians(y.lat - x.lat) / 2), 2) + cos(radians(x.lat)) * cos(radians(y.lat)) * power(sin(radians(y.lon - x.lon) / 2), 2)))) from play.towns p join play.towns x on x.id = coalesce(p.hub, p.id), play.towns q join play.towns y on y.id = coalesce(q.hub, q.id) where p.id = a and q.id = b $$;
create function play.fare(a text, b text) returns integer language sql stable set search_path = '' as $$
  select case when a = b then 0 when p.hub = b or q.hub = a then 5 else 4 + round(play.km(a, b) / 11)::int + case when p.hub is null then 0 else 5 end + case when q.hub is null then 0 else 5 end end from play.towns p, play.towns q where p.id = a and q.id = b $$;
create function play.ware_left(t text, thing text) returns double precision language sql stable set search_path = '' as $$ select coalesce((select supply * power(0.5, extract(epoch from now() - at) / 10800.0) from play.ware_supply where town = t and item = thing), 0) $$;
-- The farther from home, the more it is worth. Each unit sold makes the next one cheaper; that fades by half in three hours.
create function play.ware_unit(t text, thing text, supply double precision) returns double precision language sql stable set search_path = '' as $$ select i.price * (1.15 + 0.75 * least(1, play.km(w.home, t) / 350)) * exp(-supply / 60) from play.wares w join play.items i on i.id = w.item where w.item = thing $$;
create function play.ware_offer(t text, thing text, qty integer) returns integer language sql stable set search_path = '' as $$ select floor(sum(play.ware_unit(t, thing, play.ware_left(t, thing) + k)))::int from generate_series(0, qty - 1) k $$;
-- Everybody can carry twenty pieces, and experienced traders more.
create function play.cargo(who uuid) returns integer language sql stable set search_path = '' as $$ select coalesce(sum(v.qty), 0)::int from play.inventory v join play.wares w on w.item = v.item where v.player = who $$;
create function play.cargo_max(who uuid) returns integer language sql stable set search_path = '' as $$ select 10 + 10 * play.trade_rank(who) $$;

alter function play.act(uuid, text, jsonb) rename to act_business;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; w play.wares; q integer; cost integer; n_ integer; c integer; k text;
begin
  select * into p from play.players where id = who;
  if action = 'travel' then
    k := b->>'to'; if k is null or not exists (select 1 from play.towns where id = k) then perform play.stop('bad'); end if;
    if k = p.town or (k in ('village','asmara') and p.town in ('village','asmara')) then return play.act_business(who, action, b); end if;
    cost := least(p.coins, play.fare(p.town, k)); update play.players set town = k where id = who; if cost > 0 then perform play.pay(who, -cost, 0, 'bus', k); end if; return jsonb_build_object('coins', -cost, 'town', k);
  elsif action = 'buy' and exists (select 1 from play.wares where item = b->>'item') then perform play.stop('bad');
  elsif action = 'buyWare' then
    select * into w from play.wares where item = b->>'item'; q := (b->>'qty')::int; if w.item is null or q is null or q not between 1 and 60 then perform play.stop('bad'); end if; if w.home <> p.town then perform play.stop('notHome'); end if;
    if play.cargo(who) + q > play.cargo_max(who) then perform play.stop('cargo'); end if; select price * q into cost from play.items where id = w.item; perform play.pay(who, -cost, 0, 'ware', w.item || ' x' || q); perform play.give(who, w.item, q); return jsonb_build_object('item', w.item, 'qty', q, 'coins', -cost);
  elsif action = 'sellWare' then
    select * into w from play.wares where item = b->>'item'; q := (b->>'qty')::int; if w.item is null or q is null or q not between 1 and 60 then perform play.stop('bad'); end if; if w.home = p.town or p.town = 'village' then perform play.stop('sellElsewhere'); end if;
    perform pg_advisory_xact_lock(7002); perform play.give(who, w.item, -q); c := play.ware_offer(p.town, w.item, q); select price * q into cost from play.items where id = w.item;
    insert into play.ware_supply values (p.town, w.item, q) on conflict (town, item) do update set supply = play.ware_left(p.town, w.item) + q, at = now(); if c > cost then insert into play.town_trade (town, player, amount) values (p.town, who, c - cost); end if;
    -- Trading teaches business: the same rank that opens larger shops.
    n_ := greatest(0, least(20, (c - cost) / 8)); insert into play.traders (player, points) values (who, n_) on conflict (player) do update set points = play.traders.points + n_; perform play.pay(who, c, q / 2, 'waresale', w.item || ' x' || q); return jsonb_build_object('item', w.item, 'qty', q, 'coins', c, 'xp', q / 2, 'gain', c - cost);
  elsif action = 'sight' then
    k := b->>'id'; if k is null or not exists (select 1 from play.sights where id = k) then perform play.stop('bad'); end if; if not exists (select 1 from play.sights where id = k and town = p.town) then perform play.stop('notHere'); end if;
    insert into play.album (player, sight) values (who, k) on conflict do nothing; if not found then return '{}'; end if; perform play.pay(who, 6, 12, 'sight', k);
    -- The full album.
    if (select count(*) from play.album where player = who) = (select count(*) from play.sights) then perform play.pay(who, 120, 150, 'album', ''); return '{"coins":126,"xp":162,"full":true}'; end if; return '{"coins":6,"xp":12}';
  elsif p.town not in ('village','asmara') and action not in ('use','keep','match','result','stop','quit') then perform play.stop('elsewhere'); end if;
  return play.act_business(who, action, b);
end $$;

alter function play.state(uuid) rename to state_business;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select play.state_business(who) || jsonb_build_object('travel', jsonb_build_object(
    'fares', (select jsonb_object_agg(t.id, case when p.home = 'asmara' and p.town in ('village','asmara') and t.id in ('village','asmara') then 2 else play.fare(p.town, t.id) end) from play.towns t where t.id <> p.town),
    'cargo', play.cargo(who), 'cargoMax', play.cargo_max(who),
    'wares', (select jsonb_object_agg(w.item, jsonb_build_object('home', w.home, 'cost', i.price, 'here', case when w.home = p.town or p.town = 'village' then null else round(play.ware_unit(p.town, w.item, play.ware_left(p.town, w.item))::numeric, 1) end)) from play.wares w join play.items i on i.id = w.item),
    'album', coalesce((select jsonb_agg(sight order by at) from play.album where player = who), '[]'),
    'trade', coalesce((select jsonb_object_agg(town, total) from (select town, sum(amount) as total from play.town_trade group by town) x), '{}')))
  from play.players p where p.id = who $$;
revoke all on all functions in schema play from public;
