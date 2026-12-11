import { useState } from 'react'
import { BlockLabel, Fitted, KitSquare, SectionTitle } from './Blocks'
import { BigButton, GoalLogger } from './LiveMatch'
import { BallIcon } from './Icons'
import { AnswerSheet, LineupPicker, NameCards, SubSheet } from './Lineup'
import { RsvpButtons } from './RsvpButtons'
import { countsForTable, fitted, isLight, needsOutline, stageLabel, type Store } from '../lib/model'
import type { GoalEvent, Match, Player } from '../lib/types'

/// Answering reorders two sections. Measuring before and after and playing the difference
/// back makes the move visible, so where the section went is obvious rather than guessed.
export interface MatchActions {
  start: () => void
  end: () => void
  reopen: () => void
  addGoal: (goal: { scorerId: number | null; assistantId: number | null; ownGoal: boolean; creditedToHome: boolean }) => void
  removeGoal: (eventId: number) => void
  editGoal: (eventId: number, goal: { scorerId: number | null; assistantId: number | null; ownGoal: boolean }) => void
  rsvpFor: (playerId: number, status: 'in' | 'out' | 'maybe' | null) => void
  rsvp: (status: 'in' | 'out' | 'maybe') => void
  setLineup: (formation: string, starting: { playerId: number; slot: number }[]) => void
}

