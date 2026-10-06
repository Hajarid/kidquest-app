# 01 — Vision and Design System

## 1.1 Product principles

These are the rules we'd want a new contributor to internalise before touching anything visual.

1. **One universe, two homes.** Explorer and Princess can feel different, but they must feel like they live in the same world. Today they look like two completely different apps.
2. **Kids drive, parents steer.** Kid-facing surfaces never need a parent. Parent-facing surfaces never confuse a kid. Authority is invisible until you need it.
3. **Earning is visible, spending is celebrated.** Every approved chore is a small moment. Every redemption is a bigger one. Empty states celebrate ("All quests done — see you tomorrow!"), not apologise.
4. **RTL is first-class.** Arabic and English are equal citizens. No mixed-direction strings rendered in fonts that lack Arabic glyphs.
5. **Self-hosted, no telemetry.** The app runs on the family server. We don't reach out to third-party fonts, analytics, or asset CDNs at runtime. Everything ships in the bundle or sits on the same domain.

## 1.2 The currency model — fix the labels, not the data

The Activity log makes it clear: internally there is **one currency**, called *coins*. Princess's UI calls them *stars*, and that's fine — kids relate to their own thing. But the data layer and parent-facing UI should standardise on coins. The rule is:

- **Storage and parent UI:** `coins`, integer, never negative below zero.
- **Kid display layer:** lookup table keyed on profile: `Explorer → "coins"`, `Princess → "stars"`, icon = ⛃ or ⭐ accordingly.
- **Pluralisation respects locale.** In Arabic, "5 نجوم" vs "1 نجمة" need the right form.

This is a pure presentation fix — no schema change.

## 1.3 Design tokens

All tokens live in a single CSS-variables file (`tokens.css`) imported once at the root and used by every component. Themes are token overrides, not separate stylesheets.

### Base tokens (theme-independent)

```css
/* Spacing — 4px grid */
--space-1: 4px;   --space-2: 8px;   --space-3: 12px;
--space-4: 16px;  --space-5: 24px;  --space-6: 32px;
--space-7: 48px;  --space-8: 64px;

/* Radius */
--radius-sm: 8px;
--radius-md: 14px;
--radius-lg: 20px;
--radius-pill: 999px;

/* Shadows — layered, never harsh on dark themes */
--shadow-1: 0 1px 2px rgba(0,0,0,0.08);
--shadow-2: 0 4px 12px rgba(0,0,0,0.12);
--shadow-3: 0 12px 32px rgba(0,0,0,0.18);
--shadow-glow: 0 0 24px var(--color-accent-glow);

/* Motion */
--ease-out: cubic-bezier(0.16, 1, 0.3, 1);
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
--duration-fast: 120ms;
--duration-base: 220ms;
--duration-slow: 480ms;

/* Z-index scale */
--z-base: 0;  --z-raised: 10;  --z-overlay: 100;  --z-toast: 1000;
```

### Theme tokens — three themes, one shape

| Token | Realm (Explorer) | Sky (Princess) | Command (Parent + Admin) |
|---|---|---|---|
| `--color-bg-page` | `#0E1124` (deep night) | `linear-gradient(180deg, #E9D8FF 0%, #FFD9EC 100%)` | `#0E1124` (matches kid theme) |
| `--color-bg-card` | `#1A1F3A` | `#FFFFFF` | `#1A1F3A` |
| `--color-bg-card-elev` | `#242A4D` | `#FFF6FD` | `#242A4D` |
| `--color-text-primary` | `#FFD24A` (accent, only for headers) | `#3A1F5C` | `#FFFFFF` |
| `--color-text-body` | `#E6E8F2` | `#3A1F5C` | `#E6E8F2` |
| `--color-text-muted` | `#8B92B0` | `#7A6699` ✱ | `#8B92B0` |
| `--color-accent` | `#FFD24A` (gold) | `#F472B6` (rose) | `#A78BFA` (indigo) |
| `--color-accent-soft` | `#5C4A1F` | `#FCE4F2` | `#2A2550` |
| `--color-accent-glow` | `rgba(255,210,74,0.45)` | `rgba(244,114,182,0.45)` | `rgba(167,139,250,0.45)` |
| `--color-success` | `#4ADE80` | `#34D399` | `#4ADE80` |
| `--color-warning` | `#FBBF24` | `#FBBF24` | `#FBBF24` |
| `--color-danger` | `#F87171` | `#F87171` | `#F87171` |
| `--color-locked` | `rgba(230,232,242,0.55)` ✱ | `rgba(58,31,92,0.55)` ✱ | `rgba(230,232,242,0.55)` |

✱ Ratified Phase 1: `--color-locked` (0.35→0.55) and Sky `--color-text-muted` (`#9683B5`→`#7A6699`) were raised from the original draft so locked/muted text clears 4.5:1 against its card background (§1.7). `--color-accent-glow` is the colour `--shadow-glow` (§1.3 base) consumes; it recolours the glow per theme.

### Currency tokens

```css
--coin-color: #FFD24A;        /* gold for Explorer */
--star-color: #F472B6;        /* rose-pink for Princess */
--coin-icon: url('/icons/coin.svg');
--star-icon: url('/icons/star.svg');
```

### Type scale (ratified — added in Phase 1)

§1.4 fixes line-heights but defined no size scale, yet components need ≥6 sizes. Pair these with §1.4's line-heights (1.5 body / 1.15 display):

```css
--text-pixel: 0.5rem;   /* 8px — Realm pixel-accent labels ONLY, never body */
--text-2xs: 0.625rem;   /* 10px */
--text-xs: 0.75rem;     /* 12px */
--text-sm: 0.875rem;    /* 14px */
--text-base: 1rem;      /* 16px */
--text-lg: 1.25rem;     /* 20px */
--text-xl: 1.5rem;      /* 24px */
--text-2xl: 2rem;       /* 32px */
```

