import { useState } from 'react'
import { BlockLabel, SectionTitle } from './Blocks'
import { GearIcon } from './Icons'
import { Pitch } from './Pitch'
import { positionName } from '../lib/positions'
import { fitted, type Store } from '../lib/model'
import type { Player, Season } from '../lib/types'

const RESULT = {
  W: { fill: 'var(--accent)', ink: 'var(--on-accent)' },
  D: { fill: 'var(--subtle)', ink: '#FFFFFF' },
  L: { fill: '#17151A', ink: '#FFFFFF' },
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

const longestWord = (name: string) =>
  name.split(' ').reduce((a, b) => (b.length > a.length ? b : a), '')

export function PlayerDetail({ player, store, season, me, onBack, onIdentify, onPositions, onSettings, onCaptain, onCountsAsWoman }: {
  player: Player
  store: Store
  season: Season
  me: { playerId: number; name: string; isAdmin: boolean } | null
  onBack: () => void
  onIdentify: (who: { id: number; name: string; mode: 'claim' | 'login' }) => void
  onPositions: (codes: string[]) => void
  onSettings: () => void
  onCaptain: (captain: boolean, seasonId: number) => void
  onCountsAsWoman: (counts: boolean) => void
}) {
  const seasons = store.seasonsFor(player.id)
  const [viewedId, setViewedId] = useState<number | null>(null)

  const viewed = seasons.find((s) => s.id === viewedId) ?? season
  const mine = me?.playerId === player.id
  /// An admin fixes the positions of anyone who never got round to it.
  const editable = mine || !!me?.isAdmin
  const history = store.playedIn(player.id, viewed)

  const stats: [string, number][] = [
    ['Matches', store.appearances(player.id, viewed)],
    ['Goals', store.goals(player.id, viewed)],
    ['Assists', store.assists(player.id, viewed)],
  ]

  return (
    <div className="rise flex flex-col gap-10 px-4 pb-28 pt-[max(12px,env(safe-area-inset-top))]">
      <div className="flex flex-col gap-1.5">
        <button onClick={onBack} className="flex h-9 items-center gap-1.5 self-start">
          <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink">
            <path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="square" />
          </svg>
          <BlockLabel tone="ink">Squad</BlockLabel>
        </button>
        <div className="flex items-center gap-3">
          <h1 className="display min-w-0 flex-1 truncate text-ink" style={{ fontSize: 46 }}>{player.name}</h1>
          {store.isCaptain(player.id, viewed) && (
            <span className="display flex h-9 shrink-0 items-center bg-block px-3 text-ink" style={{ fontSize: 15 }}>
              Captain
            </span>
          )}
          {mine ? (
            <span className="flex shrink-0 items-center gap-1.5">
              <span className="display flex h-9 items-center bg-pink px-3 text-onPink" style={{ fontSize: 15 }}>
                You
              </span>
              <button
                onClick={onSettings}
                aria-label="Settings"
                className="flex h-9 w-9 items-center justify-center bg-block text-ink"
              >
                <GearIcon size={19} />
              </button>
            </span>
          ) : me ? null : player.claimed ? (
            <button
              onClick={() => onIdentify({ id: player.id, name: player.name, mode: 'login' })}
              className="display flex h-9 shrink-0 items-center bg-block px-3 text-ink"
              style={{ fontSize: 15 }}
            >
              Sign in
            </button>
          ) : (
            <button
              onClick={() => onIdentify({ id: player.id, name: player.name, mode: 'claim' })}
              className="display flex h-9 shrink-0 items-center bg-pink px-3 text-onPink"
              style={{ fontSize: 15 }}
            >
              Claim
            </button>
          )}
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

        <span className="relative flex flex-1 flex-col justify-between bg-pink p-2.5">
          <span
            className="display flex flex-col text-onPink"
            style={{ fontSize: fitted(longestWord(viewed.name), 29, 6), lineHeight: 0.82 }}
          >
            {viewed.name.split(' ').map((part) => <span key={part}>{part}</span>)}
          </span>
          <span className="label self-end text-onPink opacity-75" style={{ fontSize: 9 }}>Season</span>
          <select
            value={viewed.id}
            onChange={(e) => setViewedId(Number(e.target.value))}
            className="absolute inset-0 cursor-pointer opacity-0"
            aria-label="Season shown"
          >
            {(seasons.length > 0 ? seasons : [season]).map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </span>
      </div>

      {history.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle>Matches</SectionTitle>
          <div className="flex flex-col gap-1.5">
            {history.map((m) => {
              const result = store.ourResult(m)
              const tag = RESULT[result ?? 'D']
              const goals = store.goalsIn(m).filter((e) => e.scorerId === player.id && e.kind === 'goal').length
              const assists = store.goalsIn(m).filter((e) => e.assistantId === player.id).length
              const notes = [
                store.roleIn(m, player.id) === 'starting' ? 'Started' : 'Bench',
                goals > 0 ? `${goals} ${goals === 1 ? 'goal' : 'goals'}` : '',
                assists > 0 ? `${assists} ${assists === 1 ? 'assist' : 'assists'}` : '',
              ].filter(Boolean)
              return (
                <div key={m.id} className="flex items-center gap-3 bg-block px-3 py-2.5">
                  <span
                    className="display flex h-7 w-7 shrink-0 items-center justify-center"
                    style={{ background: tag.fill, color: tag.ink, fontSize: 16 }}
                  >
                    {result ?? 'D'}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="display truncate text-ink" style={{ fontSize: 18, lineHeight: 0.9 }}>
                      {store.opposition(m)?.name ?? 'To be drawn'}
                    </span>
                    <span className="label truncate text-subtle" style={{ fontSize: 9 }}>
                      {day(m.date)} · {notes.join(' · ')}
                    </span>
                  </span>
                  <span className="display numerals shrink-0 text-ink" style={{ fontSize: 20 }}>
                    {store.ourScore(m)}–{store.oppositionScore(m)}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle>Positions</SectionTitle>
        <Pitch
          marked={player.positions}
          hint={editable ? 'Tap a position to mark it' : undefined}
          onToggle={editable ? (code) => onPositions(
            player.positions.includes(code)
              ? player.positions.filter((c) => c !== code)
              : [...player.positions, code],
          ) : undefined}
        />
        {player.positions.length > 0 ? (
          <span className="label text-ink" style={{ fontSize: 11 }}>
            {player.positions.map(positionName).join(' · ')}
          </span>
        ) : (
          <span className="display text-subtle" style={{ fontSize: 20 }}>
            {editable ? 'None marked yet' : 'None marked'}
          </span>
        )}
      </section>
      {me?.isAdmin && (
        <section className="flex flex-col gap-3">
          <SectionTitle>Role</SectionTitle>
          <button
            role="switch"
            aria-checked={player.countsTowardWomensMinimum}
            onClick={() => onCountsAsWoman(!player.countsTowardWomensMinimum)}
            className="flex h-14 items-center justify-between bg-block px-3.5"
          >
            <span className="display text-ink" style={{ fontSize: 20 }}>Counts as a girl</span>
            <span
              className="flex h-7 w-12 items-center p-1"
              style={{
                background: player.countsTowardWomensMinimum ? 'var(--accent)' : 'var(--canvas)',
                boxShadow: 'inset 0 0 0 2px var(--ink)',
                justifyContent: player.countsTowardWomensMinimum ? 'flex-end' : 'flex-start',
              }}
            >
              <span className="h-5 w-5 bg-ink" />
            </span>
          </button>
          {!mine && (
          <button
            onClick={() => onCaptain(!store.isCaptain(player.id, viewed), viewed.id)}
            className="display flex h-14 items-center justify-center"
            style={{
              background: store.isCaptain(player.id, viewed) ? '#17151A' : 'var(--accent)',
              color: store.isCaptain(player.id, viewed) ? '#FFFFFF' : 'var(--on-accent)',
              fontSize: 20,
            }}
          >
            {store.isCaptain(player.id, viewed) ? `Remove as ${viewed.name} captain` : `Make ${viewed.name} captain`}
          </button>
          )}
        </section>
      )}
    </div>
  )
}
