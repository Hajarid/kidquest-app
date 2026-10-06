import { BIOMES, PALACE_ROOMS, REEF_STOPS, MEADOW_STOPS } from './defaultData'

// Normalize a progression list (biomes / rooms) to the shape the unified
// WorldMap consumes: { id, name, icon, coinsRequired, description }.
const milestones = (arr) => arr.map(m => ({
  id: m.id,
  name: m.name,
  icon: m.icon,
  coinsRequired: m.coinsRequired ?? m.starsRequired ?? 0,
  description: m.description,
}))

// ============================================================================
// Theme registry — the single seam for "one app, N worlds".
//
// Each child row carries a `theme` string (a DB value). That value resolves to
// one entry here, which tells the UI how to render that child's world: which
// tokens.css palette to apply (`tokenTheme` → data-theme attribute), the
// emblem, the display font, the currency icon, and the i18n keys for labels.
//
// Adding a new world (e.g. Reef, Meadow in the LANTERN redesign) is ONE entry
// here + its token block in tokens.css + its world component in KidWorld's map.
// It no longer means forking the whole page tree.
//
// The DB values 'minecraft' and 'palace' are LEGACY keys kept as-is so no data
// migration is needed; their user-facing labels are de-gendered (see i18n
// theme.* keys). New worlds should use neutral keys from the start.
// ============================================================================

export const THEMES = {
  minecraft: {
    key: 'minecraft',
    tokenTheme: 'realm',          // -> <... data-theme="realm"> tokens.css palette
    avatar: '⛏️',       // ⛏️ default seed avatar
    nameFontClass: 'font-display',
    currency: 'coin',
    labelKey: 'theme.adventure',
    ctaKey: 'home.enterRealm',
    currencyLabelKey: 'home.coins',
    worldLabelKey: 'boy.map',        // tab label for the world/map view
    milestones: milestones(BIOMES),
  },
  palace: {
    key: 'palace',
    tokenTheme: 'sky',
    avatar: '👑',       // 👑
    nameFontClass: 'font-palace',
    currency: 'coin',
    labelKey: 'theme.palace',
    ctaKey: 'home.enterPalace',
    currencyLabelKey: 'home.coins',
    worldLabelKey: 'girl.palace',
    milestones: milestones(PALACE_ROOMS),
  },
  reef: {
    key: 'reef',
    tokenTheme: 'reef',
    emblem: null,                 // uses the illustrated <WorldEmblem> (no webp)
    avatar: '🐢',
    nameFontClass: 'font-display',
    currency: 'coin',
    labelKey: 'theme.reef',
    ctaKey: 'home.enterReef',
    currencyLabelKey: 'home.coins',
    worldLabelKey: 'world.reef',
    milestones: milestones(REEF_STOPS),
  },
  meadow: {
    key: 'meadow',
    tokenTheme: 'meadow',
    emblem: null,
    avatar: '🦊',
    nameFontClass: 'font-display',
    currency: 'coin',
    labelKey: 'theme.meadow',
    ctaKey: 'home.enterMeadow',
    currencyLabelKey: 'home.coins',
    worldLabelKey: 'world.meadow',
    milestones: milestones(MEADOW_STOPS),
  },
}

export const DEFAULT_THEME = 'minecraft'

// Never returns undefined — an unknown/legacy theme falls back to the default
// so a bad DB value can never blank a child's world.
export function resolveTheme(themeKey) {
  return THEMES[themeKey] || THEMES[DEFAULT_THEME]
}

// Ordered list families pick from at signup / when adding a child — a
// curated subset of THEMES, not all of them: Reef and Meadow stay in the
// registry so any existing child on those themes keeps working, but aren't
// offered as a choice for new children (two clear options beat four).
export const THEME_CHOICES = [THEMES.minecraft, THEMES.palace]
