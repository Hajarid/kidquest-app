# Phase 1 Audit — Current Hardcoded Styles

**Implements:** `03-implementation-plan.md` Phase 1, Step 1 (audit) · informs Step 2 (`tokens.css` per `01-vision-and-design-system.md` §1.3).
**Method:** static grep sweep of `src/**/*.jsx`, `src/styles/global.css`, `tailwind.config.js`, `index.html`.
**Date:** 2026-05-25.
**"Hardcoded" = ** any colour (hex/rgba/gradient), font family, font size, spacing, radius, shadow, or z-index expressed as a literal value in a component or stylesheet rather than referenced from a single token source (`tokens.css`).

> **Headline:** there is **no `tokens.css`**. Design values live in **three** competing places — (1) the Tailwind theme in `tailwind.config.js` (44 named colours + fonts + shadows), (2) a partial set of CSS custom properties in `global.css`, and (3) literal hex/rgba/gradients inline in components. The two SVG scenes (`PalaceView`, `BiomeMap`) hold the deepest hardcoding. Fonts are loaded from **Google at runtime**, which violates §1.1.5 / §3.4.

---

## 1. Per-file scorecard

| File | hex | rgba() | gradients | TW arbitrary `[…]` | inline font | Maps to surface |
|---|--:|--:|--:|--:|--:|---|
| `src/components/girl/PalaceView.jsx` | 36 | 1 | 0 | 0 | 3 (Quicksand) | Princess Map (§2.3) |
| `src/components/boy/BiomeMap.jsx` | 12 | 8 | 0 | 9 | 0 | Explorer Map (§2.3) |
| `src/components/common/Logo.jsx` | 11 | 1 | 0 | 0 | 0 | Shared brand |
| `src/pages/Home.jsx` | 2 | 2 | 2 | 7 | 0 | Profile Picker (§2.1) |
| `src/pages/Login.jsx` | 2 | 0 | 1 | 0 | 0 | Auth/Register |
| `src/pages/BoyAdventureMap.jsx` | 2 | 0 | 1 | 6 | 0 | Explorer (§2.2) |
| `src/pages/GirlStarPalace.jsx` | 1 | 2 | 2 | 1 | 0 | Princess (§2.2) |
| `src/components/common/CelebrationModal.jsx` | 2 | 0 | 0 | 0 | 0 | Shared (§1.8) |
| `src/components/boy/QuestList.jsx` | 0 | 1 | 0 | 6 | 0 | Explorer quests (§2.2) |
| `src/components/girl/RoyalDuties.jsx` | 0 | 1 | 0 | 2 | 0 | Princess duties (§2.2) |
| `src/pages/ParentDashboard.jsx` | 0 | 1 | 0 | 2 | 0 | Parent (§2.6) |
| `src/components/common/ResetTimer.jsx` | 0 | 0 | 0 | 1 | 0 | Shared |
| `src/components/common/PinLock.jsx` | 0 | 0 | 0 | 1 | 0 | Parent gate (§2.5) |
| `src/styles/global.css` | 12 lines | 46 lines | 8 | — | n/a | All (component classes) |
| `tailwind.config.js` | 44 (named) | 2 | — | — | 6 families | All (theme source) |
| `index.html` | — | — | — | — | 6 families (Google CDN) | All |

Totals in `.jsx`: **~68 hex**, **~18 rgba**, **6 gradients**, **~35 Tailwind arbitrary-value utilities**, **3 inline `fontFamily`**.

---

## 2. Colours

### 2.1 The de-facto colour tokens (in JS, not `tokens.css`) — `tailwind.config.js`
44 named colours across four palettes. These are "tokens" in spirit but live in JS and are consumed as Tailwind class names (`bg-craft-gold`, `text-palace-twilight`, …), so they can't be themed by CSS-variable override the way §1.3 requires.

| Palette | Count | Spec theme (§1.3) | Notes |
|---|--:|---|---|
| `craft.*` (dirt, grass, gold, diamond, panel, dark, …) | 15 | **Realm** (Explorer) | `craft.gold #FCDB05` ≈ spec `--color-accent #FFD24A` (differs) |
| `palace.*` (pink, lavender, rose, twilight, ink, …) | 14 | **Sky** (Princess) | `rose`/`twilight` already darkened for AA in v1 |
| `parent.*` (primary, success, danger, bg, …) | 11 | **Command** | spec accent is `#A78BFA`; current primary `#4F46E5` |
| `brand.*` (night, deep, violet, glow) | 4 | shared front-door | duplicated in `global.css` `:root` |

➡ **Action (Step 2):** every one of these becomes a `--color-*` entry in `tokens.css`; Tailwind's `theme.colors` is then redefined to *reference* the CSS vars (`gold: 'var(--color-accent)'`) so utilities and tokens can't diverge.

