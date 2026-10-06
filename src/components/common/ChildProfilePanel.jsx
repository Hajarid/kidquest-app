import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import ChildAvatar, { AVATAR_OPTIONS } from './ChildAvatar'
import { CurrencyIcon } from './Currency'
import { sfx } from '../../lib/sound'

// Opens from tapping the child's own name in the world header. Two things a
// kid can do about their own identity/progress that used to require asking
// a parent: pick a different avatar, and see how the last few weeks went —
// not just today's count. Avatar changes save the instant you tap one
// (optimistic — no separate "save" step, this is a kid-facing picker).
export default function ChildProfilePanel({ show, child, currency = 'coin', onClose }) {
  const { updateOwnAvatar, getEarnedStats } = useApp()
  const { t } = useLang()
  const [avatar, setAvatar] = React.useState(child?.avatar)
  const [saving, setSaving] = React.useState(false)
  const [daily, setDaily] = React.useState(null)

  React.useEffect(() => { setAvatar(child?.avatar) }, [child?.avatar])

  React.useEffect(() => {
    if (!show || !child) return
    setDaily(null)
    getEarnedStats(child.id, { unit: 'day', limit: 7 }).then(setDaily).catch(() => setDaily({ periods: [] }))
  }, [show, child, getEarnedStats])

  if (!child) return null

  const pickAvatar = async (slug) => {
    if (slug === avatar || saving) return
    sfx('tap')
    const prev = avatar
    setAvatar(slug) // optimistic — the picker should feel instant
    setSaving(true)
    try {
      await updateOwnAvatar(child.id, slug)
      sfx('success')
    } catch {
      setAvatar(prev)
      sfx('negative')
    } finally {
      setSaving(false)
    }
  }

  const periods = daily?.periods || []
  const maxEarned = Math.max(1, ...periods.map(p => p.earned))
  const dayLabel = (iso) => new Date(iso).toLocaleDateString('de-DE', { weekday: 'short' })

  return (
    <AnimatePresence>
      {show && (
        <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.5)' }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}>
          <motion.div className="w-full max-w-sm max-h-[85vh] overflow-y-auto p-6"
            style={{ background: 'var(--color-bg-card)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-3)' }}
            initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={e => e.stopPropagation()}>

            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3 min-w-0">
                <ChildAvatar avatar={avatar} size={48} />
                <h3 className="text-lg font-bold truncate font-display" style={{ color: 'var(--color-text-primary)' }}>{child.name}</h3>
              </div>
              <button type="button" onClick={onClose} aria-label={t('profile.close')}
                className="w-9 h-9 rounded-full grid place-items-center flex-shrink-0 btn-glow-tap"
                style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-muted)' }}>
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Avatar picker */}
            <p className="font-display font-bold text-sm mb-2.5" style={{ color: 'var(--color-text-primary)' }}>
              {t('profile.chooseAvatar')}
            </p>
            <div className="flex flex-wrap gap-3 mb-6">
              {AVATAR_OPTIONS.map(opt => {
                const active = avatar === opt.slug
                return (
                  <button key={opt.slug} type="button" onClick={() => pickAvatar(opt.slug)}
                    disabled={saving}
                    className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center btn-glow-tap"
                    style={{
                      background: '#F3F1EC',
                      boxShadow: active ? '0 0 0 3px var(--color-accent), var(--shadow-glow)' : '0 0 0 1px var(--surface-line)',
                    }}>
                    <img src={opt.src} alt="" className="w-full h-full object-contain object-bottom" />
                  </button>
                )
              })}
            </div>

            {/* Daily progress — the last 7 calendar days, zero-filled so a
                day with no quests still shows as its own empty bar rather
                than just disappearing (see the backend comment in
                stats.js). Today is picked out in the accent color. */}
            <p className="font-display font-bold text-sm mb-2.5" style={{ color: 'var(--color-text-primary)' }}>
              {t('profile.dailyProgress')}
            </p>
            {daily === null ? (
              <div className="h-32 rounded-2xl animate-pulse" style={{ background: 'var(--color-bg-card-elev)' }} />
            ) : periods.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{t('profile.noHistoryYet')}</p>
            ) : (
              <div className="rounded-2xl p-4" style={{ background: 'var(--color-bg-card-elev)' }}>
                <div className="flex items-end gap-2" style={{ height: 96 }}>
                  {periods.map((p, i) => {
                    const isToday = i === periods.length - 1
                    const pct = Math.max(6, Math.round((p.earned / maxEarned) * 100))
                    return (
                      <div key={p.start} className="flex-1 flex flex-col items-center justify-end gap-1" style={{ height: '100%' }}>
                        <span className="text-[10px] font-bold tabular-nums" style={{ color: 'var(--color-text-muted)' }}>{p.earned}</span>
                        <div className="w-full rounded-t-md transition-all"
                          style={{
                            height: `${pct}%`,
                            minHeight: 4,
                            background: isToday ? 'var(--color-accent)' : 'var(--color-accent-soft)',
                          }} />
                      </div>
                    )
                  })}
                </div>
                <div className="flex gap-2 mt-1.5">
                  {periods.map((p, i) => (
                    <span key={p.start} className="flex-1 text-center text-[10px] font-bold"
                      style={{ color: i === periods.length - 1 ? 'var(--color-accent-text)' : 'var(--color-text-muted)' }}>
                      {dayLabel(p.start)}
                    </span>
                  ))}
                </div>
                <div className="flex justify-end mt-2">
                  <span className="text-xs font-bold inline-flex items-center gap-1" style={{ color: 'var(--color-accent-text)' }}>
                    {t('profile.today')}: <CurrencyIcon currency={currency} size={14} /> {periods[periods.length - 1]?.earned ?? 0}
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
