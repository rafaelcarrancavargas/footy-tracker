import { useEffect, useRef } from 'react'
import { Armband, BlockLabel, Fitted, KitSquare, PageMasthead, SectionTitle } from './Blocks'
import { MatchdaySection } from './MatchBlock'
import { RsvpButtons, type Answer } from './RsvpButtons'
import { countsForTable, isLight, isNearBlack, stageLabel, type Store } from '../lib/model'
import type { Match, Season, StandingsRow } from '../lib/types'

export function SeasonPicker({ seasons, value, onChange }: {
  seasons: Season[]; value: Season; onChange: (s: Season) => void
}) {
  if (seasons.length <= 1) {
    return (
      <div className="display flex h-9 shrink-0 items-center bg-pink px-[11px] text-onPink" style={{ fontSize: 15 }}>
        {value.name}
      </div>
    )
  }
  return (
    <div className="relative shrink-0 bg-pink">
      <select
        value={value.id}
        onChange={(e) => onChange(seasons.find((s) => s.id === Number(e.target.value))!)}
        className="display h-9 cursor-pointer appearance-none bg-transparent pl-[11px] pr-7 text-onPink outline-none"
        style={{ fontSize: 15 }}
      >
        {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <svg width="9" height="9" viewBox="0 0 10 10" className="pointer-events-none absolute right-[11px] top-1/2 -translate-y-1/2 text-onPink opacity-70">
        <path d="M1 3l4 4 4-4" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="square" />
      </svg>
    </div>
  )
}

export function GamesTab({ store, season, picker, me, onOpen, onRsvp, onClaim }: {
  store: Store; season: Season; picker: React.ReactNode
  me: { playerId: number } | null
  onOpen: (m: Match) => void
  onRsvp: (matchId: number, answer: Answer) => void
  onClaim: () => void
}) {
  const matches = store.matches(season)
  const rounds = store.rounds(season)
  const scroller = useRef<HTMLDivElement>(null)

  /// The one match worth answering from here: the next of ours that has not been played.
  const cutoff = Date.now() - 3 * 3_600_000
  const next = matches.find((m) => store.isOurMatch(m) && m.status !== 'played' && m.status !== 'cancelled'
    && new Date(m.date).getTime() > cutoff)

  /// Open on the last result, so the next fixture sits just under it.
  const opening = (() => {
    const played = matches.filter((m) => store.isOurMatch(m) && m.status === 'played')
    return played.at(-1)?.matchday ?? rounds[0]
  })()

  useEffect(() => {
    scroller.current?.querySelector(`[data-round="${opening}"]`)?.scrollIntoView({ block: 'start' })
  }, [season.id, opening])

  return (
    <div ref={scroller} className="flex flex-col gap-10 px-4 pb-28">
      <PageMasthead title={store.ourTeam(season)?.name ?? 'Footy'} accessory={picker} />
      {rounds.map((round) => (
        <div key={round} data-round={round} className="scroll-mt-4">
          <MatchdaySection
            matchday={round}
            matches={matches.filter((m) => m.matchday === round)}
            store={store}
            isLeagueBye={season.byeRounds.includes(round)}
            onOpen={onOpen}
            footer={(m) => {
              if (m.id !== next?.id) return null
              if (me) return <RsvpButtons flush chosen={store.myRsvp(m, me.playerId)} onPick={(answer) => onRsvp(m.id, answer)} />
              return (
                <div style={{ paddingTop: 2, background: 'var(--ink)' }}>
                  <button
                    onClick={onClaim}
                    className="display flex h-14 w-full items-center justify-center bg-pink text-onPink"
                    style={{ fontSize: 18 }}
                  >
                    Claim your profile or sign in to RSVP
                  </button>
                </div>
              )
            }}
          />
        </div>
      ))}
    </div>
  )
}

function StandingsBlock({ position, row, mine, onOpen }: {
  position: number; row: StandingsRow; mine: boolean; onOpen: () => void
}) {
  const fill = mine ? 'var(--accent)' : 'var(--block)'
  const text = mine ? 'var(--on-accent)' : 'var(--ink)'
  const quiet = mine ? 'var(--on-accent-quiet)' : 'var(--subtle)'
  const kit = `#${row.team.colorHex.replace('#', '')}`
  const bullet = mine ? '#17151A' : kit
  const bulletInk = !mine && isLight(row.team.colorHex) ? '#0D0D12' : '#FFFFFF'
  const gd = row.goalDifference > 0 ? `+${row.goalDifference}` : `${row.goalDifference}`
  const form = [`W${row.won}`, `D${row.drawn}`, `L${row.lost}`]
  if (row.adjustment !== 0) form.push(`${row.adjustment} DED`)

  return (
    <button onClick={onOpen} className="flex w-full flex-col pt-2.5 text-left" style={{ background: fill }}>
      {/* Your own row is the club colour, capped in black, so the stripe stays visible. */}
      <span className="h-1.5 shrink-0" style={{ background: mine ? '#17151A' : kit }} />

      <span className="flex h-[68px] items-stretch">
        <span className="flex shrink-0 items-center pl-3 pr-3">
          <span
            className="display numerals flex items-center justify-center"
            style={{
              width: 36, height: 36, borderRadius: '50%', background: bullet, fontSize: 19, color: bulletInk,
              boxShadow: !mine && isNearBlack(row.team.colorHex) ? 'inset 0 0 0 1px rgba(107,102,118,0.6)' : undefined,
            }}
          >
            {position}
          </span>
        </span>

        <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
          <Fitted text={row.team.name} max={21} min={12} className="display" style={{ color: text }} />
          <span className="label flex gap-3.5" style={{ color: quiet, fontSize: 11 }}>
            {form.map((part) => <span key={part}>{part}</span>)}
          </span>
        </span>

        <span className="flex shrink-0 flex-col items-end justify-center pl-3 pr-3.5">
          <span className="flex items-baseline gap-1">
            <span className="display numerals" style={{ color: text, fontSize: 34 }}>{row.points}</span>
            <span className="label" style={{ color: quiet, fontSize: 11 }}>pts</span>
          </span>
          <span className="label" style={{ color: quiet, fontSize: 9 }}>{gd} gd</span>
        </span>
      </span>
    </button>
  )
}

function PlayoffBlock({ match, store }: { match: Match; store: Store }) {
  const home = store.team(match.homeTeamId)
  const away = store.team(match.awayTeamId)
  const played = match.status === 'played'

  const winnerId = (() => {
    if (!played) return null
    if (match.homeScore !== match.awayScore) return match.homeScore > match.awayScore ? home?.id : away?.id
    if (match.penaltiesHome === null || match.penaltiesAway === null || match.penaltiesHome === match.penaltiesAway) return null
    return match.penaltiesHome > match.penaltiesAway ? home?.id : away?.id
  })()

  const footnote = [match.note, store.shootout(match) ?? ''].filter(Boolean).join(' · ')
  const day = new Date(match.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

  const side = (team = home, score = match.homeScore) => {
    const won = team && team.id === winnerId
    const ink = won ? 'var(--ink)' : 'var(--subtle)'
    return (
      <div className="flex h-11 items-center">
        <span className="px-3"><KitSquare team={team} size={20} /></span>
        <span className="display min-w-0 flex-1 truncate" style={{ color: ink, fontSize: 19 }}>{team?.name ?? 'TBD'}</span>
        <span className="display numerals" style={{ color: ink, fontSize: 24 }}>{played ? score : ''}</span>
        <span className="w-3.5 pl-2 pr-3" style={{ color: won ? 'var(--ink)' : 'transparent' }}>
          <svg width="11" height="11" viewBox="0 0 12 12"><path d="M1 6l3.5 3.5L11 2" stroke="currentColor" strokeWidth="2.5" fill="none" /></svg>
        </span>
      </div>
    )
  }

  return (
    <div className="bg-block">
      <div className="flex h-[30px] items-center justify-between bg-deep px-3">
        <BlockLabel tone="onDeep">{stageLabel(match.stage)}</BlockLabel>
        <span className="label" style={{ color: 'rgba(255,255,255,0.6)', fontSize: 10 }}>{day}</span>
      </div>
      {side(home, match.homeScore)}
      {side(away, match.awayScore)}
      {footnote && <div className="px-3 py-2"><BlockLabel size={10}>{footnote}</BlockLabel></div>}
    </div>
  )
}

export function TableTab({ store, season, picker, onOpenTeam }: {
  store: Store; season: Season; picker: React.ReactNode; onOpenTeam: (id: number) => void
}) {
  const rows = store.standings(season)
  const playoffs = store.matches(season).filter((m) => !countsForTable(m))
  const official = store.hasOfficialTable(season)
  const stamp = season.syncedAt
    ? `Official · read ${new Date(season.syncedAt).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`
    : 'Official'

  return (
    <div className="flex flex-col gap-10 px-4 pb-28">
      <PageMasthead title="Table" accessory={picker} />

      <div className="flex flex-col gap-1.5">
        {rows.map((row, i) => (
          <StandingsBlock
            key={row.team.id}
            position={i + 1}
            row={row}
            mine={store.isOurs(row.team)}
            onOpen={() => onOpenTeam(row.team.id)}
          />
        ))}
        {official && <div className="pt-1.5"><BlockLabel size={10}>{stamp}</BlockLabel></div>}
      </div>

      {playoffs.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle>Playoffs</SectionTitle>
          <div className="flex flex-col gap-2.5">
            {playoffs.map((m) => <PlayoffBlock key={m.id} match={m} store={store} />)}
          </div>
        </section>
      )}
    </div>
  )
}

export function SquadTab({ store, season, picker, me, onOpenPlayer, onAddSub }: {
  store: Store; season: Season; picker: React.ReactNode
  me: { playerId: number; name: string; isAdmin: boolean } | null
  onOpenPlayer: (id: number) => void
  onAddSub: () => void
}) {
  const roster = store.roster(season)
  const subs = store.subs(season)

  /// A profile nobody has claimed is an invitation; one that is yours is a way back in.
  const card = (id: number, name: string, captain: boolean) => {
    const mine = me?.playerId === id
    return (
    <button
      key={id}
      onClick={() => onOpenPlayer(id)}
      className="flex flex-col pt-2.5 text-left"
      style={{ background: mine ? 'var(--accent)' : 'var(--block)' }}
    >
      {/* Your own card is the club colour, capped in black, so it needs no label. */}
      <span className="h-1.5" style={{ background: mine ? '#17151A' : 'var(--accent)' }} />
      <span
        className="flex min-h-[100px] flex-1 flex-col gap-1.5 p-3.5"
        style={{ background: mine ? 'var(--accent)' : 'var(--block)' }}
      >
        <span className="flex items-center gap-2">
          <span
            className="display min-w-0 truncate"
            style={{ fontSize: 26, lineHeight: 0.76, color: mine ? 'var(--on-accent)' : 'var(--ink)' }}
          >
            {name}
          </span>
          {captain && <Armband inverted={mine} />}
        </span>
        <span className="flex-1" />
        <span className="flex gap-1.5">
          {[
            ['Matches', store.appearances(id, season)],
            ['Goals', store.goals(id, season)],
            ['Assists', store.assists(id, season)],
          ].map(([label, value]) => (
            <span key={label as string} className="flex flex-1 flex-col">
              <span className="label" style={{ fontSize: 9, color: mine ? 'var(--on-accent-quiet)' : 'var(--subtle)' }}>
                {label}
              </span>
              <span className="display numerals" style={{ fontSize: 22, color: mine ? 'var(--on-accent)' : 'var(--ink)' }}>
                {value}
              </span>
            </span>
          ))}
        </span>
      </span>
    </button>
    )
  }

  return (
    <div className="flex flex-col gap-10 px-4 pb-28">
      <PageMasthead title="Squad" accessory={picker} />

      <section className="flex flex-col gap-3">
        <SectionTitle>{roster.length} players</SectionTitle>
        <div className="grid grid-cols-2 gap-1.5">
          {roster.map((p) => card(p.id, p.name, store.isCaptain(p.id, season)))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>{subs.length === 1 ? '1 sub' : `${subs.length} subs`}</SectionTitle>
        {subs.length > 0 ? (
          <div className="grid grid-cols-2 gap-1.5">
            {subs.map((p) => card(p.id, p.name, store.isCaptain(p.id, season)))}
          </div>
        ) : (
          <span className="display text-subtle" style={{ fontSize: 20 }}>Nobody filling in yet</span>
        )}
        {me?.isAdmin && (
          <button onClick={onAddSub} className="display flex h-14 items-center justify-center bg-pink text-onPink" style={{ fontSize: 20 }}>
            Add a sub
          </button>
        )}
      </section>
    </div>
  )
}
