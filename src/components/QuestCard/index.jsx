import React from 'react'
import styles from './QuestCard.module.css'
import Icon from '../Icon'
import { CurrencyIcon } from '../common/Currency'
import WaxSeal from '../common/WaxSeal'
import DutyIcon from '../common/DutyIcon'
import { resolveState, resolveTier } from './questcard'

/**
 * <QuestCard> — one themed component for both Explorer quests and Princess
 * duties (§1.6, §2.2). Four visually-distinct states (pending / submitted /
 * approved / locked); the whole card is a <button> (§3.3), disabled unless
 * pending. Token-driven, so Realm and Sky render the same shape in their own
 * palette. Labels are passed in (i18n stays in the page).
 *
 * @param {object} props
 * @param {string} props.icon            emoji from the duty (rendered as-is)
 * @param {string} [props.art]           designed Quest Card illustration, shown instead of the icon when present
 * @param {string} props.title
 * @param {number} props.value           coins/stars awarded
 * @param {string} props.status          API status: pending | done | approved | locked
 * @param {'coin'|'star'} [props.currency='coin']
 * @param {'essential'|'powerup'|'kindness'} [props.category]  Quest category accent (spec §4)
 * @param {() => void} props.onActivate   called when a pending card is tapped
 * @param {{do?:string, waiting?:string, done?:string, locked?:string}} [props.labels]
 */
export default function QuestCard({ icon, art, title, value, status, currency = 'coin', category, onActivate, labels = {} }) {
  const state = resolveState(status)
  const isPending = state === 'pending'
  // Tier only styles a still-actionable quest; a done/approved/locked card
  // drops the tier flourish so state reads cleanly.
  const tier = isPending ? resolveTier(value) : 'spark'

  return (
    <button
      type="button"
      disabled={!isPending}
      onClick={isPending ? onActivate : undefined}   /* receives the click event */
      data-state={state}
      data-tier={tier}
      data-category={category || undefined}
      className={`${styles.root} ${styles[state] || ''} ${styles[tier] || ''}`}
    >
      {tier !== 'spark' && isPending && <span className={styles.gem} aria-hidden="true" />}

      <span className={styles.icon} aria-hidden="true">
        {state === 'locked'
          ? <Icon name="lock" decorative size={22} />
          : art ? <img src={art} alt="" className={styles.artThumb} width={500} height={731} loading="lazy" decoding="async" /> : <DutyIcon glyph={icon} size={34} />}
      </span>

      <span className={styles.body}>
        <span className={styles.title}>{title}</span>
        {state === 'pending' && (
          <span className={`${styles.sub} ${styles.earn}`}><CurrencyIcon currency={currency} size={17} category={category} /> +{value}</span>
        )}
        {state === 'submitted' && <span className={`${styles.sub} ${styles.wait}`}>{labels.waiting}</span>}
        {state === 'approved' && <span className={styles.sub}>{labels.done}</span>}
        {state === 'locked' && <span className={styles.sub}>{labels.locked}</span>}
      </span>

      <span className={styles.right}>
        {state === 'pending' && <span className={styles.do}>{labels.do}</span>}
        {state === 'submitted' && <Icon name="timer" decorative size={20} className={styles.waitIcon} />}
        {state === 'approved' && <WaxSeal size={34} stamp title={labels.done} />}
        {state === 'locked' && <Icon name="lock" decorative size={20} className={styles.lockIcon} />}
      </span>
    </button>
  )
}
