import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import DashboardHome from '../components/parent/DashboardHome'
import ApprovalQueue from '../components/parent/ApprovalQueue'
import DutyManager from '../components/parent/DutyManager'
import RewardManager from '../components/parent/RewardManager'
import PlayRuleManager from '../components/parent/PlayRuleManager'
import ActivityLog from '../components/parent/ActivityLog'
import RedeemedRewards from '../components/parent/RedeemedRewards'
import ChildAccounts from '../components/parent/ChildAccounts'
import AccountSettings from '../components/parent/AccountSettings'
import familyIcon from '../assets/brand/familyIcon.png'
import ThemeModeToggle from '../components/common/ThemeModeToggle'
import {
  LogOut, CheckCircle, ListTodo, Gift, ScrollText,
  ShoppingBag, Users, RotateCcw, LayoutDashboard, Settings, Shield
} from 'lucide-react'

// Re-skinned to the Command (dark) theme via tokens (§2.6 issue #1).
const page = { background: 'var(--color-bg-page)' }
const card = { background: 'var(--color-bg-card)', border: '1px solid var(--color-accent-soft)' }
const sidebar = { background: 'var(--color-bg-card)', borderInlineEnd: '1px solid var(--color-accent-soft)' }
const muted = { color: 'var(--color-text-muted)' }
const body = { color: 'var(--color-text-body)' }
const primary = { color: 'var(--color-text-primary)' }
const accent = { color: 'var(--color-accent)' }

