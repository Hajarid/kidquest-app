import React from 'react'
import { motion } from 'framer-motion'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { useThemeMode } from '../../context/ThemeModeContext'
import QuestCard from '../QuestCard'
import QuestDeck from './QuestDeck'
import EmptyState from '../EmptyState'
import WorldEmblem from '../common/WorldEmblem'
import ChildAvatar from '../common/ChildAvatar'
import { useCoinFlight } from '../common/CoinFlight'
import { isMuted, toggleMuted, sfx } from '../../lib/sound'
import { getQuestCardArt } from '../../data/questCardArt'
import pathBackground from '../../assets/progress/background.png'
import pathBackgroundDark from '../../assets/progress/backgroundDark.png'
import pathTree from '../../assets/progress/tree.png'
import pathFlag from '../../assets/progress/flag.png'

// Unified daily Quest Deck (LANTERN world engine + thesis spec §6-11). One
// component for every world — currency and emblem come in as props; the
// coin-flight ceremony fires from the tapped card. Groups Quest Cards into
// Essentials / Power-Ups / Kindness (not time-of-day) and leads with a
// "Today's Adventure" progress summary, matching the Quest Deck model.
const QUEST_CATEGORIES = [
  { id: 'essential', labelKey: 'quest.catEssential', icon: '🛡️' },
  { id: 'powerup', labelKey: 'quest.catPowerup', icon: '⚡' },
  { id: 'kindness', labelKey: 'quest.catKindness', icon: '💛' },
]

