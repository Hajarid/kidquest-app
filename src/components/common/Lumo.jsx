import React from 'react'

// Lumo the Firefly — the LANTERN mascot (§1). Built from brand tokens (deep
// indigo body #2A2550, glowing gold belly, rose cheeks) so he belongs on every
// theme without recoloring. Hand-authored sticker-flat SVG; a handful of poses
// cover the "every empty/error state is a Lumo beat" rule (§9).
//
// poses: 'idle' | 'wave' | 'cheer' | 'sleep' | 'sad'

const BODY = '#2A2550'
const WING = '#3A3468'

function Eyes({ pose }) {
  if (pose === 'sleep') {
    return (
      <g>
        <path d="M33 43 Q40 48 47 43" fill="none" stroke="#141031" strokeWidth="3" strokeLinecap="round" />
        <path d="M53 43 Q60 48 67 43" fill="none" stroke="#141031" strokeWidth="3" strokeLinecap="round" />
      </g>
    )
  }
  if (pose === 'sad') {
    return (
      <g>
        <circle cx="40" cy="44" r="7.5" fill="#fff" />
        <circle cx="60" cy="44" r="7.5" fill="#fff" />
        <circle cx="40.5" cy="46" r="3.6" fill="#1B1140" />
        <circle cx="59.5" cy="46" r="3.6" fill="#1B1140" />
        <path d="M32 36 Q38 33 44 35" fill="none" stroke="#141031" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M56 35 Q62 33 68 36" fill="none" stroke="#141031" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    )
  }
  return (
    <g>
      <circle cx="40" cy="42" r="8.5" fill="#fff" />
      <circle cx="60" cy="42" r="8.5" fill="#fff" />
      <circle cx="41.5" cy="43" r="4" fill="#1B1140" />
      <circle cx="61.5" cy="43" r="4" fill="#1B1140" />
      <circle cx="43" cy="41" r="1.4" fill="#fff" />
      <circle cx="63" cy="41" r="1.4" fill="#fff" />
    </g>
  )
}

export default function Lumo({ size = 96, pose = 'idle', className = '', title }) {
  const cheering = pose === 'cheer'
  return (
    <svg
      width={size} height={size} viewBox="0 0 100 100"
      className={className}
      role={title ? 'img' : undefined} aria-hidden={title ? undefined : 'true'}
      aria-label={title}
    >
      <defs>
        <radialGradient id="lumo-belly-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(255,210,74,0.42)" />
          <stop offset="100%" stopColor="rgba(255,210,74,0)" />
        </radialGradient>
      </defs>
      {/* belly glow halo */}
      <circle cx="50" cy="60" r="46" fill="url(#lumo-belly-glow)" />
      {/* wings */}
      <ellipse cx="24" cy="54" rx="13" ry="20" fill={WING} transform={cheering ? 'rotate(10 24 54)' : 'rotate(24 24 54)'} />
      <ellipse cx="76" cy="54" rx="13" ry="20" fill={WING} transform={cheering ? 'rotate(-10 76 54)' : 'rotate(-24 76 54)'} />
      {/* antennae */}
      <path d="M42 22 Q36 8 28 10" fill="none" stroke={WING} strokeWidth="3" strokeLinecap="round" />
      <path d="M58 22 Q64 8 72 10" fill="none" stroke={WING} strokeWidth="3" strokeLinecap="round" />
      <circle cx="28" cy="9" r="4" fill="#FFE58A" />
      <circle cx="72" cy="9" r="4" fill="#FFE58A" />
      {/* body */}
      <circle cx="50" cy="55" r="32" fill={BODY} />
      {/* glowing belly */}
      <circle cx="50" cy="66" r="18" fill="#FFD24A" />
      <circle cx="45" cy="62" r="6" fill="#FFEFAF" />
      <circle cx="50" cy="66" r="2" fill="#FFEFAF" />
      {/* feet */}
      <ellipse cx="38" cy="88" rx="7" ry="4" fill="#221D42" />
      <ellipse cx="62" cy="88" rx="7" ry="4" fill="#221D42" />
      {/* cheeks */}
      <circle cx="30" cy="48" r="5" fill="#FF7AB6" opacity="0.85" />
      <circle cx="70" cy="48" r="5" fill="#FF7AB6" opacity="0.85" />
      <Eyes pose={pose} />
      {/* mouth */}
      {cheering
        ? <path d="M42 52 Q50 62 58 52 Q50 58 42 52" fill="#141031" />
        : pose === 'sad'
          ? <path d="M44 58 Q50 54 56 58" fill="none" stroke="#141031" strokeWidth="2.4" strokeLinecap="round" />
          : <path d="M44 54 Q50 59 56 54" fill="none" stroke="#141031" strokeWidth="2.4" strokeLinecap="round" />}
      {/* waving hand */}
      {pose === 'wave' && <circle cx="84" cy="40" r="6" fill={BODY} />}
      {/* zzz for sleep */}
      {pose === 'sleep' && (
        <g fill="#8B92B0" fontFamily="Fredoka, sans-serif" fontWeight="600">
          <text x="78" y="30" fontSize="10">z</text>
          <text x="86" y="22" fontSize="13">Z</text>
        </g>
      )}
    </svg>
  )
}
