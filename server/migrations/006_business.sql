-- Habesha Play, Stage 9. A business of one's own, and property. Only adds things.
create table play.trades (id text primary key, start integer not null check (start > 0), rate double precision not null, rank smallint not null, career text not null, size integer not null);
-- start: what opening costs. rate: customers an hour for an employee. rank: needed in business, or in the career named here. size: room on the first shelves.
insert into play.trades values ('grocery',300,14,1,'assistant',40), ('cafe',450,18,2,'waiter',40), ('clothes',700,5,3,'assistant',14);
create table play.goods (trade text not null references play.trades(id), item text not null, cost integer not null check (cost > 0), price integer not null, most smallint not null, own boolean not null default false, primary key (trade, item));
-- `own` goods come only from the player's fields. `most` is how many one customer takes.
insert into play.goods values ('grocery','soap',3,5,3), ('grocery','sugar',4,7,3), ('grocery','oil',9,14,2), ('grocery','pasta',5,8,3), ('grocery','candles',2,4,3), ('grocery','tea',6,10,2),
  ('cafe','macchiato',2,5,2), ('cafe','cuptea',1,3,3), ('cafe','himbasha',4,7,2), ('cafe','cake',5,9,2), ('clothes','shirt',20,33,1), ('clothes','dress',42,68,1), ('clothes','scarf',12,20,2), ('clothes','shoes',30,49,1);
insert into play.goods values ('grocery','barley',4,7,3,true), ('grocery','sorghum',5,8,3,true), ('grocery','teff',8,13,3,true);
create table play.businesses (
  player uuid primary key references play.players(id) on delete cascade, trade text not null references play.trades(id), opened_at timestamptz not null default now(), until timestamptz not null, cash integer not null default 0 check (cash >= 0), rep integer not null default 50 check (rep between 0 and 100),
  shelves smallint not null default 1 check (shelves between 1 and 3), decor smallint not null default 1 check (decor between 1 and 3), pricing text not null default 'fair' check (pricing in ('low','fair','high')),
  hired timestamptz, settled_at timestamptz not null default now(), crate jsonb, crate_at timestamptz, porter boolean not null default false);
create index on play.businesses (trade);
create table play.stock (player uuid not null references play.businesses(player) on delete cascade, item text not null, qty integer not null check (qty > 0), primary key (player, item));
-- What a player has learned about business stays, also when a shop is closed.
create table play.traders (player uuid primary key references play.players(id) on delete cascade, points integer not null default 0, sales integer not null default 0, profit integer not null default 0);
create table play.books (player uuid not null references play.players(id) on delete cascade, day date not null, sales integer not null default 0, goods integer not null default 0, costs integer not null default 0, customers integer not null default 0, primary key (player, day));
create table play.services (id uuid primary key default gen_random_uuid(), player uuid not null references play.players(id) on delete cascade, orders jsonb not null, started_at timestamptz not null default now(), ended_at timestamptz, good smallint);
create index on play.services (player, started_at desc);
create table play.properties (player uuid not null references play.players(id) on delete cascade, what text not null check (what in ('shop','home')), paid integer not null, at timestamptz not null default now(), primary key (player, what));
do $$ declare t text; begin foreach t in array array['trades','goods','businesses','stock','traders','books','services','properties'] loop execute format('alter table play.%I enable row level security', t); end loop; end $$;

create function play.owns(who uuid, thing text) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from play.properties where player = who and what = thing) $$;
create function play.trade_rank(who uuid) returns integer language sql stable set search_path = '' as $$ select play.rank_of(coalesce((select points from play.traders where player = who), 0)) $$;
create function play.space(b play.businesses) returns integer language sql stable set search_path = '' as $$ select t.size * (array[1, 2, 3.5])[b.shelves] from play.trades t where t.id = b.trade $$;
create function play.filled(b play.businesses) returns integer language sql stable set search_path = '' as $$ select (coalesce((select sum(qty) from play.stock where player = b.player), 0) + coalesce((select sum(value::int) from jsonb_each_text(b.crate)), 0))::int $$;
-- What a customer pays: 15 percent less or 25 percent more than usual, as the owner decides.
create function play.tag(usual integer, pricing text) returns integer language sql immutable set search_path = '' as $$ select greatest(1, round(usual * case pricing when 'low' then 0.85 when 'high' then 1.25 else 1 end))::int $$;
create function play.book(who uuid, sales_ integer, goods_ integer, costs_ integer, customers_ integer) returns void language plpgsql set search_path = '' as $$
begin
  insert into play.books values (who, play.day(), sales_, goods_, costs_, customers_) on conflict (player, day) do update set sales = play.books.sales + sales_, goods = play.books.goods + goods_, costs = play.books.costs + costs_, customers = play.books.customers + customers_;
  insert into play.traders (player, sales, profit) values (who, sales_, sales_ - goods_ - costs_) on conflict (player) do update set sales = play.traders.sales + sales_, profit = play.traders.profit + sales_ - goods_ - costs_;
