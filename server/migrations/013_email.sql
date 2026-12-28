-- Email sign-in, recovery on a new phone, and account deletion that also removes the email. Deletes no player data.
-- The email code itself is sent and checked by Supabase Auth; this only links a checked email to a player.
alter table play.players add column auth_user uuid unique, add column email text;

-- The old door, moved out of sight: only the new door below may call it.
create function play.hp_core(action text, token text default null, key uuid default null, body jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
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
  elsif action = 'erase' then if p.auth_user is not null then begin execute 'delete from auth.users where id = $1' using p.auth_user; exception when others then null; end; end if; delete from play.players where id = who; return '{"ok":{}}'; end if;
  if key is null then return '{"error":"bad"}'; end if;
  select answer into a from play.requests r where r.player = who and r.key = hp_core.key;
  if a is null then
    begin a := play.act(who, action, body); exception when sqlstate 'HP001' then return jsonb_build_object('error', sqlerrm, 'state', play.state(who)); when invalid_text_representation or numeric_value_out_of_range then return '{"error":"bad"}'; end;
    insert into play.requests (player, key, answer) values (who, hp_core.key, a);
  end if;
  return jsonb_build_object('ok', a, 'state', play.state(who));
end $$;
revoke all on function play.hp_core(text, text, uuid, jsonb) from public;

-- The only public door. Email actions need a sign-in checked by Supabase (its claims); everything else goes on as before.
create or replace function public.hp(action text, token text default null, key uuid default null, body jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare c jsonb; uid uuid; mail text; p play.players; t text; a jsonb;
begin
  if action in ('emailLogin', 'emailLink', 'emailDrop') then
    begin c := nullif(current_setting('request.jwt.claims', true), '')::jsonb; exception when others then c := null; end;
    if action <> 'emailDrop' and (c is null or c->>'role' is distinct from 'authenticated' or c->>'sub' is null or c->>'email' is null) then return '{"error":"email"}'; end if;
    uid := (c->>'sub')::uuid; mail := lower(c->>'email');
    if action in ('emailLink', 'emailDrop') then
      select * into p from play.players where secret = sha256(convert_to(coalesce(token, ''), 'utf8')) for update; if not found then return '{"error":"who"}'; end if;
      if action = 'emailDrop' then update play.players set auth_user = null, email = null where id = p.id; return jsonb_build_object('ok', '{}'::jsonb, 'state', play.state(p.id)); end if;
      if exists (select 1 from play.players where auth_user = uid and id <> p.id) then return '{"error":"emailUsed"}'; end if;
      update play.players set auth_user = uid, email = mail where id = p.id; return jsonb_build_object('ok', jsonb_build_object('email', mail), 'state', play.state(p.id));
    end if;
    select * into p from play.players where auth_user = uid for update;
    if not found then
      a := play.hp_core('join', null, null, body); if a ? 'error' then return a; end if;
      update play.players set auth_user = uid, email = mail where secret = sha256(convert_to(a->>'token', 'utf8')); return a || jsonb_build_object('state', play.state((select id from play.players where auth_user = uid)));
    end if;
    -- A new code for this phone. The old code stops working, so a lost phone is locked out.
    t := substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 36);
    update play.players set secret = sha256(convert_to(t, 'utf8')) where id = p.id;
    return jsonb_build_object('ok', '{}'::jsonb, 'token', t, 'save', p.save, 'state', play.state(p.id), 'catalog', play.catalog());
  end if;
  return play.hp_core(action, token, key, body);
end $$;

alter function play.state(uuid) rename to state_casino;
create function play.state(who uuid) returns jsonb language sql stable set search_path = '' as $$
  select play.state_casino(who) || jsonb_build_object('email', (select email from play.players where id = who)) $$;
revoke all on all functions in schema play from public;
