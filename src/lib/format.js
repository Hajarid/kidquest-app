// Locale-aware number formatting (German build — grouped with '.' per de-DE).
export function formatNumber(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '0'
  try {
    return new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(n)
  } catch {
    return String(Math.round(n))
  }
}