end $$;
create function play.fill_shelf(who uuid, what jsonb) returns void language sql set search_path = '' as $$ insert into play.stock select who, key, value::int from jsonb_each_text(what) where value::int > 0 on conflict (player, item) do update set qty = play.stock.qty + excluded.qty $$;
-- Takes goods from the shelf and puts the money into the till. Returns the price, or null when the shelf is short.
create function play.ring(who uuid, thing text, q integer) returns integer language plpgsql set search_path = '' as $$
declare b play.businesses; g play.goods; total integer; have integer;
begin
  select * into b from play.businesses where player = who; select * into g from play.goods where trade = b.trade and item = thing; if not found then return null; end if; select qty into have from play.stock where player = who and item = thing; if have is null or q < 1 or have < q then return null; end if;
  if have = q then delete from play.stock where player = who and item = thing; else update play.stock set qty = qty - q where player = who and item = thing; end if;
  total := play.tag(g.price, b.pricing) * q; update play.businesses set cash = cash + total where player = who; perform play.book(who, total, g.cost * q, 0, 1); return total - g.cost * q;
end $$;
-- What happened in the shop since the last request: the porter came, and the employee sold what was on the shelves.
create function play.settle(who uuid) returns void language plpgsql set search_path = '' as $$
declare b play.businesses; t play.trades; upto timestamptz; pace double precision; n integer; sold integer := 0; thing text; have integer; most_ integer; gain integer := 0; empty_ boolean := false;
begin
  select * into b from play.businesses where player = who; if not found then return; end if;
  if b.crate is not null and b.porter and now() >= b.crate_at + interval '60 seconds' then perform play.fill_shelf(who, b.crate); update play.businesses set crate = null, crate_at = null, porter = false where player = who; end if;
  upto := least(now(), b.hired, case when play.owns(who, 'shop') then now() else b.until end);
  if b.hired is null or upto <= b.settled_at then if b.settled_at < now() then update play.businesses set settled_at = now() where player = who; end if; return; end if;
  select * into t from play.trades where id = b.trade; pace := t.rate * (0.6 + b.rep / 125.0) * case b.pricing when 'low' then 1.3 when 'high' then 0.55 else 1 end * (array[1, 1.25, 1.5])[b.decor];
  n := least(400, floor(extract(epoch from upto - b.settled_at) / 3600 * pace)); if n < 1 then if upto < now() then update play.businesses set settled_at = now() where player = who; end if; return; end if;
  for i in 1 .. n loop
    select s.item, s.qty, g.most into thing, have, most_ from play.stock s join play.goods g on g.trade = b.trade and g.item = s.item where s.player = who order by random() limit 1; if not found then empty_ := true; exit; end if;
    gain := gain + play.ring(who, thing, least(have, 1 + floor(random() * random() * most_)::int)); sold := sold + 1;
  end loop;
  update play.businesses set settled_at = case when empty_ or upto < now() then now() else b.settled_at + make_interval(secs => n / pace * 3600) end, rep = greatest(0, rep - case when empty_ and sold > 0 then 1 else 0 end) where player = who;
  update play.traders set points = points + (sold + 1) / 2 where player = who; if gain > 0 then insert into play.city_output (player, kind, amount) values (who, 'business', gain); end if;
end $$;
-- Every request passes here first, so the shop is always up to date.
alter function play.daily(uuid) rename to daily_jobs;
create function play.daily(who uuid) returns void language sql set search_path = '' as $$ select play.daily_jobs(who); select play.settle(who) $$;

create function play.home_price(who uuid) returns integer language sql stable set search_path = '' as $$ select greatest(0, 900 - floor(least(900, play.unused(who))))::int $$;
create function play.worth(who uuid) returns integer language sql stable set search_path = '' as $$ select coalesce(floor((sum(g.cost * x.q)) * 0.5), 0)::int from play.businesses b cross join lateral (select item, qty as q from play.stock where player = who union all select key, value::int from jsonb_each_text(b.crate)) x join play.goods g on g.trade = b.trade and g.item = x.item where b.player = who $$;

