import React from 'react'
import styles from './ScoreBadge.module.css'
import { CurrencyIcon } from '../common/Currency'
import { badgeMeta, formatScore } from './scorebadge'

/**
 * <ScoreBadge variant="coin|star"> — the kid header's visual anchor and the
 * parent dashboard's kid-summary chip. Implements §1.6, §1.8 (Celebrate bump),
 * §1.4.3 (Western numerals).
 *
 * When `value` increases it bumps (1 → 1.15 → 1) and announces the new total via
 * an aria-live region. The bump rides --duration-slow, so reduced-motion users
 * get the value update with no scaling.
 *
 * @param {object} props
 * @param {'coin'|'star'} [props.variant='coin']
 * @param {number} props.value
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {string} [props.label]   accessible name; defaults to "<n> coins|stars"
 * @param {boolean} [props.animate=true]
 * @param {string} [props.className]
 */
export default function ScoreBadge({
  variant = 'coin',
  value,
  size = 'md',
  label,
  animate = true,
  className = '',
  ...rest
}) {
  const meta = badgeMeta(variant)
  const formatted = formatScore(value)
  const iconSize = size === 'sm' ? 19 : size === 'lg' ? 30 : 24

  const [bumping, setBumping] = React.useState(false)
  const prev = React.useRef(value)
  React.useEffect(() => {
    if (animate && Number(value) > Number(prev.current)) {
      setBumping(true)
    }
    prev.current = value
  }, [value, animate])

  const cls = [styles.badge, styles[size], bumping ? styles.bump : '', className].filter(Boolean).join(' ')

  return (
    <span
      className={cls}
      role="status"
      aria-live="polite"
      aria-label={label || `${formatted} ${meta.unit}`}
      onAnimationEnd={() => setBumping(false)}
      {...rest}
    >
      <span style={{ display: 'inline-flex' }}>
        <CurrencyIcon currency={variant} size={iconSize} />
      </span>
      <span className={styles.value}>{formatted}</span>
    </span>
  )
}
