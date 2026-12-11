import { useState } from 'react'
import { BlockLabel, SectionTitle } from './Blocks'
import { RsvpButtons, type Answer } from './RsvpButtons'
import { formationNamed, formationsFor, remap } from '../lib/formations'
import type { Store } from '../lib/model'
import type { Match, Player } from '../lib/types'

/// The wing back slots have no player side equivalent, so they read as full backs.
const equivalent = (slot: string) => ({ LWB: 'LB', RWB: 'RB' }[slot] ?? slot)

export function NameCards({ players, picked, subs, maybes, outs, silent, onPick, onAdd }: {
  players: Player[]; picked?: Set<number>; subs?: Set<number>; maybes?: Set<number>; outs?: Set<number>; silent?: Set<number>
  onPick?: (player: Player) => void
  onAdd?: () => void
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {players.map((p) => {
        const on = picked?.has(p.id) ?? false
        const out = outs?.has(p.id) ?? false
        const hollow = !on && (out || (silent?.has(p.id) ?? false))
        const Card = onPick ? 'button' : 'span'
        return (
          <Card
            key={p.id}
            onClick={onPick ? () => onPick(p) : undefined}
            className="display flex h-12 items-center px-3.5"
            style={{
              background: on ? 'var(--accent)' : hollow ? 'transparent' : 'var(--block)',
              boxShadow: hollow ? 'inset 0 0 0 2px var(--block)' : undefined,
              color: on ? 'var(--on-accent)' : out ? 'var(--subtle)' : 'var(--ink)',
              textDecoration: out ? 'line-through' : undefined,
              textDecorationThickness: 2,
              fontSize: 18,
            }}
          >
            <span className="relative">
              {subs?.has(p.id) && (
                <span
                  className="label absolute inset-x-0 bottom-full text-center"
                  style={{ fontSize: 8, letterSpacing: 0.6, opacity: 0.55 }}
                >
                  Sub
                </span>
              )}
              {p.name}
              {maybes?.has(p.id) && (
                <span
                  className="label absolute inset-x-0 top-full text-center"
                  style={{ fontSize: 8, letterSpacing: 0.6, opacity: 0.55 }}
                >
                  Maybe
                </span>
              )}
            </span>
          </Card>
        )
      })}
      {onAdd && (
        <button
          onClick={onAdd}
          className="display flex h-12 items-center gap-2 px-3.5 text-subtle"
          style={{ boxShadow: 'inset 0 0 0 2px var(--block)', fontSize: 18 }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
          </svg>
          Sub
        </button>
      )}
    </div>
  )
}

export function SubSheet({ subs, onPick, onClose }: {
  subs: Player[]; onPick: (player: Player) => void; onClose: () => void
}) {
  return (
    <div className="lift fixed inset-0 z-50 flex flex-col gap-4 bg-canvas px-4 pb-8 pt-[max(16px,env(safe-area-inset-top))]">
      <button onClick={onClose} className="flex h-9 shrink-0 items-center gap-1.5 self-start">
        <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink">
          <path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="square" />
        </svg>
        <BlockLabel tone="ink">Back</BlockLabel>
      </button>
      <h2 className="display self-start bg-pink px-3 py-1.5 text-onPink" style={{ fontSize: 34, lineHeight: 1 }}>Subs</h2>
      <div className="grid grid-cols-2 gap-1.5 overflow-y-auto">
        {subs.map((p) => (
          <button
            key={p.id}
            onClick={() => onPick(p)}
            className="display flex h-14 items-center bg-block px-3 text-ink"
            style={{ fontSize: 18 }}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  )
}

export function AnswerSheet({ player, chosen, onPick, onClose }: {
  player: Player; chosen: Answer | null; onPick: (answer: Answer | null) => void; onClose: () => void
}) {
  return (
    <div className="lift fixed inset-0 z-50 flex flex-col gap-4 bg-canvas px-4 pb-8 pt-[max(16px,env(safe-area-inset-top))]">
      <button onClick={onClose} className="flex h-9 shrink-0 items-center gap-1.5 self-start">
        <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink">
          <path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="square" />
        </svg>
        <BlockLabel tone="ink">Back</BlockLabel>
      </button>
      <h2 className="display self-start bg-pink px-3 py-1.5 text-onPink" style={{ fontSize: 34, lineHeight: 1 }}>
        {player.name}
      </h2>
      <RsvpButtons forSomeoneElse chosen={chosen} onPick={(answer) => { onPick(answer); onClose() }} />
      {chosen && (
        <button onClick={() => { onPick(null); onClose() }} className="flex h-11 items-center">
          <BlockLabel>Clear the answer</BlockLabel>
        </button>
      )}
    </div>
  )
}

export function LineupPicker({ match, store, squad, editable, onSave, onPlayer, onAddSub }: {
  match: Match
  store: Store
  squad: Player[]
  editable: boolean
  onSave: (formation: string, picks: { playerId: number; slot: number }[]) => void
  onPlayer?: (player: Player) => void
  onAddSub?: () => void
}) {
  const season = store.season(match.seasonId)
  const onField = season?.playersOnField ?? 11
  const [formation, setFormation] = useState(formationNamed(match.formation, onField).name)
  const [picks, setPicks] = useState<Record<number, number>>(() => {
    const seeded: Record<number, number> = {}
    store.selectionsFor(match).forEach((s) => { seeded[s.slot] = s.playerId })
    return seeded
  })
  const [picking, setPicking] = useState<number | null>(null)

  const shape = formationNamed(formation, onField)
  const subs = new Set((season ? store.subs(season) : []).map((p) => p.id))
  const women = Object.values(picks)
    .filter((id) => store.player(id)?.countsTowardWomensMinimum)
    .length
  const taken = new Set(Object.values(picks))
  const maybes = store.rsvpsFor(match, 'maybe')
  const outs = store.rsvpsFor(match, 'out')
  const available = [...store.rsvpsFor(match, 'in'), ...maybes]
  const answered = new Set([...available, ...outs].map((p) => p.id))
  const silent = (season ? store.roster(season) : []).filter((p) => !answered.has(p.id))
  const everyone = [...available, ...silent, ...outs]
  const chip = 17
  const inset = chip * 0.62

  const assign = (slot: number, playerId: number | null) => {
    const next = { ...picks }
    if (playerId === null) delete next[slot]
    else {
      Object.keys(next).forEach((k) => { if (next[Number(k)] === playerId) delete next[Number(k)] })
      next[slot] = playerId
    }
    setPicks(next)
    setPicking(null)
    onSave(formation, Object.entries(next).map(([slot, playerId]) => ({ slot: Number(slot), playerId })))
  }

  const nameFor = (slot: number) => store.player(picks[slot] ?? null)?.name

  return (
    <div className="flex flex-col gap-3">
      <div className="relative w-full" style={{ aspectRatio: '0.66', background: '#17151A' }}>
        <svg viewBox="0 0 100 152" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <g fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7" vectorEffect="non-scaling-stroke">
            <rect x="1" y="1" width="98" height="150" />
            <line x1="1" y1="76" x2="99" y2="76" />
            <circle cx="50" cy="76" r="16" />
            <rect x="26" y="1" width="48" height="20" />
            <rect x="26" y="131" width="48" height="20" />
          </g>
        </svg>

        <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-1.5 p-2">
          {editable && (
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto">
            {formationsFor(onField).map((f) => (
              <button
                key={f.name}
                onClick={() => {
                  const moved = remap(shape, f, picks)
                  setFormation(f.name)
                  setPicks(moved)
                  onSave(f.name, Object.entries(moved).map(([slot, playerId]) => ({ slot: Number(slot), playerId })))
                }}
                className="display h-11 shrink-0 px-3.5"
                style={{
                  background: f.name === formation ? 'var(--accent)' : 'rgba(255,255,255,0.14)',
                  color: f.name === formation ? 'var(--on-accent)' : '#FFFFFF',
                  fontSize: 19,
                }}
              >
                {f.name}
              </button>
            ))}
          </div>
          )}

          {!editable && (
            <>
              <span
                className="display flex h-11 shrink-0 items-center px-3.5"
                style={{ background: '#FFFFFF', color: '#0D0D12', fontSize: 19 }}
              >
                {formation}
              </span>
              <span className="flex-1" />
            </>
          )}

          <span
            className="flex h-11 shrink-0 flex-col items-center justify-center px-2"
            style={{ color: 'var(--accent)' }}
          >
            <span className="display numerals" style={{ fontSize: 19, lineHeight: 1 }}>
              {women}/{season?.minimumWomen ?? 3}
            </span>
            <span className="label" style={{ fontSize: 8, letterSpacing: 0.8, opacity: 0.8 }}>Girls</span>
          </span>
        </div>

        {shape.slots.map((slot, index) => {
          const name = nameFor(index)
          // Picking someone who said they are out should be impossible to miss.
          const out = picks[index] !== undefined && store.myRsvp(match, picks[index]) === 'out'
          return (
            <button
              key={index}
              disabled={!editable}
              onClick={() => setPicking(index)}
              className="display absolute flex flex-col items-center justify-center overflow-hidden px-0.5 text-center"
              style={{
                width: `${chip}%`,
                aspectRatio: '1',
                left: `${inset + slot.x * (100 - inset * 2)}%`,
                bottom: `${inset + slot.y * (100 - inset * 2)}%`,
                transform: 'translate(-50%, 50%)',
                background: name ? (out ? '#17151A' : 'var(--accent)') : 'transparent',
                boxShadow: name
                  ? (out ? 'inset 0 0 0 2px var(--accent)' : undefined)
                  : 'inset 0 0 0 2px rgba(255,255,255,0.35)',
                color: name ? (out ? '#FFFFFF' : 'var(--on-accent)') : 'rgba(255,255,255,0.65)',
                fontSize: 'clamp(9px, 3.2vw, 16px)',
                lineHeight: 1.05,
              }}
            >
              {name ? (
                <>
                  {out && (
                    <span className="label" style={{ fontSize: '0.82em', letterSpacing: 0.6 }}>Out</span>
                  )}
                  <span className="relative">
                    {subs.has(picks[index]) && (
                      <span
                        className="label absolute inset-x-0 bottom-full"
                        style={{ fontSize: '0.6em', letterSpacing: 0.6, opacity: 0.6 }}
                      >
                        Sub
                      </span>
                    )}
                    {name}
                  </span>
                  <span className="label" style={{ fontSize: '0.82em', opacity: 0.7, letterSpacing: 0.6 }}>
                    {slot.label}
                  </span>
                </>
              ) : (
                slot.label
              )}
            </button>
          )
        })}
      </div>

      {match.status !== 'played' && (everyone.length > 0 || onAddSub) && (
        <NameCards
          players={everyone}
          picked={taken}
          subs={subs}
          maybes={new Set(maybes.map((p) => p.id))}
          outs={new Set(outs.map((p) => p.id))}
          silent={new Set(silent.map((p) => p.id))}
          onPick={onPlayer}
          onAdd={onAddSub}
        />
      )}

      {picking !== null && (
        <div className="lift fixed inset-0 z-50 flex flex-col bg-canvas px-4 pb-8 pt-[max(16px,env(safe-area-inset-top))]">
          <button onClick={() => setPicking(null)} className="flex h-9 shrink-0 items-center gap-1.5 self-start">
            <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink">
              <path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="square" />
            </svg>
            <BlockLabel tone="ink">Back</BlockLabel>
          </button>

          <div className="flex flex-1 flex-col gap-3 overflow-y-auto pt-4">
            <h2 className="display self-start bg-pink px-3 py-1.5 text-onPink" style={{ fontSize: 34, lineHeight: 1 }}>
              {shape.slots[picking].label}
            </h2>

            {(() => {
              const slot = equivalent(shape.slots[picking].label)
              // Only someone who has said where they play can be in or out of position.
              const suited = squad.filter((p) => p.positions.includes(slot))
              const unknown = squad.filter((p) => p.positions.length === 0)
              const elsewhere = squad.filter((p) => p.positions.length > 0 && !p.positions.includes(slot))

              const card = (p: Player) => {
                const answer = store.myRsvp(match, p.id)
                const used = taken.has(p.id) && picks[picking] !== p.id
                const chosen = picks[picking] === p.id
                return (
                  <button
                    key={p.id}
                    onClick={() => assign(picking, p.id)}
                    className="flex h-14 flex-col items-start justify-center px-3"
                    style={{
                      background: chosen ? 'var(--accent)' : 'var(--block)',
                      color: chosen ? 'var(--on-accent)' : used ? 'var(--subtle)' : 'var(--ink)',
                    }}
                  >
                    <span className="display" style={{ fontSize: 18 }}>{p.name}</span>
                    <span className="label flex items-center gap-2" style={{ fontSize: 9, opacity: 0.7 }}>
                      {subs.has(p.id) && <span className="bg-deep px-1 py-0.5 text-onDeep">Sub</span>}
                      {answer && <span>{answer}</span>}
                      {p.positions.length > 0 && <span>{p.positions.join(' ')}</span>}
                    </span>
                  </button>
                )
              }

              const group = (title: string, people: Player[], dim = false) =>
                people.length > 0 && (
                  <div key={title} className="flex flex-col gap-3">
                    <SectionTitle>{title}</SectionTitle>
                    <div className={`grid grid-cols-2 gap-1.5 ${dim ? 'opacity-60' : ''}`}>{people.map(card)}</div>
                  </div>
                )

              return (
                <div className="flex flex-col gap-6">
                  {group('In position', suited)}
                  {group('No positions set', unknown)}
                  {group('Out of position', elsewhere, true)}
                </div>
              )
            })()}
            {picks[picking] !== undefined && (
              <button onClick={() => assign(picking, null)} className="flex h-11 items-center">
                <BlockLabel>Clear this position</BlockLabel>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
