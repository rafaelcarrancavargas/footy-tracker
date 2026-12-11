import { useState } from 'react'
import { BlockLabel, SectionTitle } from './Blocks'
import { BigButton } from './LiveMatch'
import type { Player } from '../lib/types'

export function AddSub({ available, onAdd, onCancel }: {
  available: Player[]
  onAdd: (who: { playerId?: number; name?: string }) => Promise<void>
  onCancel: () => void
}) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (who: { playerId?: number; name?: string }) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await onAdd(who)
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Something went wrong.')
    }
    setBusy(false)
  }

  return (
    <div className="lift fixed inset-0 z-50 flex flex-col bg-canvas px-4 pb-8 pt-[max(16px,env(safe-area-inset-top))]">
      <button onClick={onCancel} className="flex h-9 shrink-0 items-center gap-1.5 self-start">
        <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink">
          <path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="square" />
        </svg>
        <BlockLabel tone="ink">Back</BlockLabel>
      </button>

      <div className="flex flex-1 flex-col gap-6 overflow-y-auto pt-2">
        <h1 className="display text-ink" style={{ fontSize: 40 }}>Add a sub</h1>

        <div className="flex flex-col gap-3">
          <SectionTitle>Someone new</SectionTitle>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) submit({ name: name.trim() }) }}
            placeholder="Name"
            className="display h-14 bg-block px-3.5 text-ink outline-none placeholder:text-subtle"
            style={{ fontSize: 22 }}
          />
          <BigButton
            label="Add"
            onClick={() => name.trim() && submit({ name: name.trim() })}
            fill={name.trim() ? 'var(--accent)' : 'var(--block)'}
            ink={name.trim() ? 'var(--on-accent)' : 'var(--subtle)'}
          />
        </div>

        {available.length > 0 && (
          <div className="flex flex-col gap-3">
            <SectionTitle>Played before</SectionTitle>
            <div className="grid grid-cols-2 gap-1.5">
              {available.map((p) => (
                <button
                  key={p.id}
                  onClick={() => submit({ playerId: p.id })}
                  className="display flex h-14 items-center bg-block px-3 text-ink"
                  style={{ fontSize: 18 }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <span className="label self-start text-onPink" style={{ fontSize: 11, background: 'var(--accent)', padding: '8px 10px' }}>
            {error}
          </span>
        )}
      </div>
    </div>
  )
}
