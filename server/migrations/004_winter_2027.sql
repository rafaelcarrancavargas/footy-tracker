-- Rafael's club for Winter 2027; the sync fills in fixtures and clubs, and matches our_leagueapps_team_id to set our_team_id.
do $$
declare
  v_season integer;
  v_name text;
  v_next integer;
begin
  if exists (select 1 from seasons where seasons.name = 'Winter 2027') then return; end if;
  -- An empty database gets this on the pass after the seed.
  if not exists (select 1 from seasons) then return; end if;

  select coalesce(max(id), 0) + 1 into v_season from seasons;
  update seasons set is_current = false where is_current;
  insert into seasons (id, name, start_date, is_current, bye_rounds, leagueapps_id, our_leagueapps_team_id, players_on_field, minimum_women)
  values (v_season, 'Winter 2027', '2026-12-09T02:20:00Z', true, '{}', 5188522, 8232526, 7, 2);

  foreach v_name in array array['Arjun', 'Nikhil', 'Henry', 'Callum', 'Leo', 'Miles', 'Ines', 'Diego'] loop
    if not exists (select 1 from players where players.name = v_name) then
      select coalesce(max(id), 0) + 1 into v_next from players;
      insert into players (id, name) values (v_next, v_name);
    end if;
  end loop;

  update players set counts_toward_womens_minimum = true where players.name = 'Ines';

  insert into memberships (player_id, season_id, is_sub, is_captain)
  select p.id, v_season, false, p.name = 'Nikhil'
    from players p
   where p.name in ('Arjun', 'Nikhil', 'Rafael', 'Jordan B', 'Henry', 'Callum', 'Theo', 'Leo', 'Miles', 'Ines', 'Diego')
  on conflict (player_id, season_id) do nothing;
end $$;
