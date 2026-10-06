import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApp } from '../../context/AppContext'
import { useLang } from '../../context/LangContext'
import { sfx } from '../../lib/sound'

// PlayRule consequence + Make It Right repair flow (thesis spec §17-21).
// A single active repair per child at a time. Card art dropped for now — this
// is a text-forward "what happened / how do you make it right" flow, distinct
// from the illustrated Quest Cards and PlayCard tickets by design (spec §22:
// PlayRules must not visually compete with the primary Quest Deck).
const REPAIR_OPTIONS = [
  { id: 'sorry', labelKey: 'repair.optSorry', icon: '🗣️' },
  { id: 'help', labelKey: 'repair.optHelp', icon: '🤝' },
  { id: 'reflect', labelKey: 'repair.optReflect', icon: '💭' },
]

export function MakeItRightBanner({ onOpen }) {
  const { activeRepair } = useApp()
  const { t } = useLang()
  if (!activeRepair) return null
  return (
    <button onClick={() => { sfx('tap'); onOpen() }}
      className="w-full flex items-center gap-3 rounded-2xl p-3.5 mb-4 text-start btn-glow-tap"
      style={{ background: 'rgba(248,113,113,0.12)', border: '1px dashed var(--color-danger)' }}>
      <span className="text-2xl" aria-hidden="true">⚠️</span>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm" style={{ color: 'var(--color-danger)' }}>{activeRepair.rule_title}</p>
        <p className="text-xs" style={{ color: 'var(--color-text-body)' }}>
          {activeRepair.status === 'waiting' ? t('playrule.consequence') : t('repair.whatHappened')}
        </p>
      </div>
    </button>
  )
}

export default function MakeItRightModal({ show, onClose }) {
  const { activeRepair, chooseRepair } = useApp()
  const { t } = useLang()
  const [choosing, setChoosing] = useState(false)

  if (!show || !activeRepair) return null

  const pick = async (opt) => {
    sfx('tap')
    await chooseRepair(activeRepair.id, t(opt.labelKey))
    sfx('success')
    setChoosing(false)
  }

  return (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.5)' }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}>
        <motion.div className="w-full max-w-sm p-6"
          style={{ background: 'var(--color-bg-card)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-3)' }}
          initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          onClick={e => e.stopPropagation()}>

          {activeRepair.status === 'waiting' ? (
            <div className="text-center">
              <div className="text-4xl mb-3" aria-hidden="true">🤝</div>
              <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>{t('repair.waitingTitle')}</h3>
              <p className="text-sm mb-5" style={{ color: 'var(--color-text-body)' }}>
                {t('repair.waitingBody', { label: activeRepair.chosen_label, n: activeRepair.recover_amount })}
              </p>
              <button onClick={() => { sfx('tap'); onClose() }} className="w-full py-3 rounded-xl font-bold btn-glow-tap"
                style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
                {t('repair.close')}
              </button>
            </div>
          ) : !choosing ? (
            <div className="text-center">
              <div className="rounded-2xl p-4 mb-4 text-start" style={{ background: 'rgba(248,113,113,0.12)', border: '1px solid var(--color-danger)' }}>
                <p className="text-xs font-bold uppercase tracking-wide mb-1" style={{ color: 'var(--color-danger)' }}>{t('repair.title')}</p>
                <p className="font-bold" style={{ color: 'var(--color-text-primary)' }}>{activeRepair.rule_title}</p>
                <p className="text-sm mt-1" style={{ color: 'var(--color-text-body)' }}>{t('repair.lost', { n: activeRepair.cost })}</p>
              </div>
              {activeRepair.reason && (
                <p className="text-sm mb-5 text-start" style={{ color: 'var(--color-text-body)' }}>
                  <strong>{t('repair.whatHappened')}</strong> {activeRepair.reason}
                </p>
              )}
              <div className="flex gap-2">
                <button onClick={() => { sfx('tap'); onClose() }} className="flex-1 py-3 rounded-xl font-semibold btn-glow-tap"
                  style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)' }}>
                  {t('repair.notNow')}
                </button>
                <button onClick={() => { sfx('tap'); setChoosing(true) }} className="flex-1 py-3 rounded-xl font-bold btn-glow-tap btn-glass"
                  style={{ background: 'var(--color-accent)', color: 'var(--color-bg-page)' }}>
                  {t('repair.makeItRight')}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <h3 className="text-lg font-bold mb-1 text-center" style={{ color: 'var(--color-text-primary)' }}>{t('repair.chooseTitle')}</h3>
              <p className="text-sm mb-4 text-center" style={{ color: 'var(--color-text-body)' }}>{t('repair.chooseSubtitle')}</p>
              <div className="space-y-2">
                {REPAIR_OPTIONS.map(opt => (
                  <button key={opt.id} onClick={() => pick(opt)}
                    className="w-full flex items-center gap-3 rounded-xl p-3.5 text-start font-semibold transition-colors btn-glow-tap"
                    style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)', border: '2px solid var(--color-accent-soft)' }}>
                    <span className="text-xl" aria-hidden="true">{opt.icon}</span>
                    {t(opt.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
