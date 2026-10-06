// CSS-free helper so the theme contract is unit-testable under node:test.
export const THEMES = ['realm', 'sky', 'command']

/** Resolve a theme to a data-theme value, or null to inherit from an ancestor. */
export function resolveTheme(theme) {
  return THEMES.includes(theme) ? theme : null
}
