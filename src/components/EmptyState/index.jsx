import React from 'react'
import styles from './EmptyState.module.css'
import Icon from '../Icon'
import Lumo from '../common/Lumo'
import { resolveTone } from './emptystate'

/**
 * <EmptyState icon title body cta?> — for every list that can be empty (§1.6,
 * §2.8). `tone="celebrate"` is the "All quests done!" moment (§2.2): accent glow
 * + a gentle pulse that auto-stops under reduced motion.
 *
 * @param {object} props
 * @param {string} [props.icon]       sprite name for the badge glyph
 * @param {React.ReactNode} [props.iconNode] custom node (overrides `icon`)
 * @param {string} props.title
 * @param {React.ReactNode} [props.body]
 * @param {React.ReactNode} [props.action]  the CTA (caller supplies the button)
 * @param {'default'|'celebrate'} [props.tone='default']
 * @param {string} [props.className]
 */
export default function EmptyState({
  icon,
  iconNode,
  title,
  body,
  action,
  tone = 'default',
  className = '',
  ...rest
}) {
  const t = resolveTone(tone)
  const cls = [styles.root, styles[t], className].filter(Boolean).join(' ')

  // LANTERN hard rule: every empty/error state is a Lumo beat. When the caller
  // supplies no glyph, Lumo fills in — cheering on the celebrate tone, waving
  // otherwise.
  const glyph = iconNode
    || (icon ? <Icon name={icon} decorative size={40} /> : <Lumo size={96} pose={t === 'celebrate' ? 'cheer' : 'wave'} />)

  return (
    <div className={cls} role="status" {...rest}>
      <div className={styles.iconWrap}>
        {glyph}
      </div>
      {title && <p className={styles.title}>{title}</p>}
      {body && <p className={styles.body}>{body}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  )
}
