import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { GamesTab, SeasonPicker, SquadTab, TableTab } from './components/Tabs'
import { MatchDetail } from './components/MatchDetail'
import { BallIcon, GroupIcon, ListIcon } from './components/Icons'
import { Store } from './lib/model'
import { applyAccent } from './lib/accent'
import { api, token, type Session } from './lib/api'
import { PinPad, type PinMode } from './components/PinPad'
import { PlayerDetail } from './components/PlayerDetail'
import { Settings } from './components/Settings'
import { AddSub } from './components/AddSub'
import { TeamDetail } from './components/TeamDetail'
import { Onboarding, onboarding } from './components/Onboarding'
import type { Season, Snapshot } from './lib/types'

type Tab = 'games' | 'table' | 'squad'

const TABS: { id: Tab; label: string; icon: ReactElement }[] = [
  { id: 'games', label: 'Games', icon: <BallIcon /> },
  { id: 'table', label: 'Table', icon: <ListIcon /> },
  { id: 'squad', label: 'Squad', icon: <GroupIcon /> },
]

export default function App() {
  const [snap, setSnap] = useState<Snapshot | null>(null)
  const [season, setSeason] = useState<Season | null>(null)
  const [tab, setTab] = useState<Tab>('games')
  const [openMatch, setOpenMatch] = useState<number | null>(null)
  const [openPlayer, setOpenPlayer] = useState<number | null>(null)
  const [openTeam, setOpenTeam] = useState<number | null>(null)
  const [me, setMe] = useState<Session | null>(null)
  const [pinFor, setPinFor] = useState<{ id: number; name: string; mode: PinMode } | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [addingSub, setAddingSub] = useState(false)
  const [intro, setIntro] = useState(() => !onboarding.seen() && !token.get())
  const closeIntro = () => { onboarding.done(); setIntro(false) }
  const scroller = useRef<HTMLElement>(null)

  const store = useMemo(() => (snap ? new Store(snap) : null), [snap])
  const accent = (store && season && store.ourTeam(season)?.colorHex) || 'F7B7C7'

  useEffect(() => {
    applyAccent(accent)
    const scheme = window.matchMedia('(prefers-color-scheme: dark)')
    const follow = () => applyAccent(accent)
    scheme.addEventListener('change', follow)
    return () => scheme.removeEventListener('change', follow)
  }, [accent])

  /// Anything opened on top starts at the top; only the games list keeps its own round.
  useEffect(() => {
    const opened = openMatch !== null || openPlayer !== null || openTeam !== null || showSettings
    if (opened || tab !== 'games') scroller.current?.scrollTo({ top: 0 })
  }, [tab, openMatch, openPlayer, openTeam, showSettings])

  useEffect(() => {
    api.snapshot().then((s) => { setSnap(s); setSeason(new Store(s).currentSeason) })
    if (token.get()) api.me().then(setMe).catch(() => token.clear())
  }, [])

  if (!store || !season) {
    return (
      <div className="flex h-full items-center justify-center">
        <span className="display text-subtle" style={{ fontSize: 40 }}>Footy</span>
      </div>
    )
  }

  const ours = store.ourTeam(store.currentSeason)?.name
  const picker = (
    <SeasonPicker seasons={store.seasons.filter((s) => store.ourTeam(s)?.name === ours)} value={season} onChange={setSeason} />
  )
  const detail = openMatch === null ? null : store.match(openMatch)
  const club = openTeam === null ? null : store.team(openTeam)
  const person = openPlayer === null ? null : store.player(openPlayer)

  const actions = (id: number) => {
    const after = async (call: Promise<unknown>) => { await call; setSnap(await api.snapshot()) }
    return {
      start: () => after(api.startMatch(id)),
      end: () => after(api.endMatch(id)),
      reopen: () => after(api.reopenMatch(id)),
      addGoal: (g: Parameters<typeof api.addGoal>[1]) => after(api.addGoal(id, g)),
      removeGoal: (eventId: number) => after(api.removeGoal(id, eventId)),
      editGoal: (eventId: number, goal: { scorerId: number | null; assistantId: number | null; ownGoal: boolean }) =>
        after(api.editGoal(id, eventId, goal)),
      rsvpFor: (playerId: number, status: 'in' | 'out' | 'maybe' | null) => after(api.rsvpFor(id, playerId, status)),
      rsvp: (status: 'in' | 'out' | 'maybe') => after(api.rsvp(id, status)),
      setLineup: (formation: string, starting: { playerId: number; slot: number }[]) =>
        after(api.setLineup(id, formation, starting)),
    }
  }

  return (
    <div className="mx-auto flex h-full max-w-[520px] flex-col">
      <main ref={scroller} className="flex-1 overflow-y-auto">
        {showSettings && me ? (
          <Settings
            name={me.name}
            admin={me.isAdmin}
            onBack={() => setShowSettings(false)}
            onSignOut={() => { token.clear(); setMe(null); setShowSettings(false) }}
            onChangePin={() => setPinFor({ id: me.playerId, name: me.name, mode: 'change' })}
            onSync={async () => {
              const { summary } = await api.syncSeason(season.id)
              setSnap(await api.snapshot())
              return summary
            }}
          />
        ) : person ? (
          <PlayerDetail
            player={person}
            store={store}
            season={season}
            me={me}
            onBack={() => setOpenPlayer(null)}
            onIdentify={setPinFor}
            onPositions={async (codes) => {
              await (me?.playerId === person.id ? api.setPositions(codes) : api.setPositionsFor(person.id, codes))
              setSnap(await api.snapshot())
            }}
            onSettings={() => setShowSettings(true)}
            onCaptain={async (captain, seasonId) => {
              await api.setCaptain(person.id, captain, seasonId)
              setSnap(await api.snapshot())
            }}
            onCountsAsWoman={async (counts) => {
              await api.setCountsAsWoman(person.id, counts)
              setSnap(await api.snapshot())
            }}
          />
        ) : club ? (
          <TeamDetail
            team={club}
            store={store}
            season={season}
            onBack={() => setOpenTeam(null)}
            onOpenMatch={(id) => { setOpenTeam(null); setOpenMatch(id) }}
            canEdit={!!me?.isAdmin && !!store.season(club.seasonId)?.isCurrent}
            onColor={async (hex) => {
              await api.setTeamColor(club.id, hex)
              setSnap(await api.snapshot())
            }}
          />
        ) : detail ? (
          <MatchDetail match={detail} store={store} me={me} onBack={() => setOpenMatch(null)} actions={actions(detail.id)} />
        ) : (
          <div key={tab} className="rise">
            {tab === 'games' && (
              <GamesTab
                store={store}
                season={season}
                picker={picker}
                me={me}
                onOpen={(m) => setOpenMatch(m.id)}
                onRsvp={(matchId, answer) => actions(matchId).rsvp(answer)}
                onClaim={() => setIntro(true)}
              />
            )}
            {tab === 'table' && <TableTab store={store} season={season} picker={picker} onOpenTeam={setOpenTeam} />}
            {tab === 'squad' && (
              <SquadTab
                store={store}
                season={season}
                picker={picker}
                me={me}
                onOpenPlayer={setOpenPlayer}
                onAddSub={() => setAddingSub(true)}
              />
            )}
          </div>
        )}
      </main>

      <nav
        className="fixed bottom-0 left-1/2 w-full max-w-[520px] -translate-x-1/2 bg-canvas pb-[env(safe-area-inset-bottom)]"
      >
        <div className="h-2.5 bg-pink" />
        <div className="flex justify-around">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setOpenMatch(null); setOpenPlayer(null); setOpenTeam(null); setShowSettings(false) }}
            className="flex flex-1 flex-col items-center gap-0.5 py-2.5"
            style={{ color: tab === t.id ? 'var(--ink)' : 'var(--subtle)' }}
          >
            {t.icon}
            <span className="label" style={{ fontSize: 10, letterSpacing: 0.8 }}>{t.label}</span>
          </button>
        ))}
        </div>
      </nav>

      {addingSub && season && (
        <AddSub
          available={store.notIn(season)}
          onCancel={() => setAddingSub(false)}
          onAdd={async (who) => {
            await api.addSub(season.id, who)
            setSnap(await api.snapshot())
            setAddingSub(false)
          }}
        />
      )}

      {intro && (
        <Onboarding
          store={store}
          season={store.currentSeason}
          onPick={setPinFor}
          onClose={closeIntro}
        />
      )}

      {pinFor && (
        <PinPad
          name={pinFor.name}
          mode={pinFor.mode}
          onCancel={() => setPinFor(null)}
          onSubmit={async ({ pin, current }) => {
            if (pinFor.mode === 'change') {
              await api.changePin(current!, pin)
            } else {
              const call = pinFor.mode === 'claim' ? api.claim : api.login
              const { token: t } = await call(pinFor.id, pin)
              token.set(t)
              setMe(await api.me())
              setSnap(await api.snapshot())
            }
            setPinFor(null)
            if (pinFor.mode !== 'change') closeIntro()
          }}
        />
      )}
    </div>
  )
}
