import React from 'react'
import amongus from '../../assets/avatars/amongus.webp'
import gamer from '../../assets/avatars/gamer.webp'
import catpurple from '../../assets/avatars/catpurple.webp'
import fairy from '../../assets/avatars/fairy.webp'
import catpink from '../../assets/avatars/catpink.webp'
import minecraft from '../../assets/avatars/minecraft.webp'
import explorer from '../../assets/avatars/explorer.webp'
import cinderella from '../../assets/avatars/cinderella.webp'
import fighter from '../../assets/avatars/fighter.webp'
import trainer from '../../assets/avatars/trainer.webp'

// The illustrated avatar set offered during enrollment (spec: "Choose an
// avatar"). Keyed by the short slug stored in `children.avatar`. This is the
// ONE place this list lives — Enroll's picker and the kid-facing profile
// panel both just map over it, so adding an entry here adds it everywhere.
export const AVATAR_OPTIONS = [
  { slug: 'amongus', src: amongus },
  { slug: 'gamer', src: gamer },
  { slug: 'catpurple', src: catpurple },
  { slug: 'fairy', src: fairy },
  { slug: 'catpink', src: catpink },
  { slug: 'minecraft', src: minecraft },
  { slug: 'explorer', src: explorer },
  { slug: 'cinderella', src: cinderella },
  { slug: 'fighter', src: fighter },
  { slug: 'trainer', src: trainer },
]

const BY_SLUG = Object.fromEntries(AVATAR_OPTIONS.map(a => [a.slug, a.src]))

// Renders a child's avatar. Accepts either a known illustration slug (new
// enrollment flow) or a raw emoji (families created before this flow shipped)
// — falls back gracefully so nothing ever renders as broken text.
export default function ChildAvatar({ avatar, size = 40, className = '' }) {
  const src = BY_SLUG[avatar]
  if (src) {
    return (
      <span className={className} style={{
        width: size, height: size, borderRadius: '999px', overflow: 'hidden',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#F3F1EC', flexShrink: 0,
      }}>
        <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'bottom' }} />
      </span>
    )
  }
  return (
    <span className={className} style={{ fontSize: size * 0.72, lineHeight: 1 }} aria-hidden="true">
      {avatar || '🙂'}
    </span>
  )
}