export default function ParentDashboard() {
  const {
    loading, children, pendingApprovals, resetTasks,
    pendingPlaycardUses, pendingRepairs,
  } = useApp()
  const { logout: signOut } = useAuth()
  const { t } = useLang()
  const [activeTab, setActiveTab] = useState('home')
  const [resetChild, setResetChild] = useState(null)
  const navigate = useNavigate()

  const approvalsCount = pendingApprovals.length + pendingPlaycardUses.length + pendingRepairs.length

  const TABS = [
    { id: 'home', label: t('parent.home'), icon: LayoutDashboard },
    { id: 'approvals', label: t('parent.approvals'), icon: CheckCircle },
    { id: 'duties', label: t('parent.duties'), icon: ListTodo },
    { id: 'rewards', label: t('parent.rewards'), icon: Gift },
    { id: 'playrules', label: t('parent.playrules'), icon: Shield },
    { id: 'redeemed', label: t('parent.purchased'), icon: ShoppingBag },
    { id: 'log', label: t('parent.activity'), icon: ScrollText },
    { id: 'kids', label: t('parent.kids'), icon: Users },
    { id: 'settings', label: t('parent.settings'), icon: Settings },
  ]

  // A parent who's already logged in (email + password) goes straight to the
  // dashboard — no separate PIN re-entry step in front of it.

  // Post-auth skeleton (§2.5)
  if (loading) {
    return (
      <div data-theme="command" className="min-h-screen p-4 md:p-8 theme-parent" style={page}>
        <div className="max-w-5xl mx-auto animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {[0, 1].map(i => <div key={i} className="h-24 rounded-2xl" style={{ background: 'var(--color-bg-card-elev)' }} />)}
          </div>
          <div className="h-[500px] rounded-2xl" style={{ background: 'var(--color-bg-card-elev)' }} />
        </div>
      </div>
    )
  }

  return (
    <div data-theme="command" className="flex h-screen theme-parent overflow-hidden" style={page}>
      {/* Sidebar */}
      <aside className="w-64 flex flex-col z-20 hidden md:flex" style={sidebar}>
        <div className="p-6 flex items-center gap-3" style={{ borderBottom: '1px solid var(--color-accent-soft)' }}>
          <img src={familyIcon} alt="" className="w-10 h-10 object-contain flex-shrink-0" />
          <div>
            <h1 className="font-bold tracking-tight" style={primary}>{t('parent.title')}</h1>
            <p className="text-xs font-medium" style={muted}>{t('parent.commandCenter')}</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {TABS.map(tab => {
            const Icon = tab.icon
            const hasBadge = tab.id === 'approvals' && approvalsCount > 0
            const isActive = activeTab === tab.id
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all"
                style={{
                  background: isActive ? 'var(--color-accent-soft)' : 'transparent',
                  color: isActive ? 'var(--color-accent)' : 'var(--color-text-body)',
                  boxShadow: isActive ? 'inset 0 0 0 1px var(--color-accent)' : 'none',
                }}>
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" style={isActive ? accent : muted} />
                  {tab.label}
                </div>
                {hasBadge && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold"
                    style={{ background: 'var(--color-danger)', color: '#fff' }}>
                    {approvalsCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="p-4 space-y-2" style={{ borderTop: '1px solid var(--color-accent-soft)' }}>
          <div className="flex items-center justify-between px-2">
            <span className="text-xs uppercase tracking-wider" style={muted}>{t('parent.title')}</span>
            <ThemeModeToggle />
          </div>
          <button onClick={() => { signOut(); navigate('/login') }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors hover:bg-[rgba(248,113,113,0.12)]"
            style={{ color: 'var(--color-danger)' }}>
            <LogOut className="w-5 h-5" />
            {t('app.signOut')}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Mobile header — the sidebar's sign-out button is hidden here
            (md:hidden on the sidebar), so this is the only way to sign out
            on mobile without it. */}
        <header className="md:hidden p-4 flex items-center justify-between z-20"
          style={{ background: 'var(--color-bg-card)', borderBottom: '1px solid var(--color-accent-soft)' }}>
          <h1 className="font-bold" style={primary}>{t('parent.title')}</h1>
          <div className="flex items-center gap-2">
            <ThemeModeToggle />
            <button onClick={() => { signOut(); navigate('/login') }}
              aria-label={t('app.signOut')} title={t('app.signOut')}
              className="w-10 h-10 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
              style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-danger)', border: '1px solid var(--color-accent-soft)' }}>
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-5xl mx-auto">

            {/* Mobile tab scroller */}
            <div className="md:hidden flex gap-2 overflow-x-auto pb-4 mb-4 scrollbar-hide">
              {TABS.map(tab => {
                const active = activeTab === tab.id
                return (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap border transition-all flex-shrink-0"
                    style={{
                      background: active ? 'var(--color-accent)' : 'var(--color-bg-card)',
                      color: active ? 'var(--color-bg-page)' : 'var(--color-text-body)',
                      borderColor: active ? 'var(--color-accent)' : 'var(--color-accent-soft)',
                    }}>
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                    {tab.id === 'approvals' && approvalsCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-xs"
                        style={{ background: 'var(--color-danger)', color: '#fff' }}>
                        {approvalsCount}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Active content panel */}
            <div className="rounded-2xl p-6 min-h-[500px]" style={{ ...card, boxShadow: 'var(--shadow-1)' }}>
              <div className="mb-6 pb-4 flex items-center justify-between"
                style={{ borderBottom: '1px solid var(--color-accent-soft)' }}>
                <h2 className="text-xl font-bold flex items-center gap-2" style={primary}>
                  {React.createElement(TABS.find(t => t.id === activeTab)?.icon || ListTodo, { className: 'w-6 h-6', style: accent })}
                  {TABS.find(t => t.id === activeTab)?.label}
                </h2>
              </div>
              <div className="animate-slide-up">
                {activeTab === 'home' && <DashboardHome onReset={setResetChild} />}
                {activeTab === 'approvals' && <ApprovalQueue />}
                {activeTab === 'duties' && <DutyManager />}
                {activeTab === 'rewards' && <RewardManager />}
                {activeTab === 'playrules' && <PlayRuleManager />}
                {activeTab === 'redeemed' && <RedeemedRewards />}
                {activeTab === 'log' && <ActivityLog />}
                {activeTab === 'kids' && <ChildAccounts />}
                {activeTab === 'settings' && <AccountSettings />}
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Reset confirm modal */}
      {resetChild && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setResetChild(null)}>
          <div className="rounded-2xl p-6 w-full max-w-sm" style={{ ...card, boxShadow: 'var(--shadow-3)' }}
            onClick={e => e.stopPropagation()}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
              style={{ background: 'rgba(248,113,113,0.15)' }}>
              <RotateCcw className="w-6 h-6" style={{ color: 'var(--color-danger)' }} />
            </div>
            <h3 className="text-lg font-bold text-center mb-1" style={primary}>{t('parent.resetTasks')}</h3>
            <p className="text-sm text-center mb-5" style={muted}>
              {t('parent.resetConfirmName', { name: resetChild.name })}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setResetChild(null)}
                className="flex-1 py-2.5 rounded-xl font-semibold"
                style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)' }}>
                {t('shop.cancel')}
              </button>
              <button onClick={() => { resetTasks(resetChild.id); setResetChild(null) }}
                className="flex-1 py-2.5 rounded-xl font-bold"
                style={{ background: 'var(--color-danger)', color: '#fff' }}>
                {t('parent.resetTasks')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
