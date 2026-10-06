// Shared activity-log formatting used by ActivityLog + DashboardHome.
import { Check, X, Plus, Minus, Gift, Star, ClipboardList, Shield, HeartHandshake } from 'lucide-react'

export const LOG_ICONS = {
  task_submitted:      { icon: ClipboardList,  color: 'var(--color-warning)', bg: 'rgba(251,191,36,0.15)' },
  task_approved:       { icon: Check,          color: 'var(--color-success)', bg: 'rgba(74,222,128,0.15)' },
  task_rejected:       { icon: X,              color: 'var(--color-danger)',  bg: 'rgba(248,113,113,0.15)' },
  coins_added:         { icon: Plus,           color: 'var(--color-success)', bg: 'rgba(74,222,128,0.15)' },
  coins_deducted:      { icon: Minus,          color: 'var(--color-danger)',  bg: 'rgba(248,113,113,0.15)' },
  coins_set:           { icon: Plus,           color: 'var(--color-warning)', bg: 'rgba(251,191,36,0.15)' },
  reward_redeemed:     { icon: Gift,           color: 'var(--color-accent)',  bg: 'var(--color-accent-soft)' },
  reward_use_requested:{ icon: Gift,           color: 'var(--color-warning)', bg: 'rgba(251,191,36,0.15)' },
  duty_created:        { icon: Star,           color: 'var(--color-accent)',  bg: 'var(--color-accent-soft)' },
  reward_created:      { icon: Gift,           color: 'var(--color-accent)',  bg: 'var(--color-accent-soft)' },
  playrule_applied:    { icon: Shield,         color: 'var(--color-warning)', bg: 'rgba(251,191,36,0.15)' },
  repair_resolved:     { icon: HeartHandshake, color: 'var(--color-success)', bg: 'rgba(74,222,128,0.15)' },
}

export function formatLogEntry(entry, t) {
  const d = entry.details || {}
  const childName = entry.child_name || ''
  switch (entry.type) {
    case 'task_submitted':       return t('activity.taskSubmitted',       { child: childName, duty: d.dutyName })
    case 'task_approved':        return t('activity.taskApproved',        { duty: d.dutyName, child: childName, coins: d.coinsAwarded })
    case 'task_rejected':        return t('activity.taskRejected',        { duty: d.dutyName, child: childName }) + (d.reason ? ` — "${d.reason}"` : '')
    case 'coins_added':          return t('activity.coinsAdded',          { child: childName, amount: d.amount, reason: d.reason })
    case 'coins_deducted':       return t('activity.coinsDeducted',       { child: childName, amount: Math.abs(d.amount), reason: d.reason })
    case 'reward_redeemed':      return t('activity.rewardRedeemed',      { child: childName, reward: d.rewardName, cost: d.cost })
    case 'reward_use_requested': return t('activity.rewardUseRequested',  { child: childName, reward: d.rewardName })
    case 'duty_created':         return t('activity.dutyCreated',         { duty: d.dutyName })
    case 'reward_created':       return t('activity.rewardCreated',       { reward: d.rewardName })
    case 'playrule_applied':     return t('activity.playruleApplied',     { child: childName, rule: d.ruleTitle, effect: d.effect })
    case 'repair_resolved':      return t('activity.repairResolved',      { child: childName, rule: d.ruleTitle, n: d.recovered })
    default: return entry.type
  }
}
