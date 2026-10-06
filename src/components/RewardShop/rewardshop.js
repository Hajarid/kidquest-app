// CSS-free reward sectioning so it's unit-testable under node:test (§2.4).

/**
 * Split rewards by affordability against the current balance.
 * - affordable: cost <= balance (sorted cheapest first)
 * - saving:     cost > balance (sorted cheapest first = smallest gap first)
 * - almost:     the closest locked reward within 20% of affordability, or null
 */
export function splitRewards(rewards, balance) {
  const b = Number(balance) || 0
  const sorted = [...(rewards || [])].sort((a, b2) => a.cost - b2.cost)
  const affordable = sorted.filter(r => r.cost <= b)
  const saving = sorted.filter(r => r.cost > b)
  const almost = saving.find(r => (r.cost - b) <= r.cost * 0.2) || null
  return { affordable, saving, almost }
}

/** Coins/stars still needed to afford a reward. */
export function gapToAfford(cost, balance) {
  return Math.max(0, (Number(cost) || 0) - (Number(balance) || 0))
}
