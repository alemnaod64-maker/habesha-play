-- Habesha Play, Stage 6. The bus and the Asmara market. Only adds things; players, coins and history stay as they are.
alter table play.players add column town text not null default 'village' check (town in ('village','asmara'));
insert into play.items values ('macchiato','food',5,false), ('shiro','food',9,false), ('pasta','food',12,false);
-- Traders in Asmara have their own stock, so selling there does not change the village price.
create table play.city_market (crop text primary key references play.crops(id), supply double precision not null default 0, at timestamptz not null default now());
insert into play.city_market (crop) select id from play.crops;
alter table play.city_market enable row level security;

create function play.city_supply(c text) returns double precision language sql stable set search_path = '' as $$ select supply * power(0.5, extract(epoch from now() - at) / 10800.0) from play.city_market where crop = c $$;
-- The city pays a quarter more.
create function play.city_offer(c text, qty integer) returns integer language sql stable set search_path = '' as $$ select floor(sum(1.25 * play.unit(c, play.city_supply(c) + k)))::int from generate_series(0, qty - 1) k $$;

alter function play.act(uuid, text, jsonb) rename to act_village;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; c text; q integer; total integer; fare integer;
begin
  select * into p from play.players where id = who;
  if action = 'travel' then
    if b->>'to' is null or b->>'to' not in ('village','asmara') then perform play.stop('bad'); end if; if b->>'to' = p.town then return '{}'; end if;
    -- Nobody is left behind: with fewer than five coins you pay what you have.
    fare := least(p.coins, 5); update play.players set town = b->>'to' where id = who; if fare > 0 then perform play.pay(who, -fare, 0, 'bus', b->>'to'); end if; return jsonb_build_object('coins', -fare, 'town', b->>'to');
  elsif action = 'sell' and p.town = 'asmara' then
    c := b->>'item'; q := (b->>'qty')::int; if not exists (select 1 from play.crops where id = c) or q is null or q not between 1 and 50 then perform play.stop('bad'); end if;
    perform 1 from play.city_market where crop = c for update; perform play.give(who, c, -q); total := play.city_offer(c, q);
    update play.city_market set supply = play.city_supply(c) + q, at = now() where crop = c; insert into play.output (village, player, kind, amount) values (p.village, who, 'crops', total);
    perform play.pay(who, total, q, 'sell', c || ' x' || q); return jsonb_build_object('item', c, 'qty', q, 'coins', total, 'xp', q);
  elsif p.town = 'asmara' and action in ('plot','plough','plant','water','harvest','fill') then perform play.stop('elsewhere'); end if;
  return play.act_village(who, action, b);
end $$;

alter function play.state(uuid) rename to state_village;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select play.state_village(who) || jsonb_build_object('town', p.town, 'cityPrices', (select jsonb_object_agg(id, round((1.25 * play.unit(id, play.city_supply(id)))::numeric, 1)) from play.crops)) from play.players p where p.id = who $$;
revoke all on all functions in schema play from public;
