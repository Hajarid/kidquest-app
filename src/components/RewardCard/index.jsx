import React from 'react'
import { Lock } from 'lucide-react'
import styles from './RewardCard.module.css'
import Icon from '../Icon'
import { CurrencyIcon } from '../common/Currency'
import { sfx } from '../../lib/sound'

/**
 * <RewardCard> — affordable | locked. Shared by both kid shops (§1.6, §2.4).
 * Affordable: shows cost + balance-impact + a GET button. Locked: a compact
 * progress bar — balance on the left, cost on the right, filled proportional
 * to how close the child is — plus a wishlist heart toggle. Token-driven.
 *
 * @param {object} props
 * @param {string} props.icon
 * @param {string} [props.art]  illustrated reward art, shown instead of the emoji icon when present
 * @param {string} props.name
 * @param {number} props.cost
 * @param {'coin'|'star'} [props.currency='coin']
 * @param {boolean} props.affordable
 * @param {number} [props.balance]      the child's current balance (locked cards only)
 * @param {string} [props.impactLabel]  e.g. "You'll have 20 left" (affordable)
 * @param {boolean} [props.wished]
 * @param {() => void} [props.onWish]
 * @param {() => void} [props.onGet]
 * @param {string} props.getLabel
 * @param {string} [props.wishLabel]
 */
export default function RewardCard({
  icon, art, name, cost, currency = 'coin', affordable,
  balance = 0, impactLabel, wished, onWish, onGet, getLabel, wishLabel, action,
}) {
  const pct = cost > 0 ? Math.max(0, Math.min(100, Math.round((balance / cost) * 100))) : 0
  return (
    <div className={`${styles.root} ${affordable ? '' : styles.locked}`}>
      <span className={styles.icon} aria-hidden="true">
        {art ? <img src={art} alt="" className={styles.artThumb} /> : icon}
      </span>
      <div className={styles.body}>
        <p className={styles.name}>{name}</p>
        {affordable ? (
          <p className={styles.sub}>
            <CurrencyIcon currency={currency} size={17} /> {cost}
            {impactLabel ? <span>· {impactLabel}</span> : null}
          </p>
        ) : (
          <div className={styles.progress}>
            <span className={styles.progressStat}><CurrencyIcon currency={currency} size={16} /> {balance}</span>
            <div className={styles.progressTrack}>
              <div className={styles.progressFill} style={{ width: `${pct}%` }} />
            </div>
            <span className={styles.progressStat}><Lock className="w-3.5 h-3.5" /> {cost}</span>
          </div>
        )}
      </div>
      <div className={styles.right}>
        {action ? (
          <button type="button" disabled={action.disabled}
            className={`${styles.do} ${action.highlight ? styles.doHighlight : ''} btn-glass`}
            onClick={() => { sfx('tap'); action.onClick?.() }}>{action.label}</button>
        ) : affordable ? (
          <button type="button" className={`${styles.do} btn-glass`} onClick={() => { sfx('tap'); onGet() }}>{getLabel}</button>
        ) : (
          <button type="button" className={styles.wish} aria-pressed={!!wished}
            aria-label={wishLabel} title={wishLabel} onClick={() => { sfx('tap'); onWish() }}>
            <Icon name="heart" decorative size={22} />
          </button>
        )}
      </div>
    </div>
  )
}
