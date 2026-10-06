// Sprite contract — kept CSS-free so it's importable from node:test and the
// component alike. Must stay in sync with /public/icons/sprite.svg.

export const ICON_NAMES = [
  'home', 'chevron', 'lock', 'unlock', 'check', 'x', 'plus', 'minus', 'refresh',
  'gift', 'key', 'shield-check', 'logout', 'timer', 'settings', 'map',
  'coin', 'star', 'sparkle', 'heart',
]

// Glyphs that encode direction and must mirror under RTL (§3.2).
export const DIRECTIONAL = new Set(['chevron', 'logout', 'map'])
