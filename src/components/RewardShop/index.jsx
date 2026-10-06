import React, { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLang } from '../../context/LangContext'
import Icon from '../Icon'
import RewardCard from '../RewardCard'
import { splitRewards, gapToAfford } from './rewardshop'
import { getRewardArt } from '../../data/rewardArt'
import { sfx } from '../../lib/sound'

/**
 * <RewardShop> — shared kid shop for both worlds (§2.4). Sections: Almost-there
 * banner → Affordable → Saving up. Confirm sheet before spending. Per-profile
 * wishlist persisted in localStorage. Token-driven; the page passes the GET label
 * (boy.get / girl.claim) and the redeem handler.
 *
 * @param {object} props
 * @param {Array}  props.rewards
 * @param {number} props.balance
 * @param {'coin'|'star'} props.currency
 * @param {number|string} props.childId   wishlist namespace
 * @param {string} props.getLabel
 * @param {(rewardId:number) => void} props.onRedeem
 */
export default function RewardShop({ rewards, balance, currency = 'coin', childId, getLabel, onRedeem, onReceive, redemptions = [], openRedemptions = [] }) {
  const { t } = useLang()
  const openByReward = Object.fromEntries(openRedemptions.map(r => [r.reward_id, r]))
  const actionFor = (reward) => {
    const open = openByReward[reward.id]
    if (!open) return null
    if (open.status === 'approved') return { label: t('shop.gotIt'), highlight: true, onClick: () => onReceive(open.id) }
    return { label: t('shop.requested'), disabled: true }
  }
  const wishKey = `kq-wish-${childId}`
  const [wishlist, setWishlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem(wishKey)) || [] } catch { return [] }
  })
  const [confirm, setConfirm] = useState(null)

  const toggleWish = useCallback((id) => {
    setWishlist(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
      try { localStorage.setItem(wishKey, JSON.stringify(next)) } catch { /* ignore */ }
      return next
    })
  }, [wishKey])

  const { affordable, saving, almost } = splitRewards(rewards, balance)

  const confirmRedeem = () => {
    if (confirm) onRedeem(confirm.id)
    setConfirm(null)
  }

  return (
    <div className="space-y-5">
      {rewards.length === 0 && (
        <p className="text-center text-sm px-4 py-8" style={{ color: 'var(--color-text-muted)' }}>{t('shop.empty')}</p>
      )}

      {/* Almost-there banner */}
      {almost && (
        <div className="flex items-center gap-3 rounded-2xl p-3"
          style={{ background: 'var(--color-accent-soft)', border: '1px dashed var(--color-accent)' }}>
          {getRewardArt(almost.name)
            ? <img src={getRewardArt(almost.name)} alt="" className="w-14 h-14 object-contain flex-shrink-0" />
            : <span className="text-2xl" aria-hidden="true">{almost.icon}</span>}
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm" style={{ color: 'var(--color-accent)' }}>{t('shop.almostThere')}</p>
            <p className="text-xs inline-flex items-center gap-1" style={{ color: 'var(--color-text-body)' }}>
              {almost.name} — {t('shop.away', { n: gapToAfford(almost.cost, balance) })} <Icon name={currency} decorative size={14} />
            </p>
          </div>
          <Icon name={currency} decorative size={24} />
        </div>
      )}

      {/* Affordable */}
      {affordable.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="font-bold text-sm px-1" style={{ color: 'var(--color-text-primary)' }}>{t('shop.affordableTitle')}</h3>
          {affordable.map(r => (
            <RewardCard key={r.id} icon={r.icon} art={getRewardArt(r.name)} name={r.name} cost={r.cost} currency={currency} affordable
              impactLabel={t('shop.youllHave', { n: balance - r.cost })}
              getLabel={getLabel} onGet={() => setConfirm(r)} action={actionFor(r)} />
          ))}
        </div>
      )}

      {/* Saving up */}
      {saving.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="font-bold text-sm px-1" style={{ color: 'var(--color-text-primary)' }}>{t('shop.savingTitle')}</h3>
          {saving.map(r => (
            <RewardCard key={r.id} icon={r.icon} art={getRewardArt(r.name)} name={r.name} cost={r.cost} currency={currency} affordable={false}
              balance={balance} action={actionFor(r)}
              wished={wishlist.includes(r.id)} onWish={() => toggleWish(r.id)} wishLabel={t('shop.wish')} />
          ))}
        </div>
      )}

      {/* My redemptions (last few) */}
      {redemptions.length > 0 && (
        <details className="rounded-2xl overflow-hidden"
          style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-accent-soft)' }}>
          <summary className="px-3 py-2.5 font-bold text-sm cursor-pointer select-none"
            style={{ color: 'var(--color-text-primary)' }}>{t('shop.myRedemptions')}</summary>
          <ul className="px-3 pb-3 space-y-1.5">
            {redemptions.map(r => (
              <li key={r.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="truncate" style={{ color: 'var(--color-text-body)' }}>{r.reward_name}</span>
                <span className="inline-flex items-center gap-1 whitespace-nowrap" style={{ color: 'var(--color-text-muted)' }}>
                  <Icon name={currency} decorative size={14} /> {r.cost} · {new Date(r.redeemed_at).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* Confirm sheet */}
      <AnimatePresence>
        {confirm && (
          <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.5)' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setConfirm(null)}>
            <motion.div className="w-full max-w-sm text-center p-6"
              style={{ background: 'var(--color-bg-card)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-3)' }}
              initial={{ y: 30, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={e => e.stopPropagation()}>
              {getRewardArt(confirm.name)
                ? <img src={getRewardArt(confirm.name)} alt="" className="w-24 h-24 mx-auto mb-3 object-contain" />
                : <div className="text-5xl mb-3" aria-hidden="true">{confirm.icon}</div>}
              <h3 className="text-lg font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>{t('shop.confirmTitle')}</h3>
              <p className="font-semibold mb-1" style={{ color: 'var(--color-text-body)' }}>{confirm.name}</p>
              <p className="inline-flex items-center gap-1 text-sm mb-1" style={{ color: 'var(--color-accent)' }}>
                <Icon name={currency} decorative size={19} /> {confirm.cost}
              </p>
              <p className="text-xs mb-5" style={{ color: 'var(--color-text-muted)' }}>
                {t('shop.balance', { n: balance })} · {t('shop.youllHave', { n: balance - confirm.cost })}
              </p>
              <div className="flex gap-2">
                <button onClick={() => { sfx('tap'); setConfirm(null) }} className="flex-1 py-3 rounded-xl font-semibold btn-glow-tap"
                  style={{ background: 'var(--color-bg-card-elev)', color: 'var(--color-text-body)' }}>
                  {t('shop.cancel')}
                </button>
                <button onClick={() => { sfx('tap'); confirmRedeem() }} className="flex-1 py-3 rounded-xl font-bold btn-glow-tap btn-glass"
                  style={{ background: 'var(--color-accent)', color: 'var(--color-bg-page)' }}>
                  {t('shop.confirm')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
