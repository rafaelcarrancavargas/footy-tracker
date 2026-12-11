-- Mirrors the SwiftData models the iOS app used, keeping its integer ids so an
-- export imports without remapping anything.

drop table if exists rsvps, login_attempts, selections, match_events, matches, memberships, teams, players, seasons cascade;

create table seasons (
  id            integer primary key,
  name          text not null unique,
  start_date    timestamptz not null,
  is_current    boolean not null default false,
  bye_rounds    integer[] not null default '{}',
  leagueapps_id integer,
  synced_at     timestamptz
);

create table teams (
  id            integer primary key,
  season_id     integer not null references seasons(id) on delete cascade,
  name          text not null,
  short_name    text not null,
  color_hex     text not null,
  points_adjustment integer not null default 0,
  leagueapps_id integer,
  official_played  integer,
  official_won     integer,
  official_drawn   integer,
  official_lost    integer,
  official_goals_for     integer,
  official_goals_against integer,
  official_points  integer,
  unique (season_id, name)
);

create table players (
  id         integer primary key,
  name       text not null unique,
  positions  text[] not null default '{}',
  counts_toward_womens_minimum boolean not null default false,
  -- A claimed spot carries a bcrypt hash of a four digit pin, never the pin.
  pin_hash   text,
  is_admin   boolean not null default false,
  claimed_at timestamptz
);

create table memberships (
  player_id integer not null references players(id) on delete cascade,
  season_id integer not null references seasons(id) on delete cascade,
  is_sub    boolean not null default false,
  primary key (player_id, season_id)
);

create table matches (
  id            integer primary key,
  season_id     integer not null references seasons(id) on delete cascade,
  played_at     timestamptz not null,
  matchday      integer not null,
  venue         text not null default '',
  status        text not null default 'scheduled',
  stage         text not null default 'regular',
  home_team_id  integer references teams(id) on delete set null,
  away_team_id  integer references teams(id) on delete set null,
  home_score    integer not null default 0,
  away_score    integer not null default 0,
  note          text not null default '',
  formation     text not null default '',
  penalties_home integer,
  penalties_away integer,
  started_at    timestamptz,
  leagueapps_id integer
);

create table match_events (
  id           serial primary key,
  match_id     integer not null references matches(id) on delete cascade,
  kind         text not null default 'goal',
  minute       integer,
  credited_to_home boolean not null,
  scorer_id    integer references players(id) on delete set null,
  assistant_id integer references players(id) on delete set null,
  created_at   timestamptz not null default now()
);

create table selections (
  match_id  integer not null references matches(id) on delete cascade,
  player_id integer not null references players(id) on delete cascade,
  role      text not null,
  slot      integer not null default 0,
  primary key (match_id, player_id)
);

create table rsvps (
  match_id   integer not null references matches(id) on delete cascade,
  player_id  integer not null references players(id) on delete cascade,
  status     text not null check (status in ('in', 'out', 'maybe')),
  updated_at timestamptz not null default now(),
  primary key (match_id, player_id)
);

-- Four digits is 10,000 guesses, so every attempt is recorded and checked.
create table login_attempts (
  id        serial primary key,
  player_id integer not null references players(id) on delete cascade,
  ok        boolean not null,
  at        timestamptz not null default now()
);

create index on login_attempts (player_id, at desc);
create index on matches (season_id, played_at);
create index on match_events (match_id);
