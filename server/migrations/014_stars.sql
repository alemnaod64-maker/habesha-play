-- Wanted stars (1 to 5) and taking a car out of the traffic. Only adds things.
alter table play.wanted add column stars smallint not null default 2 check (stars between 1 and 5);
create table play.hijacks (player uuid not null references play.players(id) on delete cascade, at timestamptz not null default now());
create index on play.hijacks (player, at desc);
alter table play.hijacks enable row level security;

alter function play.act(uuid, text, jsonb) rename to act_valid;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare p play.players; w play.wanted; g play.garage; out_ jsonb; fine integer; v text;
begin
  if action = 'hijack' then
    -- Stopping a car in the street and driving off: three stars at once.
    select * into p from play.players where id = who; if p.town <> 'asmara' then perform play.stop('elsewhere'); end if;
    v := coalesce(b->>'vehicle', 'city'); if v not in ('city', 'family') then perform play.stop('bad'); end if;
    if exists (select 1 from play.wanted where player = who) then perform play.stop('wanted'); end if; if exists (select 1 from play.garage where player = who and stolen) then perform play.stop('hasHot'); end if;
    if exists (select 1 from play.hijacks where player = who and at > now() - interval '5 minutes') then perform play.stop('again'); end if;
    insert into play.hijacks (player) values (who); insert into play.garage (player, vehicle, fuel, stolen) values (who, v, 12, true) returning * into g; insert into play.wanted (player, stars) values (who, 3);
    return jsonb_build_object('car', g.id, 'stars', 3);
  elsif action = 'steal' then
    out_ := play.act_valid(who, action, b); update play.wanted set stars = 2 where player = who; return out_ || '{"stars":2}';
  elsif action = 'chase' then
    -- Driving a hot car where police see it again: one more star, up to five.
    out_ := play.act_valid(who, action, b); update play.wanted set stars = least(5, stars + 1) where player = who and since < now() - interval '20 seconds'; return out_;
  elsif action = 'arrest' then
    select * into w from play.wanted where player = who; if not found then perform play.stop('notWanted'); end if; if now() - w.since < interval '6 seconds' then perform play.stop('tooSoon'); end if;
    select * into p from play.players where id = who; fine := least(p.coins, 20 + w.stars * 20);
    delete from play.garage where player = who and stolen; delete from play.wanted where player = who; insert into play.crimes (player, what, fine) values (who, 'theft', fine); perform play.pay(who, -fine, 0, 'fine', 'theft');
    return jsonb_build_object('fine', fine, 'stars', w.stars);
  elsif action = 'escape' then
    -- More stars, longer to lose the police: 15 seconds a star.
    select * into w from play.wanted where player = who; if not found then perform play.stop('notWanted'); end if; if now() - w.since < make_interval(secs => w.stars * 15) then perform play.stop('tooSoon'); end if;
    delete from play.wanted where player = who; return '{}';
  end if;
  return play.act_valid(who, action, b);
end $$;

alter function play.state(uuid) rename to state_email;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select s || jsonb_build_object('cars', (s->'cars') || jsonb_build_object('stars', (select stars from play.wanted where player = who), 'fine', least(coalesce((s->>'coins')::int, 0), 20 + 20 * coalesce((select stars from play.wanted where player = who), 2))))
  from (select play.state_email(who) as s) x $$;
revoke all on all functions in schema play from public;
