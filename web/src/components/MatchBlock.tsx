import { useState } from 'react'
import { BlockLabel, ClubTag } from './Blocks'
import { countsForTable, stageLabel, type Store } from '../lib/model'
import type { Match } from '../lib/types'

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

const palettes = {
  W: { fill: 'var(--accent)', text: 'var(--on-accent)', quiet: 'var(--on-accent-quiet)', outlined: false },
  D: { fill: 'var(--block)', text: 'var(--ink)', quiet: 'var(--subtle)', outlined: false },
  L: { fill: '#17151A', text: '#FFFFFF', quiet: 'rgba(255,255,255,0.7)', outlined: false },
  none: { fill: 'var(--canvas)', text: 'var(--ink)', quiet: 'var(--subtle)', outlined: true },
}

const ordinal = (n: number) => {
  const suffix = [11, 12, 13].includes(n % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'
  return `${n}${suffix}`
}

export function MatchBlock({ match, store, onOpen, footer }: {
  match: Match; store: Store; onOpen?: () => void; footer?: React.ReactNode
}) {
  const result = store.ourResult(match)
  const season = store.season(match.seasonId)
  const standing = season ? store.standingFor(store.opposition(match)?.id ?? null, season) : null
  const rsvp = store.rsvpTally(match)
  const p = palettes[result ?? 'none']
  const played = match.status === 'played'
  const shootout = store.shootout(match)

  const stage = countsForTable(match) ? '' : stageLabel(match.stage)
  const line = (text: string) => (text && stage ? `${stage} · ${text}` : text || stage)
  const trailing = played ? line(time(match.date)) : ''
  const where = played ? '' : line(match.venue)

  return (
    <div style={{ background: p.fill, border: p.outlined ? '2px solid var(--ink)' : undefined }}>
      <button onClick={onOpen} className="block w-full p-[18px] text-left">
      <div className="flex items-center gap-2">
        {result && (
          <span
            className="display flex h-7 w-7 shrink-0 items-center justify-center"
            style={{ background: p.text, color: p.fill === 'var(--block)' ? '#FFFFFF' : p.fill, fontSize: 18 }}
          >
            {result}
          </span>
        )}
        <span className="display shrink-0" style={{ color: p.quiet, fontSize: 15, lineHeight: 1 }}>vs.</span>
        <span className="display min-w-0" style={{ color: p.text, fontSize: 28, lineHeight: 0.95 }}>
          {store.opposition(match)?.name ?? 'To be drawn'}
        </span>
        {standing && (
          <span className="display shrink-0 self-start" style={{ color: p.quiet, fontSize: 15, lineHeight: 1, marginTop: 2 }}>
            {ordinal(standing.position)}
          </span>
        )}
      </div>

      {played ? (
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className="display numerals" style={{ color: p.text, fontSize: 64 }}>{store.ourScore(match)}</span>
          <span className="display numerals" style={{ color: p.quiet, fontSize: 44 }}>–</span>
          <span className="display numerals" style={{ color: p.quiet, fontSize: 64 }}>{store.oppositionScore(match)}</span>
          <span className="flex-1" />
          {trailing && <span className="label" style={{ color: p.quiet, fontSize: 11 }}>{trailing}</span>}
        </div>
      ) : (
        <div className="mt-2 display numerals" style={{ color: p.text, fontSize: 44 }}>{time(match.date)}</div>
      )}

      {!played && (
        <div className="mt-1.5 flex items-baseline gap-3">
          <span className="label" style={{ color: p.quiet, fontSize: 11 }}>{where}</span>
          <span className="flex-1" />
          <span className="label flex gap-6" style={{ color: p.quiet, fontSize: 11 }}>
            <span>{rsvp.in} in</span>
            <span>{rsvp.out} out</span>
          </span>
        </div>
      )}

      {shootout && <div className="label mt-1" style={{ color: p.quiet, fontSize: 11 }}>{shootout}</div>}

      </button>

      {footer}
    </div>
  )
}

export function OtherResultBlock({ match, store }: { match: Match; store: Store }) {
  const home = store.team(match.homeTeamId)
  const away = store.team(match.awayTeamId)
  const played = match.status === 'played'

  return (
    <div className="flex h-[68px] items-center gap-2.5 bg-block px-3">
      <ClubTag team={home} />
      <span className="label min-w-0 flex-1 text-ink" style={{ fontSize: 10 }}>{home?.name ?? 'TBD'}</span>

      <div className="flex shrink-0 flex-col items-center">
        <span className="label text-subtle" style={{ fontSize: 9 }}>{time(match.date)}</span>
        {played && (
          <>
            <span className="display numerals text-ink" style={{ fontSize: 22 }}>
              {match.homeScore}–{match.awayScore}
            </span>
            {!countsForTable(match) && <BlockLabel size={9}>{stageLabel(match.stage)}</BlockLabel>}
          </>
        )}
        {!played && <span className="display text-subtle" style={{ fontSize: 17 }}>vs</span>}
      </div>

      <span className="label min-w-0 flex-1 text-right text-ink" style={{ fontSize: 10 }}>{away?.name ?? 'TBD'}</span>
      <ClubTag team={away} />
    </div>
  )
}

export function MatchdaySection({ matchday, matches, store, isLeagueBye, onOpen, footer }: {
  matchday: number; matches: Match[]; store: Store; isLeagueBye: boolean
  onOpen: (m: Match) => void
  footer?: (match: Match) => React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const ours = matches.filter((m) => store.isOurMatch(m))
  const others = matches.filter((m) => !store.isOurMatch(m))

  const heading = (() => {
    const first = matches[0]
    if (!first) return `Matchday ${matchday}`
    const day = new Date(first.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    const playoff = matches.length > 0 && matches.every((m) => !countsForTable(m))
    return playoff ? `Playoffs · ${day}` : `Matchday ${matchday} · ${day}`
  })()

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-center gap-2">
        <span className="h-[14px] w-[14px] shrink-0 bg-ink" />
        <span className="label text-ink" style={{ fontSize: 13 }}>{heading}</span>
      </div>

      {isLeagueBye || ours.length === 0 ? (
        <div className="p-[18px]" style={{ boxShadow: 'inset 0 0 0 1px var(--block)' }}>
          <div className="display text-subtle" style={{ fontSize: 40 }}>Bye</div>
          <BlockLabel>{isLeagueBye ? 'League wide bye' : 'No match this round'}</BlockLabel>
        </div>
      ) : (
        ours.map((m) => (
          <MatchBlock key={m.id} match={m} store={store} onOpen={() => onOpen(m)} footer={footer?.(m)} />
        ))
      )}

      {others.length > 0 && !isLeagueBye && (
        <>
          <button onClick={() => setOpen(!open)} className="flex h-11 items-center gap-2">
            <BlockLabel>Elsewhere · {others.length}</BlockLabel>
            <svg width="10" height="10" viewBox="0 0 10 10" className="text-subtle"
              style={{ transform: `rotate(${open ? 0 : -90}deg)`, transition: 'transform .22s ease-out' }}>
              <path d="M1 3l4 4 4-4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="square" />
            </svg>
          </button>
          <div
            aria-hidden={!open}
            className="grid"
            style={{
              gridTemplateRows: open ? '1fr' : '0fr',
              opacity: open ? 1 : 0,
              marginTop: open ? 0 : -14,
              transition: 'grid-template-rows .3s cubic-bezier(0.2, 0.7, 0.3, 1), opacity .25s ease-out, margin-top .3s cubic-bezier(0.2, 0.7, 0.3, 1)',
            }}
          >
            <div className="flex min-h-0 flex-col gap-1.5 overflow-hidden">
              {others.map((m) => <OtherResultBlock key={m.id} match={m} store={store} />)}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