export function MatchDetail({ match, store, onBack, actions, me }: {
  match: Match; store: Store; onBack: () => void; actions: MatchActions
  me: { playerId: number; name: string; isAdmin: boolean; isCaptain: boolean } | null
}) {
  const [logging, setLogging] = useState(false)
  const [ending, setEnding] = useState(false)
  const [answering, setAnswering] = useState<Player | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [addingSub, setAddingSub] = useState(false)
  const home = store.team(match.homeTeamId)
  const away = store.team(match.awayTeamId)
  const played = match.status === 'played'
  const ours = store.isOurMatch(match)
  const goals = store.goalsIn(match)
  const xi = store.startingXI(match)
  const bench = store.bench(match)
  const shootout = store.shootout(match)
  const season = store.season(match.seasonId)
  const seasonSubs = new Set((season ? store.subs(season) : []).map((p) => p.id))
  const live = match.status === 'live'
  const admin = me?.isAdmin === true
  const picksTeam = admin || store.isCaptain(me?.playerId, season)
  const starters = new Set(xi.map((p) => p.id))
  const outs = store.rsvpsFor(match, 'out').filter((p) => !starters.has(p.id))
  const picked = new Set(store.selectionsFor(match).map((s) => s.playerId))
  const unseenSubs = (season ? store.subs(season) : []).filter((p) => !store.myRsvp(match, p.id) && !picked.has(p.id))
  const addSub = picksTeam && unseenSubs.length > 0 ? () => setAddingSub(true) : undefined


  /// Each side's goals wear that side's kit.
  const goalMark = (g: GoalEvent) => {
    const kit = store.goalIsOurs(g, match) ? (season ? store.ourTeam(season) : null) : store.opposition(match)
    const hex = kit ? `#${kit.colorHex.replace('#', '')}` : 'var(--subtle)'
    return {
      background: hex,
      color: kit && isLight(kit.colorHex) ? '#0D0D12' : '#FFFFFF',
      boxShadow: kit && needsOutline(kit.colorHex) ? 'inset 0 0 0 1px rgba(107,102,118,0.6)' : undefined,
    }
  }
  const showScore = played || live
  const squad = season ? [...store.roster(season), ...store.subs(season)] : []

  const when = new Date(match.date)
  const round = countsForTable(match) ? `Round ${match.matchday}` : stageLabel(match.stage)
  const stamp = `${round} · ${when.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · ${when.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`

  const ordinal = (n: number) => {
    const suffix = [11, 12, 13].includes(n % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'
    return `${n}${suffix}`
  }

  const scoreLine = (team = home, score = match.homeScore) => {
    const mine = store.isOurs(team)
    const standing = season ? store.standingFor(team?.id ?? null, season) : null
    const quiet = mine ? 'var(--on-accent-quiet)' : 'var(--subtle)'

    return (
      <div
        className="flex h-[58px] items-center gap-3.5 px-4"
        style={{ background: mine ? 'var(--accent)' : 'var(--block)', color: mine ? 'var(--on-accent)' : 'var(--ink)' }}
      >
        <KitSquare team={team} size={32} outline={!mine} />
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <Fitted text={team?.name ?? 'TBD'} max={30} min={14} className="display" style={{ lineHeight: 1 }} />
          {standing && (
            <span className="label shrink-0" style={{ color: quiet, fontSize: 10 }}>
              (W{standing.row.won} D{standing.row.drawn} L{standing.row.lost})
            </span>
          )}
        </span>
        {standing && (
          <span className="display shrink-0" style={{ color: quiet, fontSize: 17 }}>
            {ordinal(standing.position)}
          </span>
        )}
        {showScore && <span className="display numerals shrink-0" style={{ fontSize: 40 }}>{score}</span>}
      </div>
    )
  }

  return (
    <div className="rise flex flex-col gap-10 px-4 pb-28 pt-[max(12px,env(safe-area-inset-top))]">
      <div className="flex flex-col gap-1.5">
        <div className="flex h-9 items-center gap-3">
          <button onClick={onBack} className="flex shrink-0 items-center gap-1.5">
            <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink">
              <path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="square" />
            </svg>
            <BlockLabel tone="ink">Games</BlockLabel>
          </button>
          <span className="flex-1" />
          <span
            className="label min-w-0 shrink bg-pink px-2 py-1 text-onPink"
            style={{ fontSize: stamp.length > 30 ? 9 : 11, whiteSpace: 'nowrap' }}
          >
            {stamp}
          </span>
        </div>
        {shootout && <BlockLabel tone="ink">{shootout}</BlockLabel>}
        {match.note && <BlockLabel>{match.note}</BlockLabel>}

        {scoreLine(home, match.homeScore)}
        {scoreLine(away, match.awayScore)}
      </div>

      {ours ? (
        <>
          {/* Nothing to say about a game nobody can start yet. */}
          {(admin || live || played) && (
          <section className="flex flex-col gap-3">
            <SectionTitle>{live ? 'Live' : 'Goals'}</SectionTitle>

            {match.status === 'scheduled' && admin && (
              <BigButton label="Start game" onClick={actions.start} />
            )}

            {live && admin && (
              logging ? (
                <GoalLogger
                  squad={squad}
                  onCancel={() => setLogging(false)}
                  onLog={(g) => { actions.addGoal({ ...g, creditedToHome: store.weAreHome(match) }); setLogging(false) }}
                />
              ) : (
                <div className="flex flex-col gap-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <BigButton
                      tall
                      size={fitted(store.opposition(match)?.name ?? 'Them', 22, 12)}
                      label={store.opposition(match)?.name ?? 'Them'}
                      sub="Goal"
                      onClick={() => actions.addGoal({
                        scorerId: null, assistantId: null, ownGoal: false,
                        creditedToHome: !store.weAreHome(match),
                      })}
                      fill="var(--block)" ink="var(--ink)"
                      badge={<KitSquare team={store.opposition(match)} size={22} />}
                    />
                    <BigButton tall label={(season && store.ourTeam(season)?.name) || 'Us'} sub="Goal" onClick={() => setLogging(true)} />
                  </div>

                  {ending ? (
                    <div className="flex flex-col gap-1.5">
                      <BlockLabel tone="ink">End the game? The score stands as it is.</BlockLabel>
                      <div className="grid grid-cols-2 gap-1.5">
                        <BigButton label="Keep playing" onClick={() => setEnding(false)} fill="var(--block)" ink="var(--ink)" />
                        <BigButton label="End game" onClick={() => { setEnding(false); actions.end() }} fill="#17151A" ink="#FFFFFF" />
                      </div>
                    </div>
                  ) : (
                    <BigButton label="End game" onClick={() => setEnding(true)} fill="#17151A" ink="#FFFFFF" />
                  )}
                </div>
              )
            )}

            {goals.length > 0 && (
              <div className="flex flex-col gap-1.5">
                {goals.map((g) => editing === g.id ? (
                  <GoalLogger
                    key={g.id}
                    squad={squad}
                    onCancel={() => setEditing(null)}
                    onLog={(goal) => { actions.editGoal(g.id, goal); setEditing(null) }}
                  />
                ) : (
                  <div
                    key={g.id}
                    onClick={admin && store.goalIsOurs(g, match) ? () => setEditing(g.id) : undefined}
                    className={`flex h-14 items-center gap-3 bg-block ${admin && store.goalIsOurs(g, match) ? 'cursor-pointer' : ''}`}
                  >
                    <span
                      className="flex h-14 w-[52px] shrink-0 items-center justify-center"
                      style={goalMark(g)}
                    >
                      <BallIcon size={19} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span
                        className="display truncate text-ink"
                        style={{ fontSize: fitted(store.goalLabel(g, match), 18, 22) }}
                      >
                        {store.goalLabel(g, match)}
                      </span>
                      {g.assistantId !== null && <BlockLabel size={10}>{store.player(g.assistantId)?.name}</BlockLabel>}
                    </span>
                    {live && admin && (
                      <button onClick={(e) => { e.stopPropagation(); actions.removeGoal(g.id) }} className="flex h-14 w-12 items-center justify-center text-subtle">
                        <svg width="12" height="12" viewBox="0 0 12 12">
                          <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {played && goals.length === 0 && (
              <span className="display text-subtle" style={{ fontSize: 20 }}>None logged</span>
            )}

            {played && admin && <button onClick={actions.reopen} className="flex h-11 items-center"><BlockLabel>Reopen the game</BlockLabel></button>}
          </section>
          )}

          {played ? (
            <section className="flex flex-col gap-3">
              <SectionTitle>Team sheet</SectionTitle>
              <div className="flex flex-col gap-2">
                {xi.length > 0 ? (
                  <LineupPicker match={match} store={store} squad={squad} editable={false} onSave={actions.setLineup} />
                ) : (
                  <span className="display text-subtle" style={{ fontSize: 20 }}>No lineup recorded</span>
                )}
                {(bench.length + outs.length > 0 || addSub) && (
                  <div className="flex flex-col gap-1.5">
                    <BlockLabel size={10}>Bench</BlockLabel>
                    <NameCards
                      players={[...bench, ...outs]}
                      subs={seasonSubs}
                      outs={new Set(outs.map((p) => p.id))}
                      onPick={picksTeam ? setAnswering : undefined}
                      onAdd={addSub}
                    />
                  </div>
                )}
              </div>
            </section>
          ) : (
            <>
              <section className="flex flex-col gap-3">
                <SectionTitle>{season && season.playersOnField !== 11 ? `Starting ${season.playersOnField}` : 'Starting XI'}</SectionTitle>
                <LineupPicker
                  match={match}
                  store={store}
                  squad={squad}
                  editable={picksTeam}
                  onSave={actions.setLineup}
                  onPlayer={picksTeam ? setAnswering : undefined}
                  onAddSub={addSub}
                />
              </section>

              {me && (
                <section className="flex flex-col gap-3">
                  <SectionTitle>Who is in</SectionTitle>
                  <RsvpButtons chosen={store.myRsvp(match, me.playerId)} onPick={actions.rsvp} />
                </section>
              )}
            </>
          )}

        </>
      ) : (
        <section className="flex flex-col gap-1.5">
          <SectionTitle>Goals</SectionTitle>
          <p className="bg-block p-3.5 text-subtle" style={{ fontSize: 14 }}>
            Not our match. The score is all we keep.
          </p>
        </section>
      )}

      {addingSub && (
        <SubSheet
          subs={unseenSubs}
          onPick={(p) => { setAddingSub(false); setAnswering(p) }}
          onClose={() => setAddingSub(false)}
        />
      )}

      {answering && (
        <AnswerSheet
          player={answering}
          chosen={store.myRsvp(match, answering.id)}
          onPick={(answer) => actions.rsvpFor(answering.id, answer)}
          onClose={() => setAnswering(null)}
        />
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle>Details</SectionTitle>
        <div className="flex flex-col gap-1.5">
          {[
            ['Pitch', match.venue || 'Not set'],
            ['Stage', stageLabel(match.stage)],
            ['Status', match.status],
          ].map(([label, value]) => (
            <div key={label} className="flex h-12 items-center justify-between bg-block px-3.5">
              <BlockLabel>{label}</BlockLabel>
              <span className="label text-ink" style={{ fontSize: 11 }}>{value}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
