import React from 'react'
import styles from './Icon.module.css'
import { ICON_NAMES, DIRECTIONAL } from './names'

/**
 * <Icon> — renders a glyph from the self-hosted sprite (/public/icons/sprite.svg).
 * Implements 01-vision-and-design-system.md §1.5. Single-colour, paints with
 * the inherited `color` (currentColor). No third-party icon runtime.
 *
 * Accessibility (§1.7): decorative icons are hidden from the a11y tree; meaningful
 * icons require a `label` and expose role="img". Icon-only buttons should label
 * the BUTTON, and pass the icon as `decorative`.
 *
 * @param {object}  props
 * @param {string}  props.name        sprite id without the "icon-" prefix (e.g. "lock")
 * @param {number}  [props.size=24]   px width/height
 * @param {string}  [props.label]     accessible name; required unless `decorative`
 * @param {boolean} [props.decorative] hide from screen readers (purely visual)
 * @param {string}  [props.className]
 */

const SPRITE = '/icons/sprite.svg'

export { ICON_NAMES, DIRECTIONAL }

export default function Icon({ name, size = 24, label, decorative = false, className = '', ...rest }) {
  if (import.meta.env?.DEV && !ICON_NAMES.includes(name)) {
    console.warn(`<Icon> unknown name "${name}". Known: ${ICON_NAMES.join(', ')}`)
  }
  if (import.meta.env?.DEV && !decorative && !label) {
    console.warn(`<Icon name="${name}"> is not decorative but has no label — screen readers will read nothing meaningful.`)
  }

  const a11y = decorative
    ? { 'aria-hidden': 'true', focusable: 'false' }
    : { role: 'img', 'aria-label': label || name }

  const cls = [styles.icon, DIRECTIONAL.has(name) ? styles.directional : '', className]
    .filter(Boolean).join(' ')

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={cls} {...a11y} {...rest}>
      <use href={`${SPRITE}#icon-${name}`} />
    </svg>
  )
}
