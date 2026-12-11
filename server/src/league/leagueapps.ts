import { fromNewYork } from './clock'

const HOST = 'https://nycfooty.leagueapps.com'
/// Prospect Park Parade Grounds. The club has never played anywhere else.
const OUR_VENUE = 146593

export type Stage = 'regular' | 'semiFinal' | 'final'

export interface League { id: number; seasonName: string; slug: string }

export interface Fixture {
  id: number
  date: Date
  home: string
  away: string
  homeId: number
  awayId: number
  pitch: string
  stage: Stage
  note: string
}

export interface Standing {
  teamId: number | null
  name: string
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  points: number
}

/// The league redirects a page back to itself until the cookies it sets come back.
const jar = new Map<string, string>()

async function read(url: string): Promise<string> {
  for (let hop = 0; hop < 10; hop++) {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0', Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') },
      redirect: 'manual',
      signal: AbortSignal.timeout(20_000),
    })
    for (const cookie of res.headers.getSetCookie()) {
      const [pair] = cookie.split(';')
      const at = pair.indexOf('=')
      if (at > 0) jar.set(pair.slice(0, at).trim(), pair.slice(at + 1).trim())
    }
    const next = res.headers.get('location')
    if (res.status >= 300 && res.status < 400 && next) {
      url = new URL(next, url).toString()
      continue
    }
    if (!res.ok) throw new Error(`The league answered with ${res.status}.`)
    return res.text()
  }
  throw new Error('The league kept redirecting.')
}

export async function ourLeagues(): Promise<League[]> {
  const found = new Map<number, League>()
  for (const state of ['LIVE', 'COMPLETED']) {
    const html = await read(`${HOST}/leagues?state=${state}&locationId=${OUR_VENUE}`)
    for (const league of parseLeagues(html)) found.set(league.id, league)
  }
  return [...found.values()].sort((a, b) => b.id - a.id)
}

/// The feed wants a window; two years covers a winter season that starts in December.
export async function fixtures(leagueId: number, year: number): Promise<Fixture[]> {
  const url = `${HOST}/calendar/json?origin=site&scope=program&baseEventId=${leagueId}`
    + `&startsAfterDate=01/01/${year}&startsBeforeDate=01/01/${year + 2}`
  return parseFixtures(await read(url))
}

export interface Result {
  id: number
  homeTeamId: number | null
  awayTeamId: number | null
  homeScore: number | null
  awayScore: number | null
  cancelled: boolean
}

/// The public schedule page carries the scorelines the calendar feed leaves out.
export async function results(leagueId: number): Promise<Result[]> {
  return parseResults(await read(
    `${HOST}/ajax/loadSchedule?origin=site&scope=program&publishedOnly=0&itemType=games_events&programId=${leagueId}`,
  ))
}

/// Only a game marked completed has a score; (H) and (A) say which side was at home.
export function parseResults(html: string): Result[] {
  const out: Result[] = []
  for (const block of html.split('<li id="game-').slice(1)) {
    const head = /^(\d+)"\s+class="([^"]*)"/.exec(block)
    if (!head) continue
    const state = /<span class="game-type tag">([^<]+)<\/span>/.exec(block)?.[1] ?? ''
    const sides = [...block.matchAll(/<span\s+class="team-score[^"]*">([\s\S]*?)<\/span>/g)].map((m) => ({
      teamId: Number(/\/teams\/(\d+)/.exec(m[1])?.[1]) || null,
      home: m[1].includes('(H)'),
      score: /<strong\s+class="score">\s*(\d+)\s*<\/strong>/.exec(m[1])?.[1],
    }))
    const home = sides.find((side) => side.home)
    const away = sides.find((side) => !side.home)
    if (!home || !away) continue

    const completed = /\bcompleted\b/.test(head[2]) && home.score !== undefined && away.score !== undefined
    out.push({
      id: Number(head[1]),
      homeTeamId: home.teamId,
      awayTeamId: away.teamId,
      homeScore: completed ? Number(home.score) : null,
      awayScore: completed ? Number(away.score) : null,
      cancelled: /cancel/i.test(state),
    })
  }
  return out
}

