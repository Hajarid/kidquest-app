// CSS-free helper so the tone contract is unit-testable under node:test.
export const TONES = ['default', 'celebrate']

/** Resolve a tone, falling back to 'default' for unknown values. */
export function resolveTone(tone) {
  return TONES.includes(tone) ? tone : 'default'
}
