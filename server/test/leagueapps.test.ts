import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { fromNewYork } from '../src/league/clock'
import { decode, key, parseFixtures, parseLeagues, parseResults, parseStandings } from '../src/league/leagueapps'

const sample = (name: string) => readFileSync(path.join(__dirname, 'fixtures', name), 'utf8')

describe('parseFixtures', () => {
  it('reads the calendar feed into games in date order, in New York time', () => {
    const games = parseFixtures(sample('calendar.json'))
    expect(games).toHaveLength(8)
    expect(games[1]).toMatchObject({
      id: 14631046, home: 'FA Goal Oriented', away: 'Tall Stoop Kids FC', pitch: 'Field 1 (MAJ-1)', stage: 'regular',
    })
    expect(games[1].date).toEqual(fromNewYork(2026, 12, 8, 21, 20))
    const times = games.map((g) => g.date.getTime())
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })

  it('maps playoff types to stages, decodes names and drops anything that is not a game', () => {
    const feed = JSON.stringify([
      { id: 1, entityType: 'game', start: '2027-02-23 20:30:00', type: 'SEMIFINAL', team1Name: 'Atl&#39;tico', team2Name: 'B' },
      { id: 2, entityType: 'game', start: '2027-03-02 20:30:00', type: 'CHAMPIONSHIP', team1Name: 'A', team2Name: 'B' },
      { id: 3, entityType: 'event', start: '2027-03-02 19:00:00', title: 'Captains meeting' },
      { id: 4, entityType: 'game', start: 'TBD', team1Name: 'A', team2Name: 'B' },
      { id: 5, entityType: 'game', start: '2027-03-09 20:30:00', team1Name: 'A', team2Name: '' },
    ])
    const games = parseFixtures(feed)
    expect(games.map((g) => [g.id, g.stage])).toEqual([[1, 'semiFinal'], [2, 'final']])
    expect(games[0].home).toBe("Atl'tico")
  })

  it('returns nothing for a page that is not the feed', () => {
    expect(parseFixtures('<html>Sign in</html>')).toEqual([])
    expect(parseFixtures('{"error":"nope"}')).toEqual([])
    expect(parseFixtures('')).toEqual([])
  })
})

describe('parseResults', () => {
  it('reads scores only for completed games, with home and away taken from the (H) and (A) tags', () => {
    const results = parseResults(sample('schedule.html'))
    expect(results).toHaveLength(6)
    expect(results.find((r) => r.id === 14631046)).toEqual({
      id: 14631046, homeTeamId: 8238610, awayTeamId: 8232526, homeScore: 1, awayScore: 6, cancelled: false,
    })
    const upcoming = results.find((r) => r.id === 14631049)!
    expect(upcoming.homeScore).toBeNull()
    expect(upcoming.awayScore).toBeNull()
  })

  it('flags a cancelled game and keeps its score empty', () => {
    const page = sample('schedule.html')
      .replace('schedule-game clr completed', 'schedule-game clr')
      .replace('Played (regular time)', 'Cancelled')
    const first = parseResults(page)[0]
    expect(first.cancelled).toBe(true)
    expect(first.homeScore).toBeNull()
  })
})

describe('parseStandings', () => {
  it('reads every club from the table and skips the header', () => {
    const table = parseStandings(sample('standings.html'))
    expect(table).toHaveLength(10)
    expect(table[1]).toEqual({
      teamId: 8232526, name: 'Tall Stoop Kids FC',
      played: 1, won: 1, drawn: 0, lost: 0, goalsFor: 6, goalsAgainst: 1, points: 3,
    })
  })

  it('keeps wins, losses and ties in their own columns', () => {
    const row = '<tr><td><a href="/leagues/1/teams/7">Hosers</a></td><td>5</td><td>2</td><td>1</td><td>2</td>'
      + '<td>9</td><td>8</td><td>1</td><td>7.0</td><td>7.0</td></tr>'
    expect(parseStandings(`<table>${row}</table>`)[0]).toMatchObject({ won: 2, lost: 1, drawn: 2, points: 7 })
  })
})

describe('parseLeagues', () => {
  it('keeps only Sunday leagues and names them by season', () => {
    const html = [
      '<a href="/leagues/soccer/4900000-2026-fall-sundays-parade-grounds">',
      '<a href="/leagues/soccer-(indoor)/5188522-2027-winter--tuesdays--crown-heights">',
    ].join('')
    expect(parseLeagues(html)).toEqual([{ id: 4900000, seasonName: 'Fall 2026', slug: '2026-fall-sundays-parade-grounds' }])
  })
})

describe('club names', () => {
  it('treats the FA prefix, curly apostrophes, accents and spacing as the same club', () => {
    expect(key('FA Goal Oriented')).toBe(key('Goal Oriented'))
    expect(key('Atlético Headfirst')).toBe(key('atletico headfirst'))
    expect(key('Rock’s Stars')).toBe(key("Rock's Stars"))
  })

  it('decodes entities and collapses whitespace', () => {
    expect(decode('  Seven &amp; Deadly\n  Shins&#39; FC ')).toBe("Seven & Deadly Shins' FC")
  })
})
