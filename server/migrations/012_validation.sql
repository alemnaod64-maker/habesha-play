-- Stage 2. The server works out arcade scores itself and charges fuel for car jobs. Only adds things.
alter table play.arcade_runs add column balloons jsonb;
alter table play.car_runs add column car bigint, add column metres double precision not null default 0;

-- Balloon splash: taps are [step, x, y], 60 steps a second. A tap counts only if a balloon was there.
create function play.replay_balloons(balls jsonb, taps jsonb, secs double precision) returns integer language plpgsql set search_path = '' as $$
declare tap jsonb; ball jsonb; i int; best int; bd float8; d float8; t float8; y float8; step int; last int := -3; hit boolean[] := array_fill(false, array[30]); score int := 0;
begin
  if balls is null or jsonb_typeof(taps) is distinct from 'array' or jsonb_array_length(taps) > 30 then return null; end if;
  for tap in select value from jsonb_array_elements(taps) loop
    step := (tap->>0)::int; t := step / 60.0::float8; if step is null or step - last < 3 or t > secs + 2 then return null; end if; last := step; best := null; bd := 0.95;
    for i in 0 .. 29 loop
      continue when hit[i + 1] or t < 0.45 + i * 1.4; ball := balls->i; y := -1 + (ball->>'speed')::float8 * (t - (0.5 + i * 1.4)); continue when y > 11.1;
      d := sqrt(power((ball->>'x')::float8 + sin(t * 1.6 + (ball->>'phase')::float8) * 0.35 - (tap->>1)::float8, 2) + power(y + 0.5 - (tap->>2)::float8, 2)); if d < bd then bd := d; best := i; end if;
    end loop;
    if best is not null then hit[best + 1] := true; score := score + 1; end if;
  end loop;
  return score;
end $$;

-- Brick breaker: the log is [paddle position x100, number of steps]. The same arithmetic as BrickSim in src/arcade/sim.ts.
create function play.replay_bricks(log jsonb, secs double precision) returns integer language plpgsql set search_path = '' as $$
declare seg jsonb; dt float8 := 1::float8 / 60; bx float8 := 0; by_ float8 := 0.95; vx float8 := 0; vy float8 := 0; paddle float8; speed float8 := 8; wait_ float8 := 0.8; lim float8 := 10.0::float8 / 2 - 2.4::float8 / 2;
  alive boolean[] := array_fill(true, array[24]); lives int := 3; broken int := 0; steps int := 0; n int; m int; h float8; a float8; k int; kx float8; ky float8; r float8 := 0.25;
begin
  if jsonb_typeof(log) is distinct from 'array' or jsonb_array_length(log) > 6000 then return null; end if;
  for seg in select value from jsonb_array_elements(log) loop
    m := (seg->>1)::int; if m is null or m < 1 then return null; end if; steps := steps + m; if steps > 18000 or steps * dt > secs + 2 then return null; end if;
    paddle := greatest(-lim, least(lim, (seg->>0)::int / 100.0::float8)); if paddle is null then return null; end if;
    for q in 1 .. m loop
      exit when lives <= 0 or broken >= 24;
      if wait_ > 0 then bx := paddle; by_ := 0.95; wait_ := wait_ - dt; if wait_ <= 0 then vx := speed * 0.35::float8; vy := speed * 0.94::float8; end if; continue; end if;
      n := ceil((sqrt(vx * vx + vy * vy) * dt) / 0.2::float8); if n > 0 then h := dt / n; end if;
      for s in 1 .. n loop
        bx := bx + vx * h; by_ := by_ + vy * h;
        if bx < -5::float8 + r then bx := -5::float8 + r; vx := abs(vx); end if; if bx > 5::float8 - r then bx := 5::float8 - r; vx := -abs(vx); end if; if by_ > 12::float8 - r then by_ := 12::float8 - r; vy := -abs(vy); end if;
        if vy < 0 and by_ < 0.75::float8 + r and by_ > 0.4::float8 and abs(bx - paddle) < 1.2::float8 + r then
          a := (bx - paddle) / 1.2::float8; speed := least(12::float8, speed + 0.15::float8);
          vx := floor(sin(a) * speed * 1000000 + 0.5) / 1000000; vy := floor(cos(a) * speed * 1000000 + 0.5) / 1000000; bx := floor(bx * 1000000 + 0.5) / 1000000; by_ := 0.75::float8 + r;
        end if;
        if by_ > 7.4::float8 then
          for i in 0 .. 23 loop
            continue when not alive[i + 1]; kx := -3.75::float8 + (i % 6) * 1.5::float8; ky := 8::float8 + (i / 6) * 0.7::float8;
            if abs(bx - kx) < 0.75::float8 + r and abs(by_ - ky) < 0.3::float8 + r then alive[i + 1] := false; broken := broken + 1; if abs(bx - kx) / 0.75::float8 > abs(by_ - ky) / 0.3::float8 then vx := -vx; else vy := -vy; end if; exit; end if;
          end loop;
        end if;
        if by_ < -0.5::float8 then lives := lives - 1; wait_ := 0.8; vx := 0; vy := 0; end if;
      end loop;
    end loop;
  end loop;
  return broken;
