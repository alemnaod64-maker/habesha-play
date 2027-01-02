-- Stage 12c: taking cars is quicker to repeat, and somebody the police are after can change cars. Only adds a wrapper.
-- One minute between cars. Changing cars while wanted keeps the chase going with one more star, and a job under way moves to the new car.
alter function play.act(uuid, text, jsonb) rename to act_food;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare w play.wanted; old_ bigint; out_ jsonb; n integer;
begin
  if action in ('steal', 'hijack') then
    perform 1 from play.players where id = who for update;
    if exists (select 1 from play.thefts where player = who and at > now() - interval '1 minute') or exists (select 1 from play.hijacks where player = who and at > now() - interval '1 minute') then perform play.stop('again'); end if;
    -- The older, longer waits of the inner functions only look at recent rows; these are past the new minute. The book of cars taken stays.
    update play.thefts set at = at - interval '20 minutes' where player = who and at > now() - interval '20 minutes';
    update play.hijacks set at = at - interval '5 minutes' where player = who and at > now() - interval '5 minutes';
    select * into w from play.wanted where player = who; select id into old_ from play.garage where player = who and stolen;
    delete from play.wanted where player = who; delete from play.garage where player = who and stolen;
    out_ := play.act_food(who, action, b);
    if w.player is not null then update play.wanted set stars = least(5, greatest(stars, w.stars + 1)) where player = who returning stars into n; out_ := out_ || jsonb_build_object('stars', n); end if;
    if old_ is not null then update play.car_runs set car = (out_->>'car')::bigint where player = who and car = old_ and done_at is null; end if;
    return out_;
  end if;
  return play.act_food(who, action, b);
end $$;
revoke all on all functions in schema play from public;
