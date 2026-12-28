-- Habesha Play, Stage 5. Tables live in the private schema `play`. Nobody can read or write them directly:
-- the only door is the function public.hp (see 002_rules.sql).
create schema play;
revoke all on schema play from public;

create table play.villages (id text primary key, name text[] not null, fictional boolean not null default true);
insert into play.villages values ('adi-felema', array['Adi Felema','ዓዲ ፈለማ','ዓዲ ፈለማ'], true);

create table play.players (
  id uuid primary key default gen_random_uuid(), secret bytea not null unique, name text not null check (char_length(name) between 1 and 20),
  village text not null references play.villages(id) default 'adi-felema', coins integer not null default 0 check (coins >= 0), xp integer not null default 0 check (xp >= 0),
  water smallint not null default 0 check (water between 0 and 8), save jsonb, saved_at timestamptz, created_at timestamptz not null default now(), seen_at timestamptz not null default now(),
  minute timestamptz not null default now(), calls integer not null default 0);
create index on play.players (village);

-- Everything that can be owned, with the prices the server uses.
create table play.items (id text primary key, kind text not null check (kind in ('crop','seed','tool','food','feed','cloth')), price integer not null check (price > 0), once boolean not null default false);
insert into play.items values
  ('teff','crop',8,false),('barley','crop',4,false),('sorghum','crop',5,false),('coffee','crop',17,false),
  ('teff-seed','seed',6,false),('barley-seed','seed',4,false),('sorghum-seed','seed',4,false),('coffee-seed','seed',12,false),
  ('sickle','tool',60,true),('big-jar','tool',45,true),('himbasha','food',4,false),('ful','food',6,false),('fodder','feed',5,false),('shawl-gold','cloth',120,true),('shawl-night','cloth',180,true);
create table play.crops (id text primary key references play.items(id), minutes integer not null, yield integer not null, waterings integer not null);
insert into play.crops values ('barley',6,8,1),('sorghum',8,8,1),('teff',10,6,2),('coffee',25,5,3);
create table play.inventory (player uuid not null references play.players(id) on delete cascade, item text not null references play.items(id), qty integer not null check (qty >= 0), primary key (player, item));
create index on play.inventory (item);

create table play.plots (
  player uuid not null references play.players(id) on delete cascade, n smallint not null check (n between 1 and 6), state text not null default 'rough' check (state in ('rough','ready','growing')),
  crop text references play.crops(id), planted_at timestamptz, ripe_at timestamptz, need smallint not null default 0, watered smallint not null default 0, primary key (player, n),
  check ((state = 'growing') = (crop is not null and planted_at is not null and ripe_at is not null)));
create index on play.plots (crop);

-- How much of each crop the traders have bought lately. It fades by half every three hours.
create table play.market (crop text primary key references play.crops(id), supply double precision not null default 0, at timestamptz not null default now());
insert into play.market (crop) select id from play.crops;

-- Every change of coins or XP. Rows are only ever added.
create table play.ledger (
  id bigint generated always as identity primary key, player uuid not null references play.players(id) on delete cascade, coins integer not null, xp integer not null default 0,
  kind text not null, ref text not null default '', balance integer not null check (balance >= 0), at timestamptz not null default now());
create index on play.ledger (player, id desc);
-- What each village really produced. This is not a copy of anybody's wallet.
create table play.output (id bigint generated always as identity primary key, village text not null references play.villages(id), player uuid references play.players(id) on delete set null, kind text not null check (kind in ('crops','seed','service')), amount integer not null, at timestamptz not null default now());
create index on play.output (village, at); create index on play.output (player);

create table play.missions (
  player uuid not null references play.players(id) on delete cascade, day date not null, n smallint not null, kind text not null check (kind in ('deliver','carry','find','harvest')), data jsonb not null,
  coins integer not null, xp integer not null, progress integer not null default 0, started_at timestamptz, done_at timestamptz, primary key (player, day, n));
create table play.matches (
  id uuid primary key default gen_random_uuid(), player uuid not null references play.players(id) on delete cascade, game text not null check (game = 'gebeta'), level smallint not null check (level between 0 and 2),
  started_at timestamptz not null default now(), ended_at timestamptz, moves text, outcome text check (outcome in ('win','loss','draw')), paid boolean not null default false);
create index on play.matches (player, started_at);
-- Answers already given, so a repeated request never pays twice.
create table play.requests (player uuid not null references play.players(id) on delete cascade, key uuid not null, answer jsonb not null, at timestamptz not null default now(), primary key (player, key));
create index on play.requests (at);
create table play.joins (origin bytea not null, at timestamptz not null default now());
create index on play.joins (origin, at); create index on play.joins (at);

do $$ declare t text; begin for t in select tablename from pg_tables where schemaname = 'play' loop execute format('alter table play.%I enable row level security', t); end loop; end $$;

create function play.locked() returns trigger language plpgsql set search_path = '' as $$
begin
  -- Rows may only disappear together with the player they belong to.
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;
  raise exception 'the ledger cannot be changed';
end $$;
create trigger locked before update or delete on play.ledger for each row execute function play.locked();
