# `src/styles` — design tokens & theme resolution

## Files
- **`tokens.css`** — the single source of truth for every design value (colour, spacing, radius, shadow, motion, type, z-index). Implements `docs/01-vision-and-design-system.md` §1.3.
- **`global.css`** — base resets, accessibility (focus rings, reduced-motion), and the *legacy* component classes (`pixel-*`, `palace-*`, `parent-*`, `glass`, …). These are being migrated to consume tokens, file by file, in later Phase-1 PRs.

## The rule (non-negotiable)
`tokens.css` is a **public API**. Any new design value goes through a `tokens.css` change **before** it is used in a component. No new raw hex/rgba/px in components — reference a token. If you need a value that doesn't exist, add the token here first (and, if it's a new *kind* of value, propose the matching `docs/01…§1.3` edit).

## How a theme resolves
Tokens cascade like any CSS custom property. There are three themes, defined as **token overrides** (not separate stylesheets):

| Theme | `data-theme` | Legacy class | DB `theme` value |
|---|---|---|---|
| **Realm** (Explorer) | `data-theme="realm"` | `.theme-minecraft` | `'minecraft'` |
| **Sky** (Princess) | `data-theme="sky"` | `.theme-palace` | `'palace'` |
| **Command** (Parent/Admin) | `data-theme="command"` | `.theme-parent` | n/a |

1. `:root` holds all **theme-independent** tokens (spacing, radius, shadow, motion, type, z, brand, currency) **plus** the **Command (dark)** theme as the safe default — so any unthemed surface (loaders, the front door before a profile is chosen) is still legible.
2. A themed ancestor element overrides the colour/`--font-display` tokens for its subtree. Components only ever read `var(--color-…)` / `var(--font-…)`, so the *same* component renders correctly in any theme.
3. Both selectors are supported on purpose: new code should set `data-theme`, but the existing app already puts `.theme-minecraft` / `.theme-palace` / `.theme-parent` on its containers. Supporting the legacy classes means we **don't rename the DB `theme` values** ('minecraft'/'palace') — that would be a data-model change, which is out of scope without explicit approval.

```html
<!-- new, preferred -->
<main data-theme="sky"> … </main>
<!-- legacy, still works -->
<main class="theme-palace"> … </main>
```

## Wiring
`tokens.css` is imported **once** at the app root (`src/main.jsx`), before `global.css`, so the variables exist before any rule that reads them. It defines variables only — it renders nothing and changes no component, so adding it is visually a no-op until components start consuming the tokens.

## Motion & accessibility
- All durations come from `--duration-fast|base|slow`. Under `prefers-reduced-motion: reduce`, `tokens.css` collapses those to `~0ms`, so token-driven animation is disabled globally. Components doing JS/transform animation must still provide their own reduced-motion fallback (§3.3).
- `--shadow-glow` references the active theme's `--color-accent-glow`, so glows recolour per theme automatically.
- `prefers-color-scheme` is **not** wired: themes are chosen per kid profile (Sky is light, Realm/Command are dark), not by the OS. See `docs/_audit/phase1-current-styles.md` §7.5 for the proposed spec clarification.

## Tailwind relationship (planned, not yet done)
The project currently also defines colours/fonts/shadows in `tailwind.config.js`. The migration target is to make Tailwind's `theme` **reference these CSS variables** (e.g. `colors.accent: 'var(--color-accent)'`) so utilities and tokens can't drift. Until that PR lands, prefer `var(--token)` in CSS/`style` over Tailwind arbitrary values for any *new* code.

## Extensions to §1.3 (ratified in Phase 1)
Now part of `docs/01-vision-and-design-system.md` §1.3, sourced from `docs/_audit/phase1-current-styles.md` §7:
- **Type-size scale** `--text-pixel … --text-2xl` (§1.4 fixes line-heights but had no size scale).
- **Brand group** `--brand-*` (theme-independent front-door / Logo identity colours).
- **`--color-accent-glow`** per theme (consumed by `--shadow-glow`).
- AA-contrast bumps to `--color-locked` (0.35→0.55) and Sky `--color-text-muted` (`#9683B5`→`#7A6699`) so locked/muted text clears 4.5:1 (§1.7).