export async function standings(leagueId: number): Promise<Standing[]> {
  return parseStandings(await read(`${HOST}/leagues/${leagueId}/standings`))
}

export function parseLeagues(html: string): League[] {
  const found = new Map<number, League>()
  const pattern = /\/leagues\/[a-z()\-]+\/(\d+)-(\d{4})-(spring|summer|fall|winter)([a-z0-9\-]*)/gi
  for (const match of html.matchAll(pattern)) {
    const id = Number(match[1])
    // Sundays only. The club has never played another day.
    if (!match[4].includes('sunday')) continue
    const season = match[3][0].toUpperCase() + match[3].slice(1).toLowerCase()
    found.set(id, { id, seasonName: `${season} ${match[2]}`, slug: `${match[2]}-${match[3]}${match[4]}` })
  }
  return [...found.values()]
}

export function parseFixtures(json: string): Fixture[] {
  let rows: Record<string, unknown>[]
  try {
    rows = JSON.parse(json)
  } catch {
    return []
  }
  if (!Array.isArray(rows)) return []

  return rows
    .filter((row) => row.entityType === 'game' && typeof row.start === 'string')
    .map((row) => {
      const date = wallClock(row.start as string)
      if (!date) return null
      const type = typeof row.type === 'string' ? row.type : ''
      const stage: Stage = ['SEMIFINAL', 'QUARTERFINAL'].includes(type) ? 'semiFinal'
        : ['CHAMPIONSHIP', 'FINAL'].includes(type) ? 'final'
        : 'regular'
      return {
        id: Number(row.id),
        date,
        home: decode(String(row.team1Name ?? '')),
        away: decode(String(row.team2Name ?? '')),
        homeId: Number(row.team1Id ?? 0),
        awayId: Number(row.team2Id ?? 0),
        pitch: decode(String(row.sublocationName ?? '')),
        stage,
        note: decode(String(row.description ?? '')),
      }
    })
    .filter((f): f is Fixture => f !== null && !!f.home && !!f.away)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
}

/// Columns are Team GP W L T PS PSA PSD PF, and PF already carries any forfeit deduction.
export function parseStandings(html: string): Standing[] {
  const rows: Standing[] = []

  for (const row of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const inner = row[1]
    const cells = [...inner.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => strip(c[1]))
    if (cells.length < 9) continue

    // Points come through as "21.0", so every column parses as a number first; the header row drops out.
    const numbers = cells.slice(1, 9)
      .map((cell) => (cell !== '' && Number.isFinite(Number(cell)) ? Math.trunc(Number(cell)) : null))
      .filter((value): value is number => value !== null)
    if (numbers.length !== 8 || !cells[0]) continue

    const team = /\/teams\/(\d+)/.exec(inner)
    rows.push({
      teamId: team ? Number(team[1]) : null,
      name: cells[0],
      played: numbers[0],
      won: numbers[1],
      lost: numbers[2],
      drawn: numbers[3],
      goalsFor: numbers[4],
      goalsAgainst: numbers[5],
      points: numbers[7],
    })
  }
  return rows
}

/// Club names are matched loosely: the league moves the "FA " prefix on and off between seasons.
export function key(name: string): string {
  const text = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/’/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
  return text.startsWith('fa') ? text.slice(2) : text
}

function wallClock(stamp: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(stamp)
  if (!m) return null
  const [year, month, day, hour, minute, second] = m.slice(1).map(Number)
  return fromNewYork(year, month, day, hour, minute, second)
}

const strip = (html: string) => decode(html.replace(/<[^>]+>/g, ' '))

/// The league's pages are entity encoded, and club names are full of apostrophes.
export function decode(text: string): string {
  const entities: [RegExp, string][] = [
    [/&amp;/g, '&'], [/&#39;/g, "'"], [/&apos;/g, "'"], [/&quot;/g, '"'],
    [/&rsquo;/g, '’'], [/&lsquo;/g, '‘'], [/&nbsp;/g, ' '],
    [/&lt;/g, '<'], [/&gt;/g, '>'], [/&#8217;/g, '’'],
  ]
  return entities
    .reduce((out, [entity, character]) => out.replace(entity, character), text)
    .replace(/\s+/g, ' ')
    .trim()
}
