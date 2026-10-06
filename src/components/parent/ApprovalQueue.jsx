import React, { useState, useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { Check, X, Clock, Gift, HeartHandshake } from 'lucide-react'
import { Coin, HeartCoin } from '../common/Currency'
import DutyIcon from '../common/DutyIcon'

const muted   = { color: 'var(--color-text-muted)' }
const primary = { color: 'var(--color-text-primary)' }

// One fast queue for everything a parent needs to say yes/no to (thesis spec
// §"Approvals — Quest completions, PlayCard use, and Make It Right"): each
// item is normalized to {kind, id, title, sub, icon, onApprove, onDeny}.
export default function ApprovalQueue() {
  const {
    pendingApprovals, approveTask, rejectTask,
    pendingPlaycardUses, approvePlaycardUse, denyPlaycardUse,
    pendingRepairs, approveRepair, denyRepair,
  } = useApp()
  const { t } = useLang()
  const [selected, setSelected] = useState(new Set())
  const [rejecting, setRejecting] = useState(null) // { id, duty_name }
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const items = useMemo(() => {
    const quests = pendingApprovals.map(a => ({
      kind: 'quest', key: `quest-${a.id}`, raw: a,
      icon: a.icon, title: a.duty_name, child: a.child_name, at: a.completed_at,
      kindLabel: t('approvals.kindQuest'), coins: a.coins, hearts: a.hearts || 0, category: a.quest_category,
    }))
    const playcards = pendingPlaycardUses.map(r => ({
      kind: 'playcard', key: `playcard-${r.id}`, raw: r,
      icon: null, title: r.reward_name, child: r.child_name, at: r.redeemed_at,
      kindLabel: t('approvals.kindPlaycard'), cost: r.cost,
    }))
    const repairs = pendingRepairs.map(r => ({
      kind: 'repair', key: `repair-${r.id}`, raw: r,
      icon: null, title: r.rule_title, child: r.child_name, at: r.created_at,
      kindLabel: t('approvals.kindRepair'), chosenLabel: r.chosen_label,
    }))
    return [...quests, ...playcards, ...repairs].sort((a, b) => new Date(a.at) - new Date(b.at))
  }, [pendingApprovals, pendingPlaycardUses, pendingRepairs, t])

  if (items.length === 0) {
    return (
      <div className="parent-card p-6 text-center">
        <Clock className="w-12 h-12 mx-auto mb-3" style={muted} />
        <p style={muted}>{t('approvals.none')}</p>
        <p className="text-sm mt-1" style={{ ...muted, opacity: 0.7 }}>{t('approvals.hint')}</p>
      </div>
    )
  }

  const toggle = (key) => setSelected(prev => {
    const next = new Set(prev)
    if (next.has(key)) next.delete(key); else next.add(key)
    return next
  })
  const toggleAll = () => setSelected(prev =>
    prev.size === items.length ? new Set() : new Set(items.map(it => it.key))
  )
  const approveOne = async (it) => {
    if (it.kind === 'quest') return approveTask(it.raw.id)
    if (it.kind === 'playcard') return approvePlaycardUse(it.raw.id)
    return approveRepair(it.raw.id)
  }
  const bulkApprove = async () => {
    if (busy || selected.size === 0) return
    setBusy(true)
    const chosen = items.filter(it => selected.has(it.key))
    setSelected(new Set())
    for (const it of chosen) {
      try { await approveOne(it) } catch { /* keep going */ }
    }
    setBusy(false)
  }
  const denyOne = (it) => {
    if (it.kind === 'quest') { setRejecting(it); setReason(''); return }
    if (it.kind === 'playcard') return denyPlaycardUse(it.raw.id)
    return denyRepair(it.raw.id)
  }
  const submitReject = async () => {
    if (!rejecting) return
    setBusy(true)
    try { await rejectTask(rejecting.raw.id, reason.trim() || null) }
    finally { setBusy(false); setRejecting(null); setReason('') }
  }

  const REASONS = [
    { id: 'tryAgain',  label: t('approvals.reasonTryAgain') },
    { id: 'duplicate', label: t('approvals.reasonDuplicate') },
    { id: 'notDone',   label: t('approvals.reasonNotDone') },
    { id: 'other',     label: t('approvals.reasonOther') },
  ]

  const allSelected = selected.size === items.length && items.length > 0

  return (
    <div className="space-y-3">
      {/* Bulk toolbar */}
      <div className="flex items-center justify-between gap-3 px-1">
        <label className="flex items-center gap-2 text-sm cursor-pointer select-none" style={{ color: 'var(--color-text-body)' }}>
          <input type="checkbox" checked={allSelected} onChange={toggleAll}
            className="w-4 h-4 accent-[color:var(--color-accent)]" />
          {t('approvals.selectAll')}
        </label>
        {selected.size > 0 && (
          <button onClick={bulkApprove} disabled={busy}
            className="px-4 py-2 font-bold text-sm flex items-center gap-2 disabled:opacity-60"
            style={{ background: 'var(--btn-gradient)', color: 'var(--btn-gradient-text)', borderRadius: 'var(--btn-radius)', boxShadow: 'var(--btn-gradient-inset)' }}>
            <Check className="w-4 h-4" /> {t('approvals.bulkApprove', { n: selected.size })}
          </button>
        )}
      </div>

      {items.map(it => (
        <div key={it.key} className="parent-card p-4 pending-pulse flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
          <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
            <input type="checkbox" checked={selected.has(it.key)} onChange={() => toggle(it.key)}
              className="w-4 h-4 mt-1.5 sm:mt-0 accent-[color:var(--color-accent)] flex-shrink-0" aria-label={`select ${it.title}`} />
            <div className="w-10 h-10 flex items-center justify-center flex-shrink-0">
              {it.kind === 'quest' ? <DutyIcon glyph={it.icon} size={32} /> : it.kind === 'playcard'
                ? <Gift className="w-6 h-6" style={{ color: 'var(--color-accent)' }} />
                : <HeartHandshake className="w-6 h-6" style={{ color: 'var(--color-success)' }} />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold break-words" style={primary}>{it.title}</p>
              <p className="text-sm flex flex-wrap items-center gap-x-1.5 gap-y-0.5" style={muted}>
                <span>{it.child} • {it.kindLabel}</span>
                {it.kind === 'quest' && (
                  <span className="inline-flex items-center gap-1">
                    · +{it.coins} <Coin size={17} category={it.category} />
                    {it.hearts > 0 && <><span>· +{it.hearts}</span> <HeartCoin size={22} /></>}
                  </span>
                )}
                {it.kind === 'playcard' && <span className="inline-flex items-center gap-1">· {it.cost} <Coin size={17} /></span>}
                {it.kind === 'repair' && <span>· {it.chosenLabel}</span>}
              </p>
              <p className="text-xs" style={{ ...muted, opacity: 0.7 }}>
                {it.at ? new Date(it.at).toLocaleTimeString() : ''}
              </p>
            </div>
          </div>
          <div className="flex gap-2 self-end sm:self-auto flex-shrink-0">
            <button onClick={() => approveOne(it)} disabled={busy}
              aria-label={t('approvals.approve')}
              className="parent-btn w-12 h-12 flex items-center justify-center rounded-xl active:scale-95 disabled:opacity-60"
              style={{ background: 'rgba(74,222,128,0.15)', color: 'var(--color-success)' }}>
              <Check className="w-6 h-6" />
            </button>
            <button onClick={() => denyOne(it)} disabled={busy}
              aria-label={t('approvals.notYet')}
              className="parent-btn w-12 h-12 flex items-center justify-center rounded-xl active:scale-95 disabled:opacity-60"
              style={{ background: 'rgba(248,113,113,0.15)', color: 'var(--color-danger)' }}>
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      ))}

      {/* Reject reason modal — quest completions only */}
      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)' }} onClick={() => !busy && setRejecting(null)}>
          <div className="rounded-2xl p-6 w-full max-w-sm"
            style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-accent-soft)', boxShadow: 'var(--shadow-3)' }}
            onClick={e => e.stopPropagation()}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
              style={{ background: 'rgba(248,113,113,0.15)' }}>
              <X className="w-6 h-6" style={{ color: 'var(--color-danger)' }} />
            </div>
            <h3 className="text-lg font-bold text-center mb-1" style={primary}>{t('approvals.rejectTitle')}</h3>
            <p className="text-sm text-center mb-4" style={muted}>{rejecting.title}</p>

            <p className="text-xs mb-2" style={muted}>{t('approvals.rejectReason')}</p>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {REASONS.map(r => (
                <button key={r.id} onClick={() => setReason(r.label)}
                  className="px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
                  style={{
                    background: reason === r.label ? 'var(--color-accent)' : 'var(--color-bg-card-elev)',
                    color: reason === r.label ? 'var(--color-bg-page)' : 'var(--color-text-body)',
                  }}>
                  {r.label}
                </button>
              ))}
            </div>
            <input type="text" value={reason} onChange={e => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent)] mb-4"
              style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '1px solid var(--color-accent-soft)' }} />

            <div className="flex gap-2">
              <button onClick={() => setRejecting(null)} disabled={busy}
                className="flex-1 py-2.5 rounded-xl font-semibold"
                style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)' }}>
                {t('shop.cancel')}
              </button>
              <button onClick={submitReject} disabled={busy}
                className="flex-1 py-2.5 rounded-xl font-bold disabled:opacity-60"
                style={{ background: 'var(--color-danger)', color: '#fff' }}>
                {t('approvals.reject')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
