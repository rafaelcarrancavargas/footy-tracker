import { useState } from 'react'
import { BlockLabel, SectionTitle } from './Blocks'
import type { Player } from '../lib/types'

type Step = { open: false } | { open: true; scorerId: number | null; ownGoal: boolean }

export function GoalLogger({ squad, onLog, onCancel }: {
  squad: Player[]
  onLog: (goal: { scorerId: number | null; assistantId: number | null; ownGoal: boolean }) => void
  onCancel: () => void
}) {
  const [step, setStep] = useState<Step>({ open: true, scorerId: null, ownGoal: false })
  if (!step.open) return null

  const picking = step.scorerId === null && !step.ownGoal

  const chip = (label: string, onClick: () => void, fill = 'var(--block)', ink = 'var(--ink)') => (
    <button
      key={label}
      onClick={onClick}
      className="display flex h-12 items-center justify-center px-2 text-center"
      style={{ background: fill, color: ink, fontSize: 17 }}
    >
      {label}
    </button>
  )

  return (
    <div className="flex flex-col gap-2.5">
      <BlockLabel>{picking ? 'Who scored?' : 'Who assisted?'}</BlockLabel>

      <div className="grid grid-cols-3 gap-1.5">
        {squad
          .filter((p) => picking || p.id !== step.scorerId)
          .map((p) =>
            chip(p.name, () =>
              picking
                ? setStep({ open: true, scorerId: p.id, ownGoal: false })
                : onLog({ scorerId: step.scorerId, assistantId: p.id, ownGoal: false }),
            ),
          )}

        {picking
          ? chip('Own goal', () => onLog({ scorerId: null, assistantId: null, ownGoal: true }), '#17151A', '#FFFFFF')
          : chip('No assist', () => onLog({ scorerId: step.scorerId, assistantId: null, ownGoal: false }), 'var(--accent)', 'var(--on-accent)')}
      </div>

      <button onClick={onCancel} className="flex h-11 items-center">
        <BlockLabel>Cancel</BlockLabel>
      </button>
    </div>
  )
}

export function BigButton({ label, sub, onClick, fill = 'var(--accent)', ink = 'var(--on-accent)', tall = false, size = 22, badge }: {
  label: string; sub?: string; onClick: () => void; fill?: string; ink?: string
  tall?: boolean; size?: number; badge?: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`display flex w-full flex-col items-center justify-center gap-1 px-3 text-center ${tall ? 'h-28' : 'h-14'}`}
      style={{ background: fill, color: ink, fontSize: size, lineHeight: 1.05 }}
    >
      <span className="flex items-center gap-2">
        {badge}
        <span>{label}</span>
      </span>
      {sub && <span>{sub}</span>}
    </button>
  )
}

export function GoalsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>{title}</SectionTitle>
      {children}
    </section>
  )
}
