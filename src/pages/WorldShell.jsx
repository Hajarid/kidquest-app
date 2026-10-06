import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, Map, Swords, Gift, LogOut, Shield } from 'lucide-react'
import PlayRules from '../components/world/PlayRules'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import { resolveTheme } from '../data/themes'
import TaskList from '../components/world/TaskList'
import WorldMap from '../components/world/WorldMap'
import RewardShop from '../components/RewardShop'
import ScoreBadge from '../components/ScoreBadge'
import CelebrationModal from '../components/common/CelebrationModal'
import ResetTimer from '../components/common/ResetTimer'
import ThemeModeToggle from '../components/common/ThemeModeToggle'
import MakeItRightModal, { MakeItRightBanner } from '../components/common/MakeItRight'
import ChildAvatar from '../components/common/ChildAvatar'
import ChildProfilePanel from '../components/common/ChildProfilePanel'
import { sfx } from '../lib/sound'

// Unified, fully token-driven kid world (LANTERN world engine). ONE page for
// every theme — the palette, font and currency all resolve from tokens via the
// data-theme on the root, so Realm, Sky, Reef, Meadow render natively without a
// per-theme page. Replaces BoyAdventureMap + GirlStarPalace.
export default function WorldShell({ child }) {
  const { rewards, redeemReward, confirmReward, getTodayTasks, redemptions, activeRepair, refreshActiveRepair, getEarnedStats, ruleUnread } = useApp()
  const { isChild, logout } = useAuth()
  const { t } = useLang()
  const navigate = useNavigate()
  const [view, setView] = useState('quests') // quests | map | rewards
  const [celebration, setCelebration] = useState(null)
  const [repairOpen, setRepairOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [rulesSection, setRulesSection] = useState('rules')
  const [monthlyStats, setMonthlyStats] = useState(null)

  // A repair can resolve server-side (parent approves elsewhere) with no
  // live push — re-check whenever the child re-enters their world.
  // The PlayRules refresh reports recovery errors without blocking the world.
  React.useEffect(() => { refreshActiveRepair().catch(() => {}) }, [refreshActiveRepair])

  // The Karte tracks coins earned THIS month (not lifetime total_earned —
  // that's still what gates the reward shop, untouched below). Current month
  // + 6 prior for the "past months" trophy strip.
  React.useEffect(() => {
    if (!child) return
    getEarnedStats(child.id, { unit: 'month', limit: 7 }).then(setMonthlyStats)
  }, [child, getEarnedStats])

  if (!child) return null
  const theme = resolveTheme(child.theme)

  const handleRedeem = async (rewardId) => {
    const reward = rewards.find(r => r.id === rewardId)
    if (!reward) return
    const status = await redeemReward(child.id, rewardId)
    if (status === 'waiting') {
      sfx('coin')
      setCelebration({ message: t('shop.waitingForParent'), subMessage: reward.name })
    }
  }

  const todayEarned = getTodayTasks(child.id)
    .filter(tk => tk.status === 'approved')
    .reduce((sum, tk) => sum + (tk.coins || 0), 0)

  const tabs = [
    { id: 'quests', label: t('boy.quests'), icon: Swords },
    { id: 'map', label: t(theme.worldLabelKey), icon: Map },
    { id: 'rewards', label: t('boy.shop'), icon: Gift },
    { id: 'playrules', label: 'Spielregeln', icon: Shield },
  ]

  return (
    <div data-theme={theme.tokenTheme} className="min-h-screen"
      style={{ background: 'var(--color-bg-page)', color: 'var(--color-text-body)' }}>
      {celebration && (
        <CelebrationModal show theme={theme.key} message={celebration.message}
          subMessage={celebration.subMessage} onClose={() => setCelebration(null)} />
      )}
      <MakeItRightModal show={repairOpen} onClose={() => setRepairOpen(false)} />
      <ChildProfilePanel show={profileOpen} child={child} currency={theme.currency} onClose={() => setProfileOpen(false)} />

      {/* Header */}
      <header className="sticky top-0 z-20 backdrop-blur-sm"
        style={{ background: 'color-mix(in srgb, var(--color-bg-chrome) 92%, transparent)', borderBottom: '1px solid var(--surface-line)' }}>
        <div className="max-w-lg mx-auto px-3 py-2.5 flex items-center justify-between gap-2">
          <button
            onClick={() => { sfx('tap'); if (isChild) { logout(); navigate('/login') } else navigate('/parent') }}
            className={`w-10 h-10 rounded-2xl grid place-items-center transition-colors btn-glow-tap ${isChild ? 'kid-exit-btn' : ''}`}
            style={!isChild ? { background: 'var(--color-bg-card-elev)' } : undefined}
            aria-label={isChild ? t('app.signOut') : t('home.parentDashboard')}>
            {isChild ? <LogOut className="w-5 h-5" /> : <Home className="w-5 h-5" style={{ color: 'var(--color-text-body)' }} />}
          </button>

          <button type="button" onClick={() => { sfx('tap'); setProfileOpen(true) }}
            aria-label={t('profile.open', { name: child.name })}
            className="flex items-center gap-2 min-w-0 rounded-2xl px-1.5 -mx-1.5 btn-glow-tap">
            {child.avatar ? <ChildAvatar avatar={child.avatar} size={28} /> : <span className="text-xl">{theme.avatar}</span>}
            <span className={`font-bold truncate realm-glow ${theme.nameFontClass}`} style={{ color: 'var(--color-text-primary)' }}>
              {child.name}
            </span>
          </button>

          <div className="flex items-center gap-2">
            {todayEarned > 0 && (
              <span className="rounded-full px-2 py-0.5 text-xs font-bold tabular-nums"
                style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}>
                +{todayEarned}
              </span>
            )}
            <ScoreBadge variant={theme.currency} value={child.coins} size="sm" />
            <ScoreBadge variant="heart" value={child.hearts} size="sm" />
            <ThemeModeToggle />
          </div>
        </div>
      </header>

      {/* Content — bottom padding clears the fixed tab bar below */}
      <div className="max-w-lg mx-auto px-3 py-5" style={{ paddingBottom: 'calc(88px + env(safe-area-inset-bottom))' }}>
        {view === 'playrules' && <PlayRules section={rulesSection} onSection={setRulesSection} onRepair={() => setRepairOpen(true)} />}
        {view === 'quests' && (
          <div>
            <SectionTitle title={t('boy.todayQuests')} />
            <div className="max-w-md mx-auto"><MakeItRightBanner onOpen={() => setRepairOpen(true)} /></div>
            <TaskList childId={child.id} currency={theme.currency} worldTheme={theme.tokenTheme} avatar={child.avatar || theme.avatar} />
            <div className="mt-5 max-w-md mx-auto"><ResetTimer /></div>
          </div>
        )}
        {view === 'map' && (() => {
          const periods = monthlyStats?.periods || []
          const monthlyEarned = periods[periods.length - 1]?.earned || 0
          const monthHistory = periods.slice(0, -1)
          return (
            <div>
              <SectionTitle title={t(theme.worldLabelKey)} />
              <WorldMap milestones={theme.milestones} monthlyEarned={monthlyEarned} monthHistory={monthHistory}
                currency={theme.currency} avatar={child.avatar || theme.avatar} />
            </div>
          )
        })()}
        {view === 'rewards' && (
          <div>
            <SectionTitle title={t('boy.rewardShop')} />
            <div className="max-w-md mx-auto">
              <RewardShop rewards={rewards} balance={child.coins} currency={theme.currency}
                childId={child.id} getLabel={t('boy.get')} onRedeem={handleRedeem}
                onReceive={(redemptionId) => confirmReward(redemptionId, child.id)}
                redemptions={redemptions.filter(r => r.child_id === child.id).slice(0, 5)}
                openRedemptions={redemptions.filter(r => r.child_id === child.id && (r.status === 'waiting' || r.status === 'approved'))} />
            </div>
          </div>
        )}
      </div>

      {/* Bottom tab bar — mobile-first: thumb-reachable, fixed to the viewport
          edge, full width. Replaces the old top tab row. */}
      <nav className="fixed inset-x-0 bottom-0 z-30"
        style={{
          background: 'color-mix(in srgb, var(--color-bg-chrome) 96%, transparent)',
          borderTop: '1px solid var(--surface-line)',
          backdropFilter: 'blur(8px)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}>
        <div className="max-w-lg mx-auto flex">
          {tabs.map(tab => {
            const Icon = tab.icon
            const active = view === tab.id
            return (
              <button key={tab.id} aria-current={active ? 'page' : undefined} aria-label={tab.id === 'playrules' && ruleUnread > 0 ? `PlayRules, ${ruleUnread} ungelesene Mitteilungen` : tab.label} onClick={() => { if (!active) sfx('tap'); setView(tab.id) }}
                className="relative flex-1 py-2.5 flex flex-col items-center gap-1 transition-transform duration-150 hover:scale-105 active:scale-90">
                {active && <motion.span layoutId="worldTab" className="absolute top-0 inset-x-3 h-1 rounded-full"
                  style={{ background: 'var(--color-accent)' }} />}
                <Icon className="w-5 h-5 transition-colors"
                  style={{ color: active ? 'var(--color-accent-text)' : 'var(--color-text-muted)' }} />
                {tab.id === 'playrules' && ruleUnread > 0 && <span className="absolute top-1 end-3 px-1.5 rounded-full text-xs font-bold" style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}>{ruleUnread > 99 ? '99+' : ruleUnread}</span>}
                <span className="font-display font-semibold text-xs transition-colors"
                  style={{ color: active ? 'var(--color-accent-text)' : 'var(--color-text-muted)' }}>
                  {tab.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

function SectionTitle({ title, sub }) {
  return (
    <div className="text-center mb-5">
      <h2 className="font-display font-bold text-2xl realm-glow" style={{ color: 'var(--color-text-primary)' }}>{title}</h2>
      {sub && <p className="font-display text-xs mt-1.5" style={{ color: 'var(--color-text-muted)' }}>{sub}</p>}
    </div>
  )
}
