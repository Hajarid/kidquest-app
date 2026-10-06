// CSS-free progress math so it's unit-testable under node:test.

/** Clamp value into [0, max] then return percent 0..100. Safe for max<=0/NaN. */
export function progressPercent(value, max) {
  const m = Number(max)
  if (!Number.isFinite(m) || m <= 0) return 0
  const v = Math.min(Math.max(Number(value) || 0, 0), m)
  return (v / m) * 100
}
