import { useEffect, useRef } from 'react'
import { BlockLabel, Fitted, KitSquare, SectionTitle } from './Blocks'
import { OtherResultBlock } from './MatchBlock'
import { countsForTable, needsOutline, stageLabel, type Store } from '../lib/model'
import type { Match, Season, Team } from '../lib/types'

const ordinal = (n: number) => {
  const suffix = [11, 12, 13].includes(n % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'
  return `${n}${suffix}`
}

const KITS = [
  'D32F2F', '8E1B2E', 'F57C00', 'FDD835', '2E9E4F', '1B5E20', '4FC3F7', '1E63D6',
  '0D1B4C', '7B1FA2', 'F7B7C7', 'E91E63', 'FFFFFF', '9E9E9E', '17151A',
]

/// The native picker reports every drag as input; only the closing change is saved.
function CustomKit({ current, onColor }: { current: string; onColor: (hex: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const custom = !KITS.includes(current)
  useEffect(() => {
    const el = input.current
    if (!el) return
    const save = () => onColor(el.value.replace('#', '').toUpperCase())
    el.addEventListener('change', save)
    return () => el.removeEventListener('change', save)
  }, [onColor])

  return (
    <label
      aria-label="Custom kit colour"
      className="relative flex h-11 w-11 cursor-pointer items-center justify-center"
      style={{
        background: custom ? `#${current}` : 'var(--block)',
        boxShadow: custom
          ? 'inset 0 0 0 3px var(--ink), inset 0 0 0 5px var(--canvas)'
          : 'inset 0 0 0 1px rgba(107,102,118,0.6)',
      }}
    >
      {!custom && (
        <svg width="16" height="16" viewBox="0 0 16 16" className="text-ink">
          <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
        </svg>
      )}
      <input
        ref={input}
        type="color"
        defaultValue={`#${current}`}
        key={current}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </label>
  )
}

const heading = (match: Match) => {
  const day = new Date(match.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  return countsForTable(match) ? `Matchday ${match.matchday} · ${day}` : `${stageLabel(match.stage)} · ${day}`
}

export function TeamDetail({ team, store, season, canEdit, onBack, onOpenMatch, onColor }: {
  team: Team
  store: Store
  season: Season
  canEdit: boolean
  onBack: () => void
  onOpenMatch: (id: number) => void
  onColor: (hex: string) => void
}) {
  const standing = store.standingFor(team.id, season)
  const row = standing?.row
  const fixtures = store.matches(season).filter((m) => m.homeTeamId === team.id || m.awayTeamId === team.id)

  const stats: [string, string][] = [
    ['Played', `${row?.played ?? 0}`],
    ['Points', `${row?.points ?? 0}`],
    ['Goals', `${row?.goalsFor ?? 0}`],
  ]

  return (
    <div className="rise flex flex-col gap-10 px-4 pb-28">
      <div className="sticky top-0 z-20 -mx-4 -mb-6 flex flex-col gap-1.5 bg-canvas px-4 pt-[max(12px,env(safe-area-inset-top))]">
        <button onClick={onBack} className="flex h-9 items-center gap-1.5 self-start">
          <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink">
            <path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="square" />
          </svg>
          <BlockLabel tone="ink">Table</BlockLabel>
        </button>
        <div className="flex items-center gap-3">
          <KitSquare team={team} size={28} />
          <h1 className="display min-w-0 flex-1 text-ink">
            <Fitted text={team.name} max={46} min={22} className="block" />
          </h1>
        </div>
        <div className="-mx-4 h-2.5 bg-pink" />
      </div>

      <div className="flex h-24 gap-1.5">
        {stats.map(([label, value]) => (
          <span key={label} className="flex flex-1 flex-col justify-between bg-block p-2.5">
            <span className="display numerals text-ink" style={{ fontSize: 54 }}>{value}</span>
            <span className="label self-end text-subtle" style={{ fontSize: 9 }}>{label}</span>
          </span>
        ))}

        <span className="flex flex-1 flex-col justify-between bg-pink p-2.5">
          <span className="display numerals text-onPink" style={{ fontSize: 54 }}>
            {standing ? ordinal(standing.position) : '?'}
          </span>
          <span className="label self-end text-onPink opacity-75" style={{ fontSize: 9 }}>Table</span>
        </span>
      </div>

      {canEdit && (
        <section className="flex flex-col gap-3">
          <SectionTitle>Kit colour</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {KITS.map((hex) => {
              const on = team.colorHex.replace('#', '').toUpperCase() === hex
              return (
                <button
                  key={hex}
                  aria-label={`Kit #${hex}`}
                  aria-pressed={on}
                  onClick={() => onColor(hex)}
                  className="h-11 w-11"
                  style={{
                    background: `#${hex}`,
                    boxShadow: on
                      ? 'inset 0 0 0 3px var(--ink), inset 0 0 0 5px var(--canvas)'
                      : needsOutline(hex) ? 'inset 0 0 0 1px rgba(107,102,118,0.6)' : undefined,
                  }}
                />
              )
            })}
            <CustomKit current={team.colorHex.replace('#', '').toUpperCase()} onColor={onColor} />
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        {fixtures.map((m) => (
          <button key={m.id} onClick={() => onOpenMatch(m.id)} className="flex flex-col gap-1 text-left">
            <BlockLabel size={9}>{heading(m)}</BlockLabel>
            <OtherResultBlock match={m} store={store} />
          </button>
        ))}
      </section>
    </div>
  )
}
