import React from 'react'
import styles from './ProgressBar.module.css'
import { progressPercent } from './progress'

/**
 * <ProgressBar> — token-driven, accessible progress indicator.
 * Implements 01-vision-and-design-system.md §1.6 (`value max label`).
 * Used by the "Your Journey" map card and streak displays.
 *
 * A11y (§1.7): role="progressbar" with aria-valuemin/now/max + an accessible
 * `label`. RTL-correct: the fill grows from the inline-start edge.
 * Motion: the fill transition uses --duration-slow, which tokens.css collapses
 * to ~0 under prefers-reduced-motion.
 *
 * @param {object} props
 * @param {number} props.value
 * @param {number} [props.max=100]
 * @param {string} props.label              accessible name (required)
 * @param {string} [props.valueText]        overrides the spoken value (e.g. "70 coins to go")
 * @param {React.ReactNode} [props.caption] visible text shown above the bar
 * @param {'accent'|'success'|'warning'} [props.tone='accent']
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {string} [props.className]
 */
export default function ProgressBar({
  value,
  max = 100,
  label,
  valueText,
  caption,
  tone = 'accent',
  size = 'md',
  className = '',
  ...rest
}) {
  if (import.meta.env?.DEV && !label) {
    console.warn('<ProgressBar> requires a `label` for screen readers.')
  }
  const pct = progressPercent(value, max)
  const rounded = Math.round(pct)
  const cls = [styles.wrap, styles[size], styles[tone], className].filter(Boolean).join(' ')

  return (
    <div className={cls} {...rest}>
      {caption != null && <div className={styles.caption}>{caption}</div>}
      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Number.isFinite(Number(max)) && max > 0 ? max : 100}
        aria-valuenow={Math.round(Math.min(Math.max(Number(value) || 0, 0), max))}
        aria-valuetext={valueText || `${rounded}%`}
      >
        <div className={styles.fill} data-empty={pct === 0} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
