import React, { useEffect, useMemo, useState } from 'react'
import { Bell, ChevronRight, RotateCcw } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { Coin } from '../common/Currency'
import ChildAvatar from '../common/ChildAvatar'

const card = { background: 'var(--color-bg-card)', border: '1px solid var(--color-accent-soft)', boxShadow: 'var(--shadow-1)' }
const muted = { color: 'var(--color-text-muted)' }
const primary = { color: 'var(--color-text-primary)' }
const tile = { background: 'var(--color-bg-card-elev)' }

// The last 7 day buckets ending today, in ISO yyyy-mm-dd.
function last7Days() {
  const out = []
  const today = new Date(); today.setHours(0, 0, 0, 0)
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(today.getDate() - i)
    out.push({ key: d.toISOString().slice(0, 10), label: d.toLocaleDateString(undefined, { weekday: 'short' }) })
  }
  return out
}

export default function KidProgressCard({ child, onReset }) {
  const { activityLog, pendingApprovals, pendingPlaycardUses, approvePlaycardUse, denyPlaycardUse, getEarnedStats } = useApp()
  const { t } = useLang()
  const days = useMemo(last7Days, [])
  const [monthly, setMonthly] = useState([])
  const [showRequests, setShowRequests] = useState(false)
  const requests = pendingPlaycardUses.filter(r => r.child_name === child.name)

  // Monthly totals come from the server-side aggregation, not the capped
  // client-side activityLog, so they stay accurate for a busy family.
  useEffect(() => {
    let cancelled = false
    getEarnedStats(child.id, { unit: 'month', limit: 6 }).then(({ periods }) => {
      if (!cancelled) setMonthly(periods)
    })
    return () => { cancelled = true }
  }, [child.id, getEarnedStats])

  const { dayTotals, quests } = useMemo(() => {
    const byDay = Object.fromEntries(days.map(d => [d.key, 0]))
    let count = 0
    for (const e of activityLog) {
      if (e.type !== 'task_approved' || e.child_name !== child.name) continue
      const key = new Date(e.created_at).toISOString().slice(0, 10)
      if (byDay[key] === undefined) continue
      byDay[key] += e.details?.coinsAwarded || 0
      count += 1
    }
    return { dayTotals: days.map(d => byDay[d.key]), quests: count }
  }, [activityLog, child.name, days])

  const pending = useMemo(
    () => pendingApprovals.filter(a => a.child_name === child.name).length,
    [pendingApprovals, child.name],
  )

  const weekSum = dayTotals.reduce((a, b) => a + b, 0)
  const weekMax = Math.max(1, ...dayTotals)
  const monthMax = Math.max(1, ...monthly.flatMap(p => [p.earned, p.deducted || 0]))

  return (
    <div className="rounded-2xl p-5" style={card}>
      <div className="flex items-center gap-4">
        <details className="group flex-1 min-w-0" open>
          <summary className="flex items-center gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0" style={tile}>
              <ChildAvatar avatar={child.avatar} size={56} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-lg" style={primary}>{child.name}</h3>
              <div className="flex items-center gap-2 mt-1">
                <div className="px-2 py-1 rounded-md flex items-center gap-1"
                  style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
                  <Coin size={16} />
                  <span className="text-xs font-bold">{child.coins}</span>
                </div>
                <span className="text-xs font-medium" style={muted}>{t('parent.total')}: {child.totalEarned}</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 flex-shrink-0 transition-transform group-open:rotate-90" style={muted} />
          </summary>

          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl p-2" style={tile}>
                <p className="text-[9px] font-bold uppercase tracking-normal" style={muted}>{t('home.kpiCoins')}</p>
                <p className="font-bold tabular-nums inline-flex items-center gap-1 mt-1" style={primary}>{weekSum}<Coin size={16} /></p>
              </div>
              <div className="rounded-xl p-2" style={tile}>
                <p className="text-[9px] font-bold uppercase tracking-normal" style={muted}>{t('home.kpiQuests')}</p>
                <p className="font-bold tabular-nums mt-1" style={primary}>{quests}</p>
              </div>
              <div className="rounded-xl p-2" style={tile}>
                <p className="text-[9px] font-bold uppercase tracking-normal" style={muted}>{t('home.kpiPending')}</p>
                <p className="font-bold tabular-nums mt-1" style={pending ? { color: 'var(--color-accent-text)' } : primary}>{pending}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider mb-2" style={muted}>{t('home.thisWeek')}</p>
              <div className="flex items-end gap-2 h-20" role="img"
                aria-label={`${child.name} weekly earnings: ${dayTotals.join(', ')}`}>
                {days.map((d, i) => {
                  const n = dayTotals[i]
                  const h = Math.round((n / weekMax) * 56)
                  return (
                    <div key={d.key} className="flex-1 flex flex-col items-center min-w-0">
                      <div className="text-[11px] font-bold mb-0.5 tabular-nums inline-flex items-center gap-0.5" style={muted}>
                        {n}<Coin size={12} />
                      </div>
                      <div className="w-full rounded-t transition-all"
                        style={{
                          height: `${Math.max(2, h)}px`,
                          background: n > 0 ? 'var(--color-accent)' : 'var(--color-bg-card-elev)',
                          opacity: n > 0 ? 1 : 0.6,
                        }} />
                      <div className="text-xs mt-1" style={muted}>{d.label}</div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider mb-2" style={muted}>{t('home.thisMonth')}</p>
              <div className="flex items-end gap-2 h-28" role="img"
                aria-label={`${child.name} monthly: ${monthly.map(p => `+${p.earned}/-${p.deducted || 0}`).join(', ')}`}>
                {monthly.map(p => {
                  const added = p.earned, removed = p.deducted || 0
                  const addedH = Math.round((added / monthMax) * 72)
                  const removedH = Math.round((removed / monthMax) * 72)
                  const label = new Date(p.start).toLocaleDateString('de-DE', { month: 'short' })
                  return (
                    <div key={p.start} className="flex-1 flex flex-col items-center min-w-0">
                      <div className="text-[10px] font-bold text-center leading-tight mb-1 tabular-nums">
                        <div style={{ color: 'var(--color-success)' }}>+{added}</div>
                        <div style={{ color: 'var(--color-danger)' }}>-{removed}</div>
                      </div>
                      <div className="w-full rounded-t overflow-hidden flex flex-col">
                        <div className="w-full" style={{ height: `${removedH}px`, background: 'var(--color-danger)' }} />
                        <div className="w-full" style={{ height: `${Math.max(2, addedH)}px`, background: 'var(--color-success)' }} />
                      </div>
                      <div className="text-xs mt-1.5" style={muted}>{label}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </details>

        <button type="button" onClick={() => setShowRequests(s => !s)} aria-label={t('parent.requestsBell')}
          aria-expanded={showRequests} title={t('parent.requestsBell')}
          className="relative p-3 rounded-xl flex-shrink-0"
          style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-muted)', border: '1px solid var(--color-accent-soft)' }}>
          <Bell className="w-5 h-5" />
          {requests.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full text-[11px] font-bold flex items-center justify-center"
              style={{ background: 'var(--color-danger)', color: '#fff' }}>{requests.length}</span>
          )}
        </button>
        {onReset && (
          <button type="button" onClick={onReset}
            className="p-3 rounded-xl transition-colors hover:bg-[rgba(248,113,113,0.15)] group flex-shrink-0"
            style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-muted)', border: '1px solid var(--color-accent-soft)' }}
            title={t('parent.resetTasks')}>
            <RotateCcw className="w-5 h-5 group-hover:-rotate-180 transition-transform duration-500" />
          </button>
        )}
      </div>

      {showRequests && (
        <div className="mt-4 rounded-xl p-3 space-y-3" style={tile}>
          <p className="text-xs font-bold uppercase tracking-wider" style={muted}>{t('parent.requestsTitle', { name: child.name })}</p>
          {requests.length === 0 && <p className="text-sm" style={muted}>{t('parent.requestsNone')}</p>}
          {requests.map(r => (
            <div key={r.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-sm truncate" style={primary}>{r.reward_name}</p>
                <p className="text-xs" style={muted}>{new Date(r.redeemed_at).toLocaleString('de-DE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                <button type="button" onClick={() => approvePlaycardUse(r.id)}
                  className="px-3 py-2 rounded-lg text-xs font-bold"
                  style={{ background: 'var(--color-accent)', color: 'var(--color-bg-page)' }}>
                  {t('approvals.approve')}
                </button>
                <button type="button" onClick={() => denyPlaycardUse(r.id)}
                  className="px-3 py-2 rounded-lg text-xs font-bold"
                  style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }}>
                  {t('approvals.reject')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
