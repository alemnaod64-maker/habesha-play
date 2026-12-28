-- Fix: painting a taken car failed when the player already owned that model. Deletes no data.
-- A painted car keeps a mark, and only bought cars are held to "one of each".
alter table play.garage add column painted boolean not null default false;
create function play.mark_painted() returns trigger language plpgsql set search_path = '' as $$
begin if old.stolen and not new.stolen then new.painted := true; end if; return new; end $$;
create trigger garage_painted before update on play.garage for each row execute function play.mark_painted();
-- Cars painted before this change.
update play.garage g set painted = true where not g.stolen and exists (select 1 from play.ledger l where l.player = g.player and l.kind = 'repaint' and l.ref = g.vehicle)
  and not exists (select 1 from play.ledger l where l.player = g.player and l.kind = 'car' and l.ref = g.vehicle);
drop index play.garage_player_vehicle_idx;
create unique index garage_one_bought on play.garage (player, vehicle) where not stolen and not painted;
revoke all on all functions in schema play from public;
