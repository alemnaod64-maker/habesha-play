-- Habesha Play, Stage 11 part 3a. Casino card duel and arcade in Asmara. Only adds things. Coins in the game only; there is no real money.
-- Card duel: the player picks one card of 52. The server shuffles, deals one card to the player, then one to the house, and so on, until the picked card comes out.
-- If it lands on the player's side the player wins 90 % of the bet; if not the bet is lost. At most 400 coins can be lost in one day.
create table play.duels (id bigint generated always as identity primary key, player uuid not null references play.players(id) on delete cascade, card smallint not null check (card between 0 and 51), bet integer not null, k smallint not null, won boolean not null, at timestamptz not null default now());
create index on play.duels (player, at desc);
-- Arcade: 4 coins to play. The game is played on the phone; the server checks the score is possible and pays a little. At most 80 coins a day.
create table play.arcade_runs (id bigint generated always as identity primary key, player uuid not null references play.players(id) on delete cascade, game text not null check (game in ('balloons','bricks')), started_at timestamptz not null default now(), done_at timestamptz, score integer, pay integer);
create index on play.arcade_runs (player, started_at desc);
alter table play.duels enable row level security; alter table play.arcade_runs enable row level security;

create function play.casino_loss(who uuid) returns integer language sql stable set search_path = '' as $$
  select coalesce(-sum(case when won then bet * 9 / 10 else -bet end), 0)::int from play.duels where player = who and (at at time zone 'Africa/Asmara')::date = (now() at time zone 'Africa/Asmara')::date $$;
create function play.arcade_paid(who uuid) returns integer language sql stable set search_path = '' as $$
  select coalesce(sum(pay), 0)::int from play.arcade_runs where player = who and (started_at at time zone 'Africa/Asmara')::date = (now() at time zone 'Africa/Asmara')::date $$;

alter function play.act(uuid, text, jsonb) rename to act_cars;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; c integer; bet integer; deck integer[]; k integer; won boolean; net integer; r play.arcade_runs; sc integer; mx integer; reward integer; secs double precision;
begin
  if action in ('duel','arcadeStart','arcadeEnd') then
    select * into p from play.players where id = who; if p.town <> 'asmara' then perform play.stop('elsewhere'); end if;
    if action = 'duel' then
      c := (b->>'card')::int; bet := (b->>'bet')::int; if c is null or c < 0 or c > 51 then perform play.stop('bad'); end if; if bet is null or bet < 5 or bet > 200 then perform play.stop('bet'); end if;
      if play.casino_loss(who) >= 400 then perform play.stop('limit'); end if;
      if p.coins < bet then perform play.stop('coins'); end if;
      select array_agg(x order by random()) into deck from generate_series(0, 51) x; k := array_position(deck, c); won := k % 2 = 1;
      net := case when won then bet * 9 / 10 else -bet end; perform play.pay(who, net, 0, 'casino', case when won then 'win' else 'loss' end);
      insert into play.duels (player, card, bet, k, won) values (who, c, bet, k, won);
      return jsonb_build_object('deal', to_jsonb(deck[1:k]), 'won', won, 'coins', net);
    elsif action = 'arcadeStart' then
      if b->>'game' not in ('balloons','bricks') then perform play.stop('bad'); end if; if play.arcade_paid(who) >= 80 then perform play.stop('cap'); end if;
      perform play.pay(who, -4, 0, 'arcade', b->>'game'); insert into play.arcade_runs (player, game) values (who, b->>'game') returning * into r; return jsonb_build_object('run', r.id);
    else
      select * into r from play.arcade_runs where id = (b->>'run')::bigint and player = who; if not found then perform play.stop('bad'); end if; if r.done_at is not null then perform play.stop('already'); end if;
      mx := case r.game when 'balloons' then 30 else 24 end; sc := (b->>'score')::int; if sc is null or sc < 0 or sc > mx then perform play.stop('bad'); end if;
      secs := extract(epoch from now() - r.started_at); if secs < sc * 0.6 then perform play.stop('tooSoon'); end if; if secs > 900 then perform play.stop('late'); end if;
      reward := least(sc / 3, 80 - play.arcade_paid(who)); if reward < 0 then reward := 0; end if;
      update play.arcade_runs set done_at = now(), score = sc, pay = reward where id = r.id; if reward > 0 then perform play.pay(who, reward, 0, 'arcade', 'win'); end if; return jsonb_build_object('coins', reward, 'score', sc);
    end if;
  end if;
  return play.act_cars(who, action, b);
end $$;

alter function play.state(uuid) rename to state_cars;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select play.state_cars(who) || jsonb_build_object('casino', jsonb_build_object('min', 5, 'max', 200, 'limit', 400, 'lost', greatest(0, play.casino_loss(who)), 'fee', 4, 'cap', 80, 'paid', play.arcade_paid(who))) $$;
revoke all on all functions in schema play from public;
