import React from 'react'

// LANTERN sticker-flat icon set (§5) — filled shapes, rounded, 2–3 tones, no
// strokes. Replaces raw emoji in quest tiles. Keyed by the seeded emoji so no
// DB migration is needed: a duty whose icon maps here renders the illustration,
// otherwise the original emoji is shown as a graceful fallback.
//
// Starter set covers the 8 default-seeded duties (server/routes/auth.js).
// Drawn on a 36×36 canvas.

const ICONS = {
  // 🛏️ Make the bed
  bed: (
    <g>
      <rect x="3" y="9" width="4" height="20" rx="2" fill="#B07A3F" />
      <rect x="29" y="15" width="4" height="14" rx="2" fill="#B07A3F" />
      <rect x="5" y="19" width="26" height="7" rx="3" fill="#E85D5D" />
      <rect x="5" y="19" width="26" height="3" rx="1.5" fill="#F28B8B" />
      <rect x="5" y="24" width="26" height="2" fill="#C24444" />
      <ellipse cx="12" cy="16" rx="5.4" ry="3.2" fill="#FFF4D6" />
      <ellipse cx="12" cy="15.2" rx="5.4" ry="2.6" fill="#FFFDF4" />
    </g>
  ),
  // 🪥 Brush teeth
  toothbrush: (
    <g>
      <rect x="6" y="20" width="20" height="5" rx="2.5" fill="#38BDF8" transform="rotate(-32 16 22)" />
      <rect x="20" y="8" width="8" height="6" rx="2" fill="#F1F5FB" transform="rotate(-32 24 11)" />
      <rect x="22" y="6" width="6" height="3.4" rx="1.4" fill="#5EEAD4" transform="rotate(-32 25 8)" />
      <circle cx="10" cy="26" r="2.4" fill="#7DD8FC" />
    </g>
  ),
  // 🥣 Eat breakfast
  bowl: (
    <g>
      <path d="M5 17 H31 A13 13 0 0 1 5 17 Z" fill="#E85D5D" />
      <path d="M5 17 H31 A13 12 0 0 1 5 17 Z" fill="#F28B8B" opacity="0.5" />
      <ellipse cx="18" cy="16" rx="13" ry="3.4" fill="#FFF4D6" />
      <ellipse cx="18" cy="15.4" rx="9" ry="2" fill="#FBCFE8" />
      <rect x="22" y="4" width="2.6" height="12" rx="1.3" fill="#B07A3F" transform="rotate(18 23 10)" />
    </g>
  ),
  // 🧸 Tidy up toys
  teddy: (
    <g>
      <circle cx="9" cy="10" r="4" fill="#B07A3F" />
      <circle cx="27" cy="10" r="4" fill="#B07A3F" />
      <circle cx="18" cy="20" r="12" fill="#C99055" />
      <circle cx="18" cy="23" r="6" fill="#FFF4D6" />
      <circle cx="13.5" cy="17" r="2" fill="#3A2A1A" />
      <circle cx="22.5" cy="17" r="2" fill="#3A2A1A" />
      <circle cx="18" cy="21" r="1.8" fill="#3A2A1A" />
    </g>
  ),
  // 🍽️ Help with dishes
  dishes: (
    <g>
      <circle cx="15" cy="18" r="12" fill="#CBD5E1" />
      <circle cx="15" cy="18" r="8.5" fill="#EEF2F7" />
      <circle cx="15" cy="18" r="4.5" fill="#DCE3EC" />
      <rect x="28" y="7" width="2.6" height="22" rx="1.3" fill="#94A3B8" />
      <ellipse cx="29.3" cy="10" rx="2.4" ry="5" fill="#B7C2D0" />
    </g>
  ),
  // 📖 Read for 20 minutes
  book: (
    <g>
      <path d="M4 9 Q11 6 17 9 L17 27 Q11 24 4 27 Z" fill="#5A47C9" />
      <path d="M32 9 Q25 6 18 9 L18 27 Q25 24 32 27 Z" fill="#463794" />
      <path d="M6 11 Q11.5 8.6 16 11 L16 25 Q11.5 22.6 6 25 Z" fill="#FFF8DD" />
      <path d="M30 11 Q24.5 8.6 19 11 L19 25 Q24.5 22.6 30 25 Z" fill="#F4E9C3" />
    </g>
  ),
  // ✏️ Homework
  pencil: (
    <g>
      <rect x="8" y="6" width="8" height="22" rx="2" fill="#FBBF24" transform="rotate(32 18 18)" />
      <rect x="8" y="6" width="3" height="22" fill="#F59E0B" transform="rotate(32 18 18)" />
      <path d="M27 25 l4 6 -7 -1 Z" fill="#FDE9B8" transform="rotate(0 0 0)" />
      <path d="M26.5 25.5 l3.4 5 -1.6 -0.2 Z" fill="#3A2A1A" />
      <rect x="8" y="4" width="8" height="4" rx="1.5" fill="#F472B6" transform="rotate(32 18 18)" />
    </g>
  ),
  // 🎒 Pack school bag
  backpack: (
    <g>
      <path d="M9 12 Q18 4 27 12 V29 A2 2 0 0 1 25 31 H11 A2 2 0 0 1 9 29 Z" fill="#14B8A6" />
      <path d="M9 12 Q18 4 27 12 V16 H9 Z" fill="#2DD4BF" />
      <rect x="13" y="18" width="10" height="9" rx="2.5" fill="#EAFBF7" />
      <rect x="16.5" y="18" width="3" height="9" fill="#0F766E" opacity="0.25" />
      <path d="M14 12 Q18 8 22 12" fill="none" stroke="#0F766E" strokeWidth="2" />
    </g>
  ),
}

// Map seeded emoji → slug so existing rows light up with no migration.
const EMOJI_TO_SLUG = {
  '🛏️': 'bed', '🛏': 'bed',
  '🪥': 'toothbrush',
  '🥣': 'bowl',
  '🧸': 'teddy',
  '🍽️': 'dishes', '🍽': 'dishes',
  '📖': 'book',
  '✏️': 'pencil', '✏': 'pencil',
  '🎒': 'backpack',
}

export function hasDutyIcon(glyph) {
  return !!(glyph && (ICONS[glyph] || EMOJI_TO_SLUG[glyph]))
}

// `glyph` may be a slug or an emoji. Falls back to rendering the emoji text.
export default function DutyIcon({ glyph, size = 36, className = '' }) {
  const slug = ICONS[glyph] ? glyph : EMOJI_TO_SLUG[glyph]
  if (!slug) {
    return <span className={className} style={{ fontSize: size * 0.78, lineHeight: 1 }} aria-hidden="true">{glyph}</span>
  }
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className={className} aria-hidden="true">
      {ICONS[slug]}
    </svg>
  )
}
