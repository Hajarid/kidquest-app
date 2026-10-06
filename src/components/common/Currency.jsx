import React from 'react'
import { useLang } from '../../context/LangContext'
import { formatNumber } from '../../lib/format'
import coinEssential from '../../assets/coins/ess.png'
import coinPowerup from '../../assets/coins/power.png'
import coinKindness from '../../assets/coins/kind.png'
import heartImg from '../../assets/coins/heart.png'

// LANTERN currency (§6). The coin is the illustrated brand asset (a minted
// coin badge, glow-tinted per quest category) rather than a flat glyph —
// Essential/Power-Up/Kindness each get their own glow (blue/orange/purple),
// falling back to the Essential coin wherever no category applies (wallet
// balances, shop costs). Star keeps the token-driven SVG (no star asset
// shipped). Decorative by default; the amount carries the meaning, wrapped
// in <bdi> for correct bidi in Arabic.

const CATEGORY_COIN = {
  essential: coinEssential,
  powerup: coinPowerup,
  kindness: coinKindness,
}

export function Coin({ size = 24, className = '', title, category }) {
  const src = CATEGORY_COIN[category] || coinEssential
  return (
    <img
      src={src} alt={title || ''} width={size} height={size} className={className}
      style={{ display: 'inline-block', objectFit: 'contain' }}
      aria-hidden={title ? undefined : 'true'}
    />
  )
}

export function Star({ size = 24, className = '', title }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className}
      role={title ? 'img' : undefined} aria-hidden={title ? undefined : 'true'}
      aria-label={title}>
      <path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.9 6.1 20.3l1.3-6.5L2.5 9.3l6.6-.8z"
        fill="var(--star-shade)" transform="translate(0 0.6)" />
      <path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.9 6.1 20.3l1.3-6.5L2.5 9.3l6.6-.8z"
        fill="var(--star-face)" />
      <path d="M12 5l1.6 3.4 3.6.4-2.7 2.4" fill="var(--star-hi)" opacity="0.85" />
    </svg>
  )
}

// Bonus-hearts reward (Kindness quests only) — the illustrated heart badge,
// same "real coin art, not a flat glyph" treatment as <Coin>.
export function HeartCoin({ size = 24, className = '', title }) {
  return (
    <img
      src={heartImg} alt={title || ''} width={size} height={size} className={className}
      style={{ display: 'inline-block', objectFit: 'contain' }}
      aria-hidden={title ? undefined : 'true'}
    />
  )
}

// Renders the right currency for a theme by key ('coin' | 'star' | 'heart').
// `category` (quest_category) picks the glow-tinted coin when currency is 'coin'.
export function CurrencyIcon({ currency = 'coin', size = 24, className = '', title, category }) {
  if (currency === 'star') return <Star size={size} className={className} title={title} />
  if (currency === 'heart') return <HeartCoin size={size} className={className} title={title} />
  return <Coin size={size} className={className} title={title} category={category} />
}

// Pill: icon + locale-formatted amount. The wallet/coin-chip primitive.
export function CoinChip({ currency = 'coin', value, size = 19, className = '', category }) {
  const { lang } = useLang()
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold tabular-nums ${className}`}
      style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-text)' }}
    >
      <CurrencyIcon currency={currency} size={size} category={category} />
      <bdi>{formatNumber(value, lang)}</bdi>
    </span>
  )
}