### 2.2 Literal hex inline in components (highest priority)
- **`PalaceView.jsx` — 36 hex.** Two constant arrays (`ROOM_LAYOUT` colours `ROOM_VISUALS`, lines ~14–22) plus deep SVG `fill`/`stroke` literals for the castle (lines ~262–383: `#FFD700`, `#8B4513`, `#DAA520`, `#FF69B4`, `#4A2800`, greys `#999/#ccc/#ddd`). SVG fills can't read CSS vars via class — will need `fill="var(--token)"` or `currentColor` strategy.
- **`BiomeMap.jsx` — 12 hex + 8 rgba.** SVG gradients/sky (`#241a4a`,`#15213e`,`#0d2a4a`), gold trail (`#7FB347/#FCDB05/#FFB627`), node border `#0e1422`, plus rgba road/scrim strokes.
- **`Logo.jsx` — 11 hex.** The brand-mark SVG gradient stops (`#2FBF71`,`#6D5BD6`,`#FF7AB6`,`#FCDB05`,…). These are *brand-identity* constants — candidate for a small `--brand-*` token group rather than theme tokens.
- **Page background gradients (literal):** `Home.jsx:94,116`, `GirlStarPalace.jsx:55`, `BoyAdventureMap.jsx:45`, `Login.jsx`(via `brand-aurora`). 6 `linear-gradient`/`radial-gradient` strings total. Map to `--color-bg-page` per theme (§1.3 already specifies the Realm/Sky/Command page backgrounds).

### 2.3 `rgba()` literals
- **`global.css` — 46 rgba lines.** Almost all are shadow/inset/scrim values inside the component classes (`pixel-border`, `pixel-btn`, `palace-card`, `palace-btn`, `glass`, `brand-aurora`, scrollbar). These should resolve to `--shadow-*` / `--color-*` tokens.
- **`BiomeMap.jsx` — 8 rgba** (trail strokes, scrims, glow), **Home/GirlStarPalace/RoyalDuties/QuestList/ParentDashboard** — 1–2 each (drop-shadows, overlays).

### 2.4 Tailwind arbitrary colour utilities
- `border-[#0e1422]` — `Home.jsx`, `BoyAdventureMap.jsx` (Realm node outline).
- `shadow-[0_6px_12px_rgba(200,162,232,0.6)]` etc. — `Home.jsx`, `RoyalDuties.jsx`, `QuestList.jsx`, `BiomeMap.jsx` (5 instances).
- `shadow-[inset_0_2px_4px_rgba(0,0,0,0.02)]` — `ParentDashboard.jsx`.

---

## 3. Typography

### 3.1 Runtime Google Fonts — **VIOLATION of §1.1.5 / §3.4**
`index.html:11-13` loads **6 families from `fonts.googleapis.com`/`gstatic.com`** at runtime: `Baloo 2, Cairo, Fredoka, Inter, Press Start 2P, Quicksand`.
➡ **Action (Phase 1):** remove the `<link>`, self-host woff2 (subset) in `/public/fonts`, declare `@font-face` in `tokens.css`/global. Also reconcile families with §1.4:

| Role | Current | Spec §1.4 | Gap |
|---|---|---|---|
| Realm display | Press Start 2P ✓ | Press Start 2P | none |
| Sky display | **Baloo 2 / Quicksand** | **Fredoka** | switch |
| Command/body | Inter ✓ | Inter | none |
| Arabic | **Cairo** | **IBM Plex Sans Arabic** | switch |

### 3.2 Font families in `tailwind.config.js` (6 keys)
`minecraft, display(Fredoka), palace(Baloo 2/Quicksand), quick(Quicksand), parent(Inter), arabic(Cairo)` → collapse to spec's three roles (Display per theme / Body Inter / Arabic Plex) as font tokens.

### 3.3 Inline `fontFamily` in SVG
`PalaceView.jsx:204,228,335` hardcode `fontFamily="'Quicksand', …"` in SVG `<text>`. Must route through the Arabic-aware font token (these labels can contain Arabic room names).

### 3.4 Hardcoded font sizes (no type scale exists)
~14 arbitrary text sizes: `text-[8px]` (×9: BoyAdventureMap, QuestList, Home, ResetTimer, BiomeMap), `text-[9px]`, `text-[10px]` (×4 BiomeMap), `text-[15px]` (×4). §1.3 defines spacing/radius/shadow/motion/z tokens but **no font-size scale** — see Gaps §7.1.

---

## 4. Spacing, radius, shadow, motion, z-index

