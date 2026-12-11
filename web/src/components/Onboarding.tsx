import { useState } from 'react'
import { BlockLabel, Kicker } from './Blocks'
import { api } from '../lib/api'
import type { Store } from '../lib/model'
import type { Player, Season } from '../lib/types'

const SEEN_KEY = 'pinkteam.onboarded'

export const onboarding = {
  seen: () => { try { return localStorage.getItem(SEEN_KEY) === '1' } catch { return true } },
  done: () => { try { localStorage.setItem(SEEN_KEY, '1') } catch { /* private window */ } },
}

const POINTS: [string, string][] = [
  ['Games', 'Every match this season, and who has said they are in'],
  ['Table', 'The official NYC Footy standings, pulled from the league'],
  ['Squad', 'The roster, the subs, and everyone’s goals and assists'],
]

export function Onboarding({ store, season, onPick, onClose }: {
  store: Store
  season: Season
  onPick: (who: { id: number; name: string; mode: 'claim' | 'login' }) => void
  onClose: () => void
}) {
  const [step, setStep] = useState<'welcome' | 'claim' | 'login' | 'new'>('welcome')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const squad = [...store.roster(season), ...store.subs(season)].sort((a, b) => a.name.localeCompare(b.name))
  const taken = squad.filter((p) => p.claimed)

  const join = async () => {
    const clean = name.trim()
    if (busy || !clean) return
    setBusy(true)
    setError('')
    try {
      const made = await api.join(season.id, clean)
      onPick({ id: made.playerId, name: made.name, mode: 'claim' })
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Something went wrong.')
    }
    setBusy(false)
  }

  const close = (
    <button onClick={onClose} aria-label="Close" className="flex h-8 w-8 shrink-0 items-center justify-center bg-block text-ink">
      <svg width="12" height="12" viewBox="0 0 12 12">
        <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
      </svg>
    </button>
  )

  const backTo = (target: 'welcome' | 'claim' | 'login') => (
    <button onClick={() => { setStep(target); setError('') }} className="flex h-8 items-center gap-1.5">
      <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink">
        <path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="square" />
      </svg>
      <BlockLabel tone="ink">Back</BlockLabel>
    </button>
  )

  const row = (p: Player) => (
    <button
      key={p.id}
      onClick={() => onPick({ id: p.id, name: p.name, mode: p.claimed ? 'login' : 'claim' })}
      className="flex items-center gap-3 bg-block px-3 py-2.5 text-left"
    >
      <span className="display min-w-0 flex-1 truncate text-ink" style={{ fontSize: 22, lineHeight: 0.9 }}>
        {p.name}
      </span>
      <span
        className="label shrink-0 px-2 py-1"
        style={
          p.claimed
            ? { fontSize: 10, color: 'var(--subtle)' }
            : { fontSize: 10, background: 'var(--accent)', color: 'var(--on-accent)' }
        }
      >
        {p.claimed ? 'Sign in' : 'Claim'}
      </span>
    </button>
  )

  return (
    <div
      className="fade fixed inset-0 z-40 flex items-end justify-center p-3 sm:items-center"
      style={{ background: 'rgba(13,13,18,0.55)' }}
      onClick={onClose}
    >
      <div
        className="lift flex max-h-[86vh] w-full max-w-[440px] flex-col bg-canvas"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-2.5 shrink-0 bg-pink" />

        {step === 'welcome' && (
          <>
            <div className="flex items-start gap-3 px-4 pt-4">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div><Kicker>New here</Kicker></div>
                <h1 className="display text-ink" style={{ fontSize: 40 }}>{store.ourTeam(season)?.name ?? 'Footy'}</h1>
              </div>
              {close}
            </div>

            <div className="flex flex-col gap-4 overflow-y-auto px-4 py-4">
              <div className="flex flex-col gap-1.5">
                {POINTS.map(([title, line]) => (
                  <div key={title} className="flex flex-col gap-1 bg-block p-3">
                    <BlockLabel tone="ink" size={11}>{title}</BlockLabel>
                    <span className="text-subtle" style={{ fontSize: 13, lineHeight: 1.3 }}>{line}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-1.5 px-4 pb-4">
              <button
                onClick={() => setStep('claim')}
                className="display flex h-14 items-center justify-center bg-pink text-onPink"
                style={{ fontSize: 22 }}
              >
                Claim your profile
              </button>
              <button onClick={() => setStep('login')} className="flex h-10 items-center justify-center">
                <BlockLabel>Already claimed your profile? Log in</BlockLabel>
              </button>
            </div>
          </>
        )}

        {step === 'new' && (
          <>
            <div className="flex flex-col gap-1.5 px-4 pt-3">
              <div className="flex items-center gap-3">
                {backTo('claim')}
                <span className="flex-1" />
                {close}
              </div>
              <h1 className="display text-ink" style={{ fontSize: 34 }}>Add yourself</h1>
            </div>

            <div className="flex flex-col gap-1.5 px-4 py-4">
              <input
                value={name}
                onChange={(e) => { setName(e.target.value); setError('') }}
                onKeyDown={(e) => { if (e.key === 'Enter') join() }}
                placeholder="Your name"
                autoFocus
                className="display h-14 bg-block px-3.5 text-ink outline-none placeholder:text-subtle"
                style={{ fontSize: 22 }}
              />
              <button
                onClick={join}
                className="display flex h-14 items-center justify-center"
                style={{
                  background: name.trim() ? 'var(--accent)' : 'var(--block)',
                  color: name.trim() ? 'var(--on-accent)' : 'var(--subtle)',
                  fontSize: 22,
                }}
              >
                Join as a sub
              </button>
              {error && (
                <span className="label self-start text-onPink" style={{ fontSize: 11, background: 'var(--accent)', padding: '8px 10px' }}>
                  {error}
                </span>
              )}
            </div>
          </>
        )}

        {(step === 'claim' || step === 'login') && (
          <>
            <div className="flex flex-col gap-1.5 px-4 pt-3">
              <div className="flex items-center gap-3">
                {backTo('welcome')}
                <span className="flex-1" />
                {close}
              </div>
              <h1 className="display text-ink" style={{ fontSize: 34 }}>
                {step === 'login' ? 'Welcome back' : 'Who are you?'}
              </h1>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
              <section className="flex flex-col gap-1.5">
                {(step === 'login' ? taken : squad).length === 0 ? (
                  <span className="display text-subtle" style={{ fontSize: 18 }}>
                    {step === 'login' ? 'Nobody has claimed a profile yet' : 'Nobody on the roster yet'}
                  </span>
                ) : (
                  (step === 'login' ? taken : squad).map(row)
                )}
              </section>
            </div>

            <div className="shrink-0 px-4 pb-4">
              {step === 'claim' && (
                <button
                  onClick={() => { setStep('new'); setError('') }}
                  className="flex h-10 w-full items-center justify-center"
                >
                  <BlockLabel>I am not on this list</BlockLabel>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