end $$;

alter function play.act(uuid, text, jsonb) rename to act_casino;
create function play.act(who uuid, action text, b jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare out_ jsonb; balls jsonb; r play.arcade_runs; run play.car_runs; g play.garage; v play.vehicles; o record; sc int; secs float8; m float8; top float8; today date := (now() at time zone 'Africa/Asmara')::date;
begin
  if action = 'arcadeStart' then
    out_ := play.act_casino(who, action, b);
    if b->>'game' = 'balloons' then
      select jsonb_agg(jsonb_build_object('x', round(((random() - 0.5) * 8)::numeric, 3), 'speed', round((1.7 + random() * 0.9)::numeric, 3), 'phase', round((random() * 6.28)::numeric, 3))) into balls from generate_series(1, 30);
      update play.arcade_runs set balloons = balls where id = (out_->>'run')::bigint; out_ := out_ || jsonb_build_object('balloons', balls);
    end if;
    return out_;
  elsif action = 'arcadeEnd' then
    select * into r from play.arcade_runs where id = (b->>'run')::bigint and player = who; if not found then perform play.stop('bad'); end if; if r.done_at is not null then perform play.stop('already'); end if;
    secs := extract(epoch from now() - r.started_at); if secs > 900 then perform play.stop('late'); end if;
    sc := case r.game when 'balloons' then play.replay_balloons(r.balloons, b->'log', secs) else play.replay_bricks(b->'log', secs) end; if sc is null then perform play.stop('bad'); end if;
    return play.act_casino(who, action, jsonb_build_object('run', r.id, 'score', sc));
  elsif action = 'drive' then
    select * into g from play.garage where id = (b->>'car')::bigint and player = who; m := (b->>'metres')::float; secs := (b->>'secs')::float;
    top := case g.vehicle when 'family' then 19 else 14 end; if m > (secs + 1) * top * 1.1 then perform play.stop('bad'); end if;
    out_ := play.act_casino(who, action, b); update play.car_runs set metres = metres + m where player = who and day = today and car = g.id and done_at is null; return out_;
  elsif action = 'carStart' then
    select * into g from play.garage where id = (b->>'car')::bigint and player = who; if not found then perform play.stop('needCar'); end if; select * into v from play.vehicles where id = g.vehicle;
    select * into o from play.car_offers(today) x where x.n = (b->>'n')::int; if found and g.fuel * v.metres < o.metres then perform play.stop('noFuel'); end if;
    out_ := play.act_casino(who, action, b); update play.car_runs set car = g.id, metres = 0 where player = who and day = today and n = o.n; return out_;
  elsif action = 'carFinish' then
    out_ := play.act_casino(who, action, b);
    select * into o from play.car_offers(today) x where x.n = (b->>'n')::int; select * into run from play.car_runs where player = who and day = today and n = o.n;
    if run.car is null then perform play.stop('notStarted'); end if;
    select * into g from play.garage where id = run.car and player = who; if not found then perform play.stop('needCar'); end if; select * into v from play.vehicles where id = g.vehicle;
    -- The straight distance of the job is the least fuel it can have used.
    if run.metres < o.metres - 15 then update play.garage set fuel = greatest(0, fuel - (o.metres - 15 - run.metres) / v.metres) where id = g.id returning * into g; end if;
    return out_ || jsonb_build_object('fuel', g.fuel);
  end if;
  return play.act_casino(who, action, b);
end $$;
revoke all on all functions in schema play from public;