- **Spacing:** mostly Tailwind utilities (`p-3.5`, `gap-2`, `mt-5`) — fixed to Tailwind's 0.25rem grid (compatible with the spec's 4px grid but not referencing `--space-*`). Literal px: `min-h-[500px]` (ParentDashboard), `max-w-[110px]` (BiomeMap), `pixel-bg` 34px grid (global.css), and **computed inline sizes** (`Logo.jsx` `size*0.55`; `BiomeMap.jsx` node `52/60px`, `W/H/NODES` viewBox geometry — *layout geometry, not design tokens*, see §7.3).
- **Radius:** Tailwind `rounded-{xl,2xl,3xl,full}` throughout + literal radii in `global.css` (`pixel-border` 10px, `parent-card` 18px, `palace-card` 24px, `palace-btn` 30px). Map to `--radius-{sm,md,lg,pill}`.
- **Shadow:** `global.css` already defines `--elev-1..4` (good) but components also use Tailwind `shadow-elev-*`, `boxShadow` tokens in config, and arbitrary `shadow-[…]`. Spec names them `--shadow-1..3` + `--shadow-glow` (rename, §7.2).
- **Motion:** `global.css` defines `--dur-fast/normal/slow` + `--ease-out/spring`; Tailwind `animation`/`keyframes` duplicate float/twinkle/etc. Spec names are `--duration-fast/base/slow`, `--ease-out/spring` (rename, §7.2).
- **Z-index:** ad-hoc `z-0/z-10/z-20/z-50` across pages. No scale. Spec wants `--z-base/raised/overlay/toast`.

---

## 5. Token-name collisions to resolve in Step 2
The current `global.css` `:root` already has partial tokens whose **names differ from §1.3**:

| Current (global.css) | Spec §1.3 | Decision |
|---|---|---|
| `--dur-fast/normal/slow` | `--duration-fast/base/slow` | adopt spec names |
| `--ease-out/spring` | `--ease-out/spring` | match ✓ |
| `--elev-1..4` | `--shadow-1..3` + `--shadow-glow` | adopt spec names |
| `--brand-night/deep/violet/glow` | (front-door brand) | keep as `--brand-*`, not in §1.3 theme table — propose §7.4 |

---

## 6. Recommended tokenization order (to satisfy the Phase-1 done-when)
"All four current surfaces render via tokens; no hardcoded hex in component files." Suggested small-PR sequence after `tokens.css` lands:
1. **Shared/global** — `global.css` component classes (`pixel-*`, `palace-*`, `parent-*`, `glass`, `brand-aurora`) → vars. Unblocks everything.
2. **Profile Picker** — `Home.jsx` + `Logo.jsx`.
3. **Parent gate** — `PinLock.jsx` (also Phase-2 target; tokens only here).
4. **Explorer/Realm** — `BoyAdventureMap.jsx`, `QuestList.jsx`, `CoinCounter`, `ResetTimer`, then **`BiomeMap.jsx`** (SVG — hardest).
5. **Princess/Sky** — `GirlStarPalace.jsx`, `RoyalDuties.jsx`, then **`PalaceView.jsx`** (SVG, 36 hex — hardest).
6. **Shared FX** — `CelebrationModal.jsx`, `Login.jsx`.

> SVG note: `fill`/`stroke` can't consume CSS vars via class. Plan: use `fill="var(--token)"` directly, or set `color:` on the `<svg>` and use `fill="currentColor"` for single-colour glyphs. Multi-stop gradients (`Logo`, `BiomeMap`) keep literal stops but pull from a documented `--brand-*` group.

---

## 7. Spec gaps found during the audit (proposed `/docs` edits — not silent divergence)
1. **No type-size scale in §1.3.** Components need ≥6 sizes (currently 8/9/10/15px + Tailwind defaults). *Propose:* add `--text-2xs … --text-2xl` tokens to §1.3, with §1.4's 1.5/1.15 line-heights.
2. **Token-name collisions** (§5). *Propose:* §1.3 note that `--duration-*` supersedes the legacy `--dur-*` and `--shadow-*` supersedes `--elev-*`, so the migration is unambiguous.
3. **SVG/layout geometry isn't a design token.** Map viewBox constants (`W/H/NODES`) and node radii are *composition geometry*. *Propose:* §1.3 explicitly scope out SVG coordinate constants from the "no hardcoded values" rule.
4. **`--brand-*` front-door colours** (Logo/aurora) aren't in the §1.3 theme table. *Propose:* add a small theme-independent "Brand" token group.
5. **`prefers-color-scheme`** (§3.1) has no defined behaviour given themes are per-profile (Sky=light, Realm/Command=dark). *Propose:* clarify or drop.

---

## 8. Blocking decision still open
`tokens.css` (Step 2) is framework-agnostic and can proceed now. **Steps 3–4 (primitive components, `<Icon>`) are blocked** on the stack decision raised in kickoff review: TypeScript + CSS-modules + Storybook (per working agreement) vs. the project's actual plain-JSX + Tailwind + Vite + no-test reality. Need a ruling before authoring components.