### Brand tokens — theme-independent (ratified — added in Phase 1)

The cosmic front door and the dual-world Logo mark use a small identity palette that is **not** part of the per-profile theme system (it looks identical in every theme):

```css
--brand-night: #0F0A1E;   --brand-deep: #1B1140;
--brand-violet: #6D5BD6;  --brand-glow: #A78BFA;
--brand-emerald: #2FBF71; --brand-rose: #FF7AB6;
--brand-gold: #FCDB05;    --brand-gold-hi: #FFF1B8;
```

## 1.4 Typography

Three typefaces, no more. Self-hosted, woff2, subset.

| Role | Family | Where it appears |
|---|---|---|
| Display | **"Press Start 2P"** (Realm), **"Fredoka"** (Sky), **"Inter"** (Command) | Headers, score badges, quest titles in their respective themes |
| Body | **"Inter"** (all themes) | All paragraph text, buttons, form fields |
| Arabic | **"IBM Plex Sans Arabic"** (all themes) | Any Arabic glyph, in any theme. Display weights when in headers. |

**Rules:**

1. **No bitmap fonts for body text.** Press Start 2P is *only* used for headers and badge numerals in the Realm theme. Quest titles and any sentence longer than 3 words use Inter.
2. **Arabic always uses Plex Arabic regardless of theme.** "صلاة الفجر" rendered in Press Start 2P today is unreadable.
3. **Numerals: Western (0123) everywhere** for kid UI. Eastern Arabic (٠١٢٣) is too easy to misread for kids learning to count, and we want the same number visible across themes.
4. **Line height 1.5** for body, **1.15** for display.

## 1.5 Icon system — one set, two skins

The current app uses **pixel-art icons** for Explorer and **3D-style emoji** for Princess. Same chore, two icons. This is the most visible source of "two different apps" feeling.

**Decision: commit to one icon set, themed.**

Recommended path: **soft 3D illustrated icons** (think Streamline / Notion-style) as the canonical set. Reasons:

- Scales cleanly across sizes from 24px (sidebar) to 96px (celebration).
- Reads at a glance, which pixel art doesn't at small sizes.
- Already what Princess uses — Explorer is the one that needs to migrate.

For the Realm (Explorer) theme, render the same icons with:
- A subtle pixelated outline shader (CSS `image-rendering: pixelated` on a 2x sprite, or a 1px hard outline filter)
- Gold rim glow on the active item

This keeps the pixel-RPG *vibe* without making each icon a separate art commission.

**Icon library (minimum viable set):**

`brush-teeth, bowl, bed, prayer, pencil, book, teddy, plate, backpack, lock, unlock, coin, star, home, back, settings, shield, gift, map, sword, sparkle, moon, sun, flower, cloud, checkmark, cross, plus, minus, refresh, key, biometric`

Store as SVG sprites in `/public/icons/`, one file per icon, referenced via `<use href="#icon-xxx">`.

## 1.6 Component inventory

The redesign needs these reusable components. Each has one implementation, themed via tokens.

| Component | Used by |
|---|---|
| `<AppShell>` | All screens — top bar, optional sidebar, scroll container |
| `<ScoreBadge variant="coin|star">` | Kid header right-side, parent dashboard kid summary cards |
| `<TabBar>` | Kid screens — Quests/Map/Shop or Duties/Palace/Rewards |
| `<QuestCard state="pending|submitted|approved|locked">` | Quest/Duty lists |
| `<RewardCard state="affordable|locked|claimed">` | Reward shops |
| `<MapNode state="current|unlocked|locked" cost={n}>` | Adventure/Palace maps |
| `<ProgressBar value max label>` | "Your Journey" card, streak displays |
| `<Pinpad onSubmit>` | Parent gate |
| `<ApprovalRow kid duty value onApprove onReject>` | Parent approvals queue |
| `<ActivityRow type="completed|approved|rejected|adjust|redeem" data ts>` | Activity log |
| `<EmptyState icon title body cta?>` | Every list that can be empty |
| `<CelebrationOverlay variant="approval|unlock|redemption">` | Triggered after key events |
| `<LangSwitcher>` | Top bar, all screens |

## 1.7 Accessibility minimums

These are non-negotiable. Any PR that ships a regression on these gets blocked.

- **Contrast.** Body text ≥ 4.5:1 against its background, including in locked/dimmed states. Today's locked-state contrast on Princess Palace is ~2.5:1 — fails.
- **Touch targets.** All tappable elements ≥ 44×44px. The current PIN keypad and reward "Claim!" buttons are fine; the back/home arrows in the top bar are borderline.
- **Focus rings.** Every interactive element has a visible focus ring (2px solid `--color-accent`, 2px offset). Currently absent.
- **Reduced motion.** Respect `prefers-reduced-motion`. Replace any spring/scale animation with a fade.
- **Screen-reader labels.** Every icon-only button has an `aria-label`. The current "back" chevron in the kid header is unlabelled.
- **Lang attribute** on `<html>` updates when language switches, so screen readers and Arabic shaping work correctly.

## 1.8 Motion language

Three signature motions, used consistently:

- **Tap-bounce** (`--duration-fast`, `--ease-spring`): every press of a primary button gives a subtle 0.96 → 1.0 scale.
- **Reveal** (`--duration-base`, `--ease-out`): cards entering the list fade + translateY(8px → 0).
- **Celebrate** (`--duration-slow`, `--ease-spring`): the score badge bumps up to 1.15 and back, with a particle burst, every time coins are awarded.

Map unlock and reward redemption get a custom celebration overlay (see §1.6) — full-screen, dismissable, theme-coloured confetti or sparkles.
