alter table seasons add column if not exists our_team_id integer references teams(id) on delete set null;
alter table seasons add column if not exists our_leagueapps_team_id integer;
alter table seasons add column if not exists players_on_field integer not null default 11;
alter table seasons add column if not exists minimum_women integer not null default 3;
alter table memberships add column if not exists is_captain boolean not null default false;

update seasons s set our_team_id = t.id
  from teams t
 where s.our_team_id is null and t.season_id = s.id and t.name = 'Pink Team';

-- Captaincy moves from the player to the season they were appointed in, then the old flag is cleared so this runs once.
update memberships m set is_captain = true
  from players p, seasons s
 where p.id = m.player_id and p.is_captain and s.id = m.season_id and s.name = 'Fall 2026';
update players set is_captain = false where is_captain;
