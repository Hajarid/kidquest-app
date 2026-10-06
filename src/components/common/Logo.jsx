import React from 'react'
import { motion } from 'framer-motion'
import { useLang } from '../../context/LangContext'

/**
 * KidQuest brand mark — a "quest star" badge blending the two worlds:
 * Adventure (emerald/gold) on one diagonal, Palace (violet/pink) on the other.
 * Renders crisp at any size; the wordmark is driven by the configurable app name.
 */
export function LogoMark({ size = 56, className = '', animated = true, glow = true }) {
  const id = React.useId()
  const Star = animated ? motion.path : 'path'
  const starProps = animated
    ? {
        initial: { scale: 0.8, rotate: -8 },
        animate: { scale: 1, rotate: 0 },
        transition: { type: 'spring', stiffness: 200, damping: 12 },
        style: { transformOrigin: '32px 33px' },
      }
    : {}

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="KidQuest-Logo"
      style={glow ? { filter: 'drop-shadow(0 8px 22px rgba(109,91,214,0.45))' } : undefined}
    >
      <defs>
        <linearGradient id={`${id}-badge`} x1="6" y1="58" x2="58" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--brand-emerald)" />
          <stop offset="0.45" stopColor="var(--brand-violet)" />
          <stop offset="1" stopColor="var(--brand-rose)" />
        </linearGradient>
        <linearGradient id={`${id}-star`} x1="32" y1="14" x2="32" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--brand-gold-hi)" />
          <stop offset="1" stopColor="var(--brand-gold)" />
        </linearGradient>
        <radialGradient id={`${id}-shine`} cx="0.32" cy="0.26" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="17" fill={`url(#${id}-badge)`} />
      <rect x="3" y="3" width="58" height="58" rx="17" fill={`url(#${id}-shine)`} />
      <rect x="3.75" y="3.75" width="56.5" height="56.5" rx="16.25" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.5" />
      <Star
        {...starProps}
        d="M32,16 L36.11,27.34 L48.17,27.75 L38.66,35.16 L42.0,46.75 L32,40 L22.0,46.75 L25.34,35.16 L15.83,27.75 L27.89,27.34 Z"
        fill={`url(#${id}-star)`}
        stroke="#ffffff"
        strokeOpacity="0.85"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect x="13.5" y="45" width="4.5" height="4.5" rx="1" fill="var(--brand-emerald)" />
      <path d="M48 14 l1.4 3.1 3.1 1.4 -3.1 1.4 -1.4 3.1 -1.4 -3.1 -3.1 -1.4 3.1 -1.4 Z" fill="#ffffff" fillOpacity="0.92" />
    </svg>
  )
}

/**
 * Full lockup: mark + wordmark + optional tagline.
 * `variant="light"` for dark backgrounds, `variant="dark"` for light backgrounds.
 */
export default function Logo({
  size = 56,
  variant = 'light',
  showTagline = false,
  className = '',
  animated = true,
}) {
  const { t } = useLang()
  const wordClass =
    variant === 'light' ? 'text-gradient-brand' : 'text-brand-deep'
  const tagClass = variant === 'light' ? 'text-white/60' : 'text-parent-muted'

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <LogoMark size={size} animated={animated} />
      <div className="leading-none text-start">
        <div
          className={`font-display ${wordClass}`}
          style={{ fontWeight: 700, fontSize: size * 0.55, letterSpacing: '-0.5px' }}
        >
          {t('app.name')}
        </div>
        {showTagline && (
          <div className={`font-quick ${tagClass}`} style={{ fontSize: size * 0.22, marginTop: 2 }}>
            {t('app.tagline')}
          </div>
        )}
      </div>
    </div>
  )
}