alter function play.act(uuid, text, jsonb) rename to act_home;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; s play.businesses; t play.trades; g play.goods; v play.services; k text; q integer; cost integer := 0; n_ integer := 0; days integer; o jsonb := '[]'; one jsonb; gain integer := 0; good_ integer := 0; r integer; hold jsonb := '{}'; have integer; back integer;
begin
  if action not in ('open','close','stock','unpack','shelve','serve','serveEnd','takings','pricing','upgrade','hire','lease','purchase','disown') then
    if action = 'rent' and play.owns(who, 'home') then perform play.stop('already'); end if; return play.act_home(who, action, b); end if;
  select * into p from play.players where id = who; if p.town <> 'asmara' then perform play.stop('inCity'); end if; select * into s from play.businesses where player = who;
  if s.player is null and action not in ('open','purchase','disown') then perform play.stop('noShop'); end if;
  -- A shop whose rent is over rests. It can still be paid for, emptied or closed.
  if s.player is not null and s.until < now() and not play.owns(who, 'shop') and action not in ('lease','takings','close','purchase','disown') then perform play.stop('shopRent'); end if;
  case action
  when 'open' then
    if s.player is not null then perform play.stop('already'); end if; select * into t from play.trades where id = b->>'trade'; if not found then perform play.stop('bad'); end if; if p.home <> 'asmara' then perform play.stop('resident'); end if; if play.worked(who) < 8 then perform play.stop('needWork8'); end if;
    if play.trade_rank(who) < t.rank and coalesce((select play.rank_of(points) from play.jobs where player = who and career = t.career), 0) < t.rank then perform play.stop('needTrade'); end if;
    perform play.pay(who, -t.start, 20, 'startup', t.id); insert into play.businesses (player, trade, until) values (who, t.id, now() + interval '7 days'); insert into play.traders (player) values (who) on conflict do nothing; return jsonb_build_object('coins', -t.start, 'open', t.id);
  when 'close' then
    select floor(start * 0.4) into back from play.trades where id = s.trade; back := back + s.cash + play.worth(who); delete from play.businesses where player = who; if back > 0 then perform play.pay(who, back, 0, 'closing', s.trade); end if; return jsonb_build_object('coins', back);
  when 'stock' then
    if s.crate is not null then perform play.stop('crate'); end if; if jsonb_typeof(b->'items') is distinct from 'object' then perform play.stop('bad'); end if;
    for k, q in select key, value::int from jsonb_each_text(b->'items') loop select * into g from play.goods where trade = s.trade and item = k and not own; if not found or q not between 1 and 200 then perform play.stop('bad'); end if; cost := cost + g.cost * q; n_ := n_ + q; end loop;
    if n_ = 0 then perform play.stop('bad'); end if; if play.filled(s) + n_ > play.space(s) then perform play.stop('noSpace'); end if;
    perform play.pay(who, -cost, 0, 'stock', s.trade); if coalesce((b->>'porter')::boolean, false) then perform play.pay(who, -6, 0, 'porter', ''); perform play.book(who, 0, 0, 6, 0); cost := cost + 6; end if;
    update play.businesses set crate = b->'items', crate_at = now(), porter = coalesce((b->>'porter')::boolean, false) where player = who; return jsonb_build_object('coins', -cost, 'units', n_);
  when 'unpack' then
    if s.crate is null or s.porter then perform play.stop('gone'); end if; if now() < s.crate_at + interval '12 seconds' then perform play.stop('notYet'); end if; perform play.fill_shelf(who, s.crate); update play.businesses set crate = null, crate_at = null where player = who; return '{}';
  when 'shelve' then
    -- The player's own harvest. It leaves the village here, so it counts for the village like a sale, at the plain price.
    q := (b->>'qty')::int; k := b->>'item'; if q is null or q not between 1 and 200 then perform play.stop('bad'); end if;
    if s.trade = 'cafe' and k = 'coffee' then if play.filled(s) + q * 6 > play.space(s) then perform play.stop('noSpace'); end if; perform play.give(who, 'coffee', -q); perform play.fill_shelf(who, jsonb_build_object('macchiato', q * 6)); cost := 12 * q;
    else select * into g from play.goods where trade = s.trade and item = k and own; if not found then perform play.stop('bad'); end if; if play.filled(s) + q > play.space(s) then perform play.stop('noSpace'); end if; perform play.give(who, k, -q); perform play.fill_shelf(who, jsonb_build_object(k, q)); cost := g.cost * q; end if;
    insert into play.output (village, player, kind, amount) values (p.village, who, 'crops', cost); return jsonb_build_object('item', k, 'qty', q);
  when 'serve' then
    if (select count(*) from play.services where player = who and play.today(started_at)) >= 6 then perform play.stop('enough'); end if; update play.services set ended_at = now(), good = 0 where player = who and ended_at is null;
    for i in 1 .. (case s.pricing when 'low' then 6 when 'high' then 4 else 5 end) + s.decor - 1 loop
      select x.item, x.qty - coalesce((hold->>x.item)::int, 0), y.most into k, have, q from play.stock x join play.goods y on y.trade = s.trade and y.item = x.item where x.player = who and x.qty > coalesce((hold->>x.item)::int, 0) order by random() limit 1; exit when not found;
      q := least(have, 1 + floor(random() * q)::int); hold := hold || jsonb_build_object(k, coalesce((hold->>k)::int, 0) + q); o := o || jsonb_build_array(jsonb_build_object('item', k, 'qty', q));
    end loop; if jsonb_array_length(o) = 0 then perform play.stop('noStock'); end if;
    insert into play.services (player, orders) values (who, o) returning * into v; return jsonb_build_object('service', v.id, 'orders', o);
  when 'serveEnd' then
    select * into v from play.services where id = (b->>'service')::uuid and player = who and ended_at is null; if not found then perform play.stop('gone'); end if; n_ := jsonb_array_length(v.orders);
    if v.started_at < now() - interval '15 minutes' then update play.services set ended_at = now(), good = 0 where id = v.id; return jsonb_build_object('good', 0, 'of', n_); end if;
    if now() < v.started_at + make_interval(secs => n_ * 2) then perform play.stop('notYet'); end if; if jsonb_typeof(b->'answers') is distinct from 'array' then perform play.stop('bad'); end if; have := s.cash;
    for i in 0 .. n_ - 1 loop one := v.orders->i; if b->'answers'->i = one then r := play.ring(who, one->>'item', (one->>'qty')::int); if r is not null then good_ := good_ + 1; gain := gain + r; end if; end if; end loop;
    update play.services set ended_at = now(), good = good_ where id = v.id; update play.businesses set rep = greatest(0, least(100, rep + good_ - 2 * (n_ - good_))) where player = who returning cash - have into cost; update play.traders set points = points + good_ * 2 where player = who;
    if gain > 0 then insert into play.city_output (player, kind, amount) values (who, 'business', gain); end if; perform play.pay(who, 0, good_ * 2, 'serve', s.trade); return jsonb_build_object('good', good_, 'of', n_, 'till', cost, 'xp', good_ * 2);
  when 'takings' then if s.cash = 0 then perform play.stop('emptyTill'); end if; update play.businesses set cash = 0 where player = who; perform play.pay(who, s.cash, 0, 'takings', s.trade); return jsonb_build_object('coins', s.cash);
  when 'pricing' then if b->>'to' is null or b->>'to' not in ('low','fair','high') then perform play.stop('bad'); end if; update play.businesses set pricing = b->>'to' where player = who; return '{}';
  when 'upgrade' then
    k := b->>'what'; if k is null or k not in ('shelves','decor') then perform play.stop('bad'); end if; n_ := case k when 'shelves' then s.shelves else s.decor end + 1; if n_ > 3 then perform play.stop('already'); end if; if play.trade_rank(who) < n_ then perform play.stop('needRank'); end if;
    cost := case k when 'shelves' then (array[0, 250, 600])[n_] else (array[0, 200, 500])[n_] end; perform play.pay(who, -cost, 0, 'upgrade', k); if k = 'shelves' then update play.businesses set shelves = n_ where player = who; else update play.businesses set decor = n_ where player = who; end if; return jsonb_build_object('coins', -cost);
  when 'hire' then
    days := (b->>'days')::int; if days is null or days not in (1, 7) then perform play.stop('bad'); end if; if greatest(now(), s.hired) + make_interval(days => days) > now() + interval '15 days' then perform play.stop('paidAhead'); end if;
    perform play.pay(who, -25 * days, 0, 'wage', ''); perform play.book(who, 0, 0, 25 * days, 0); update play.businesses set hired = greatest(now(), hired) + make_interval(days => days) where player = who; return jsonb_build_object('coins', -25 * days);
  when 'lease' then
    if play.owns(who, 'shop') then perform play.stop('already'); end if; if s.until > now() + interval '21 days' then perform play.stop('paidAhead'); end if; perform play.pay(who, -70, 0, 'shoprent', ''); perform play.book(who, 0, 0, 70, 0); update play.businesses set until = greatest(now(), until) + interval '7 days' where player = who; return '{"coins":-70}';
  when 'purchase' then
    k := b->>'what'; if k is null or k not in ('shop','home') then perform play.stop('bad'); end if; if play.owns(who, k) then perform play.stop('already'); end if; if p.home <> 'asmara' then perform play.stop('resident'); end if;
    if k = 'shop' then if s.player is null then perform play.stop('noShop'); end if; if play.trade_rank(who) < 2 then perform play.stop('needRank'); end if; cost := 1200; else cost := play.home_price(who); end if;
    if cost > 0 then perform play.pay(who, -cost, 0, 'property', k); end if; insert into play.properties (player, what, paid) values (who, k, cost); if k = 'home' then insert into play.homes (player, room, until) values (who, 'flat', '2999-01-01') on conflict (player) do update set room = 'flat', until = '2999-01-01'; end if; return jsonb_build_object('coins', -cost);
  when 'disown' then
    -- The city buys property back for seven tenths of the price. A week to move out is free.
    k := b->>'what'; delete from play.properties where player = who and what = k returning paid into cost; if not found then perform play.stop('gone'); end if; back := floor(cost * 0.7);
    if k = 'home' then update play.homes set until = now() + interval '7 days' where player = who; else update play.businesses set until = now() + interval '7 days' where player = who; end if; if back > 0 then perform play.pay(who, back, 0, 'property', k); end if; return jsonb_build_object('coins', back);
  end case; return '{}';
