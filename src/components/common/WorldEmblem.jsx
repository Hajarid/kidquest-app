import React from 'react'

// Illustrated world portals (LANTERN). Replaces the old AI-generated webp photos
// with hand-authored sticker-flat SVG scenes — one per world, on a rounded
// "portal" badge. Fixed per-world art palettes so they read well in light and
// dark. Used on the Home portal, landing world cards, and theme pickers.
//
// `theme` is the tokenTheme key: 'realm' | 'sky' | 'reef' | 'meadow'.

function Badge({ children, from, to, ring }) {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" role="img" aria-hidden="true">
      <defs>
        <linearGradient id={`bg-${from}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={from} /><stop offset="100%" stopColor={to} />
        </linearGradient>
        <clipPath id={`clip-${from}`}><rect x="4" y="4" width="92" height="92" rx="28" /></clipPath>
      </defs>
      <rect x="4" y="4" width="92" height="92" rx="28" fill={`url(#bg-${from})`} />
      <g clipPath={`url(#clip-${from})`}>{children}</g>
      <rect x="4.5" y="4.5" width="91" height="91" rx="27.5" fill="none" stroke={ring} strokeWidth="1.5" opacity="0.5" />
    </svg>
  )
}

const SCENES = {
  // Adventure Realm — night forest under a gold moon
  realm: (
    <Badge from="#1B2547" to="#0B0E20" ring="#FFD24A">
      <circle cx="72" cy="28" r="12" fill="#FFF4D6" />
      <circle cx="66" cy="24" r="10" fill="#1B2547" />
      <circle cx="24" cy="22" r="1.6" fill="#FFE58A" /><circle cx="40" cy="16" r="1.2" fill="#FFE58A" />
      <circle cx="52" cy="30" r="1.2" fill="#FFE58A" /><circle cx="18" cy="40" r="1.2" fill="#FFE58A" />
      <path d="M0 78 Q30 60 55 74 Q80 86 100 72 L100 100 L0 100 Z" fill="#141B3D" />
      <g>
        <path d="M30 82 L22 82 L26 66 Z" fill="#2FBF71" /><path d="M31 76 L21 76 L26 62 Z" fill="#3ED47F" /><rect x="24.5" y="82" width="3" height="6" fill="#7A5800" />
        <path d="M52 86 L42 86 L47 66 Z" fill="#249b5b" /><path d="M53 79 L41 79 L47 60 Z" fill="#2FBF71" /><rect x="45.5" y="86" width="3" height="7" fill="#7A5800" />
        <path d="M78 84 L70 84 L74 70 Z" fill="#2FBF71" /><rect x="72.5" y="84" width="3" height="6" fill="#7A5800" />
      </g>
    </Badge>
  ),
  // Star Palace — pastel castle in the clouds
  sky: (
    <Badge from="#E9D8FF" to="#FFD9EC" ring="#F472B6">
      <circle cx="76" cy="26" r="8" fill="#FFF1B8" /><circle cx="76" cy="26" r="12" fill="#FFF1B8" opacity="0.4" />
      <path d="M20 22 l1.6 3.4 3.6.4-2.7 2.5.7 3.6-3.2-1.8-3.2 1.8.7-3.6-2.7-2.5 3.6-.4z" fill="#FFFFFF" />
      <ellipse cx="24" cy="74" rx="16" ry="7" fill="#FFFFFF" opacity="0.85" />
      <ellipse cx="74" cy="80" rx="18" ry="8" fill="#FFFFFF" opacity="0.85" />
      <g>
        <rect x="38" y="52" width="24" height="30" fill="#FFFFFF" />
        <rect x="34" y="46" width="8" height="36" fill="#FCE4F2" /><rect x="58" y="46" width="8" height="36" fill="#FCE4F2" />
        <path d="M32 46 L38 36 L44 46 Z" fill="#F472B6" /><path d="M56 46 L62 36 L68 46 Z" fill="#F472B6" />
        <path d="M44 52 L50 42 L56 52 Z" fill="#C0367F" />
        <rect x="46" y="66" width="8" height="16" rx="4" fill="#F9A8D4" />
        <rect x="36" y="54" width="4" height="5" rx="2" fill="#F9A8D4" /><rect x="60" y="54" width="4" height="5" rx="2" fill="#F9A8D4" />
      </g>
    </Badge>
  ),
  // Reef — waves, coral and a fish
  reef: (
    <Badge from="#7FE0D4" to="#0A3140" ring="#2DD4BF">
      <circle cx="26" cy="26" r="3" fill="#EAFBF7" opacity="0.7" /><circle cx="34" cy="18" r="2" fill="#EAFBF7" opacity="0.6" /><circle cx="20" cy="16" r="1.6" fill="#EAFBF7" opacity="0.5" />
      <path d="M60 40 q10 -6 16 2 q-4 4 -10 3 l4 5 -7 -2 z" fill="#FF8A66" />
      <circle cx="62" cy="43" r="2" fill="#0A3140" />
      <path d="M0 70 Q25 60 50 70 Q75 80 100 68 L100 100 L0 100 Z" fill="#0E4A56" />
      <path d="M0 80 Q25 72 50 80 Q75 88 100 78 L100 100 L0 100 Z" fill="#0A3140" />
      <g>
        <path d="M30 88 q-4 -14 2 -22 q2 8 4 0 q4 10 -1 22 z" fill="#FF8A66" />
        <path d="M52 90 q-3 -12 1 -18 q3 8 5 0 q2 10 -2 18 z" fill="#F472B6" />
      </g>
    </Badge>
  ),
  // Meadow — rolling hills, sun, flower and a butterfly
  meadow: (
    <Badge from="#CDEFA0" to="#EAF7D9" ring="#4D7C0F">
      <circle cx="74" cy="28" r="11" fill="#FDE68A" /><circle cx="74" cy="28" r="15" fill="#FDE68A" opacity="0.4" />
      <path d="M0 66 Q26 50 52 64 Q78 78 100 60 L100 100 L0 100 Z" fill="#A3E635" />
      <path d="M0 80 Q30 68 60 80 Q84 89 100 80 L100 100 L0 100 Z" fill="#65A30D" />
      <g transform="translate(26 66)">
        <rect x="-1.2" y="0" width="2.4" height="16" fill="#3A5F0B" />
        <circle cx="0" cy="-4" r="4" fill="#F472B6" /><circle cx="-5" cy="-1" r="4" fill="#F9A8D4" /><circle cx="5" cy="-1" r="4" fill="#F9A8D4" /><circle cx="0" cy="2" r="4" fill="#F9A8D4" /><circle cx="0" cy="-1" r="2.4" fill="#FFF1B8" />
      </g>
      <g transform="translate(60 30)">
        <ellipse cx="-3" cy="0" rx="3.4" ry="4.4" fill="#6D5BD6" /><ellipse cx="3" cy="0" rx="3.4" ry="4.4" fill="#A78BFA" />
        <rect x="-0.6" y="-4" width="1.2" height="8" rx="0.6" fill="#2A2550" />
      </g>
    </Badge>
  ),
}

export default function WorldEmblem({ theme = 'realm', size = 120, className = '' }) {
  return (
    <div className={className} style={{ width: size, height: size }}>
      {SCENES[theme] || SCENES.realm}
    </div>
  )
}