export default function TaskList({ childId, currency = 'coin', worldTheme = 'realm', avatar }) {
  const { getTodayTasks, assignDailyTasks, markTaskDone } = useApp()
  const { t } = useLang()
  const { mode } = useThemeMode()
  const fly = useCoinFlight()
  const [muted, setMutedState] = React.useState(() => isMuted())

  // Kid's own preference for how to work through today's quests — the
  // playful swipeable deck (pending only) or the compact full-day list
  // (every state, grouped by category). Persisted per child so it sticks.
  const viewKey = `kq-quest-view-${childId}`
  const [view, setView] = React.useState(() => {
    try { return localStorage.getItem(viewKey) || 'deck' } catch { return 'deck' }
  })
  const chooseView = (v) => {
    if (v === view) return
    sfx('tap')
    setView(v)
    try { localStorage.setItem(viewKey, v) } catch { /* ignore */ }
  }

  React.useEffect(() => { assignDailyTasks(childId) }, [childId, assignDailyTasks])

  const todayTasks = getTodayTasks(childId)
  const labels = { do: t('tasks.doIt'), waiting: t('tasks.waiting'), done: t('tasks.complete'), locked: t('map.locked') }

  const complete = (e, taskId, coins) => {
    const r = e.currentTarget.getBoundingClientRect()
    fly({ x: r.left + r.width / 2, y: r.top + r.height / 2, currency, count: Math.min(6, Math.max(3, Math.round((coins || 3) / 5))) })
    sfx('coin')
    markTaskDone(childId, taskId)
  }

  const emblemNode = <WorldEmblem theme={worldTheme} size={84} />

  if (todayTasks.length > 0 && todayTasks.every(tk => tk.status === 'approved')) {
    return <EmptyState tone="celebrate" iconNode={emblemNode} title={t('tasks.allDone')} body={t('tasks.allDoneHint')} />
  }
  if (todayTasks.length === 0) {
    return <EmptyState iconNode={emblemNode} title={t('tasks.noQuests')} body={t('tasks.noQuestsHint')} />
  }

  const played = todayTasks.filter(tk => tk.status === 'approved').length
  const total = todayTasks.length
  const pct = total ? Math.round((played / total) * 100) : 0

  return (
    <div className="space-y-5 max-w-md mx-auto">
      {/* View picker — the kid chooses between the playful swipeable deck
          (pending quests only) and the compact full-day list (every quest,
          every state, grouped by category). */}
      <div className="flex justify-center">
        <div className="inline-flex p-0.5 rounded-full gap-1" style={{ background: 'var(--color-bg-card-elev)' }}>
          {[{ id: 'deck', label: t('quest.viewDeck'), emoji: '🎴' }, { id: 'list', label: t('quest.viewList'), emoji: '📋' }].map(opt => (
            <button key={opt.id} type="button" onClick={() => chooseView(opt.id)}
              aria-pressed={view === opt.id}
              className="px-3 py-1 rounded-full font-display font-bold text-[11px] transition-transform duration-150 active:scale-95"
              style={{
                background: view === opt.id ? 'var(--btn-gradient)' : 'transparent',
                color: view === opt.id ? 'var(--btn-gradient-text)' : 'var(--color-text-muted)',
                boxShadow: view === opt.id ? 'var(--btn-gradient-inset)' : 'none',
              }}>
              {opt.emoji} {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quest Deck — the hero interaction (spec §6-11): swipe to browse, tap
          "Geschafft!" to turn a quest in. Holds every quest for today, not
          just pending ones — a played card stays in the stack (dimmed +
          stamped) instead of vanishing, and the deck auto-advances to the
          next pending one. todayTasks is guaranteed non-empty and not fully
          approved here (see the early returns above). */}
      {view === 'deck' && <QuestDeck tasks={todayTasks} childId={childId} currency={currency} />}

      {/* Today's Adventure — the primary daily progress indicator (spec §11.2).
          The illustrated sky/hill backdrop is a fixed-per-mode (day/night)
          image, so every text/track color on this card is a hardcoded tone
          tuned to sit on it, rather than the usual light/dark tokens. */}
      <div className="rounded-2xl p-4" style={{
        backgroundImage: `url(${mode === 'dark' ? pathBackgroundDark : pathBackground})`,
        backgroundSize: 'cover', backgroundPosition: 'center',
        border: mode === 'dark' ? '1px solid rgba(130,150,255,0.18)' : '1px solid var(--surface-line)',
        boxShadow: mode === 'dark' ? '0 10px 30px rgba(0,0,0,0.45)' : 'none',
        overflow: 'hidden',
      }}>
        <div className="flex items-center justify-between mb-1">
          <span className="font-display font-bold text-sm" style={{ color: mode === 'dark' ? '#F3EEFF' : '#2B2410' }}>{t('quest.todaysAdventure')}</span>
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-xs tabular-nums" style={{ color: mode === 'dark' ? '#6EE7A8' : '#1E8449' }}>
              {t('quest.playedOfTotal', { played, total })}
            </span>
            <button type="button" aria-label={t('quest.toggleSound')}
              onClick={() => setMutedState(toggleMuted())}
              className="text-sm leading-none px-1.5 py-1 rounded-full"
              style={{ background: mode === 'dark' ? 'rgba(16,19,31,0.55)' : 'rgba(255,255,255,0.7)' }}>
              {muted ? '🔇' : '🔊'}
            </button>
          </div>
        </div>
        {/* Segmented trail — one pill per quest today, filled as they're
            approved — with the child's own avatar riding along it as a
            "you are here" marker. Bookended by illustrated start/goal
            markers so it reads as a path across the scene, not just a bar.
            Dark mode: incomplete segments read as translucent moonlight
            blue instead of the light-mode's beige-ish white, and completed
            ones get a soft green/teal glow instead of a flat fill. */}
        <div className="flex items-center gap-2 pt-3 pb-1">
          <img src={pathTree} alt="" className="w-8 h-8 flex-shrink-0" style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.25))' }} />
          <div className="relative flex-1">
            <div className="flex gap-1">
              {Array.from({ length: total }).map((_, i) => {
                const complete = i < played
                const background = complete
                  ? (mode === 'dark' ? 'linear-gradient(180deg, #7FF0C4, #34D399)' : '#3FAF56')
                  : (mode === 'dark' ? 'rgba(148,163,255,0.28)' : 'rgba(255,255,255,0.55)')
                const boxShadow = mode === 'dark'
                  ? (complete ? '0 0 10px rgba(52,211,153,0.55)' : 'inset 0 0 0 1px rgba(255,255,255,0.08)')
                  : '0 1px 2px rgba(0,0,0,0.15)'
                return <div key={i} className="flex-1 h-3 rounded-full" style={{ background, boxShadow }} />
              })}
            </div>
            {played > 0 && (
              <div className="absolute" aria-hidden="true"
                style={{
                  top: '50%', left: `${Math.min(96, Math.max(4, pct))}%`,
                  transform: 'translate(-50%, -50%)', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.25))',
                }}>
                <ChildAvatar avatar={avatar} size={28} />
              </div>
            )}
          </div>
          <img src={pathFlag} alt="" className="w-8 h-8 flex-shrink-0" style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.25))' }} />
        </div>
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs font-bold" style={{ color: mode === 'dark' ? '#6EE7A8' : '#1E8449' }}>
            {played > 0 ? t('quest.doneCount', { n: played }) : ''}
          </p>
          <p className="text-xs font-medium" style={{ color: mode === 'dark' ? 'rgba(243,238,255,0.75)' : 'rgba(43,36,16,0.75)' }}>
            {t('quest.remainingCount', { n: total - played })}
          </p>
        </div>
      </div>

      {view === 'list' && QUEST_CATEGORIES.map(cat => {
        const catTasks = todayTasks.filter(task => (task.quest_category || 'essential') === cat.id)
        if (catTasks.length === 0) return null
        return (
          <div key={cat.id}>
            <div className="flex items-center gap-2 mb-2.5 px-1">
              <span className="text-lg">{cat.icon}</span>
              <h3 className="font-display font-bold text-sm tracking-wide" style={{ color: 'var(--color-accent-text)' }}>
                {t(cat.labelKey)}
              </h3>
              <span className="flex-1 h-px" style={{ background: 'linear-gradient(to right, var(--color-accent-soft), transparent)' }} />
            </div>
            <div className="space-y-2.5">
              {catTasks.map((task, i) => (
                <motion.div key={task.id}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, type: 'spring', stiffness: 300, damping: 26 }}>
                  <QuestCard
                    icon={task.icon}
                    art={getQuestCardArt(task.name)}
                    title={task.name}
                    value={task.coins}
                    status={task.status}
                    currency={currency}
                    category={task.quest_category}
                    onActivate={(e) => complete(e, task.id, task.coins)}
                    labels={labels}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