end $$;

alter function play.state(uuid) rename to state_home;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select play.state_home(who) || jsonb_build_object('business', jsonb_build_object(
    'rank', play.trade_rank(who), 'points', coalesce((select points from play.traders where player = who), 0), 'profit', coalesce((select profit from play.traders where player = who), 0), 'owns', coalesce((select jsonb_agg(what order by what) from play.properties where player = who), '[]'), 'homePrice', play.home_price(who),
    'trades', (select jsonb_object_agg(t.id, jsonb_build_object('start', t.start, 'rank', t.rank, 'career', t.career, 'can', play.trade_rank(who) >= t.rank or coalesce((select play.rank_of(points) from play.jobs where player = who and career = t.career), 0) >= t.rank)) from play.trades t),
    'goods', coalesce((select jsonb_object_agg(g.item, jsonb_build_object('cost', g.cost, 'price', play.tag(g.price, coalesce(b.pricing, 'fair')), 'most', g.most, 'own', g.own)) from play.goods g where g.trade = b.trade), '{}'),
    'shop', case when b.player is null then null else jsonb_build_object('trade', b.trade, 'until', floor(extract(epoch from b.until) * 1000), 'cash', b.cash, 'rep', b.rep, 'shelves', b.shelves, 'decor', b.decor, 'pricing', b.pricing, 'hired', floor(extract(epoch from b.hired) * 1000), 'space', play.space(b), 'filled', play.filled(b), 'worth', play.worth(who),
      'stock', coalesce((select jsonb_object_agg(item, qty) from play.stock where player = who), '{}'), 'crate', b.crate, 'porter', b.porter, 'crateAt', floor(extract(epoch from b.crate_at) * 1000), 'left', greatest(0, 6 - (select count(*) from play.services where player = who and play.today(started_at)))) end,
    'books', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'sales', sales, 'goods', goods, 'costs', costs, 'customers', customers) order by day desc) from (select * from play.books where player = who order by day desc limit 7) x), '[]'),
    'top', coalesce((select jsonb_agg(jsonb_build_object('name', n.name, 'trade', x.trade, 'profit', y.profit, 'me', n.id = who) order by y.profit desc) from (select * from play.traders where profit > 0 order by profit desc limit 10) y join play.players n on n.id = y.player left join play.businesses x on x.player = y.player), '[]')))
  from play.players p left join play.businesses b on b.player = p.id where p.id = who $$;
revoke all on all functions in schema play from public;
