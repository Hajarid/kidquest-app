// CSS-free state mapping so it's unit-testable under node:test.
export const QUEST_STATES = ['pending', 'submitted', 'approved', 'locked']

// Map the API task status → visual card state (§2.2).
export function resolveState(status) {
  if (status === 'approved') return 'approved'
  if (status === 'done') return 'submitted'   // done = submitted, awaiting parent approval
  if (status === 'locked') return 'locked'
  return 'pending'
}

// Quest tiers (LANTERN §7) — brighter light for bigger quests. De-gambled: no
// loot vocabulary, no mystery. Purely a legibility cue for coin weight.
//   Spark  = default          → plain card
//   Glow   = 20+ coins        → gradient border + gem dot
//   Beacon = 50+ coins        → gradient border + slow shimmer
export function resolveTier(value) {
  const n = Number(value) || 0
  if (n >= 50) return 'beacon'
  if (n >= 20) return 'glow'
  return 'spark'
}
