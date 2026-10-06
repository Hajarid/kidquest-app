// CSS-free helpers for ScoreBadge so they're unit-testable under node:test.

export const VARIANTS = {
  coin: { icon: 'coin', color: 'var(--coin-color)', unit: 'coins' },
  star: { icon: 'star', color: 'var(--star-color)', unit: 'stars' },
  heart: { icon: 'heart', color: 'var(--kq-purple)', unit: 'hearts' },
}

/** Resolve a variant, falling back to coin. */
export function badgeMeta(variant) {
  return VARIANTS[variant] || VARIANTS.coin
}

/**
 * Format a score with Western numerals (0123) everywhere — even in Arabic UI,
 * kids should see the same digits across themes (§1.4.3). Forcing 'en-US'
 * guarantees Western digits + grouping regardless of the app/runtime locale.
 */
export function formatScore(value) {
  const n = Number(value)
  return (Number.isFinite(n) ? n : 0).toLocaleString('en-US')
}
