# DESIGN DIRECTION: LANTERN — the Questlings design language (Lumo the Firefly, light-as-progress)

*Selected 2026-07-05 by a 3-concept design panel (Storybook Atlas, Juicebox Royale, LANTERN) scored by three judges — parent, product designer, implementing engineer. **LANTERN won 3–0.** This is the implementation-ready spec for Phase 2 of IMPROVEMENT-PLAN.md.*

## Why this direction won

All three judges independently picked LANTERN (Concept 3), and for the same structural reason: it is the only concept whose imagery strategy actually rides the token architecture the way themes do. One neutral sticker-flat icon set on theme-tinted squircle tiles means N themes never multiply icon assets; one mascot built from brand tokens collapses the biggest AI-consistency risk to a single commissionable object; and 'light-as-progress' is a real brand mechanic (streaks raise the world's light level, finishing the day brightens the sky) rather than borrowed decoration. Its strictly-ordered phases mean the shipped product matches the spec — 95% flat beats 70% painted for one developer.

This final direction keeps LANTERN's skeleton and grafts in every steal-worthy idea the judges converged on: from Juicebox Royale — the commissioned style sheet as the first spend, the wax-seal stamp shared between kid completion and parent approval, the fill-vs-text accent token split that makes AA regressions impossible, Arabic-Indic digits via Intl+<bdi>, the live self-completing landing demo, streak-break kindness, and server-side PIN; from Storybook Atlas — never-gray-out-dreams reward psychology, approval-state-as-world-object (a paper lantern parked in the kid's sky, on-motif), Morning/Afternoon/Evening chapters with the mascot asleep on future ones, the RTL-as-theater transition direction, the emoji→slug migration plan with passthrough, and CI-enforced asset budgets with the hardwareConcurrency gate.

Judge concerns are resolved head-on: single-mascot blandness → Lumo gets four cheap per-world accessory overlays (scarf/cloud-puff/snorkel/flower-crown) so each world feels inhabited differently without multiplying the commission; light-motif dark bias → light-native themes express progress as bloom-and-sparkle (defined per-theme --world-glow), not luminance; toddler-skew for 10–12s → de-gambled quest tiers (Spark/Glow/Beacon — brighter light for bigger quests, no loot vocabulary, no mystery boxes); theme-flood jank → gated behind hardwareConcurrency with a crossfade fallback. Font churn is rejected: exactly one font file is added (Baloo Bhaijaan 2 Arabic display), one deleted (Press Start 2P).

---

# LANTERN — Final Design Specification
### KidQuest / "Questlings" · one light, four worlds, two registers

**North star:** the kid app feels like a Headspace-grade illustrated night-world where progress literally makes things brighter; the parent app feels like a calm indigo SaaS you'd trust with your family's reward economy. One brand, two registers, one token system.

**Four hard content rules (non-negotiable):**
1. **No emoji anywhere in product UI.** Every image is a drawn SVG/webp/Lottie asset. A legacy passthrough renderer exists only during migration.
2. **Never gray-out dreams.** Unaffordable rewards keep full color and show a coin-gap chip ("12 more!"). Desaturation is banned in the shop.
3. **Every empty/error state is a Lumo character beat**, never a blank card.
4. **Streak breaks are met with encouragement, never punishment.** No lost-streak shaming copy, ever.

---

## 1. Brand & naming

- **Mascot: Lumo the Firefly** — round firefly-lantern spirit. Body deep-indigo `#2A2550` (the brand accent-soft — he is literally built from brand tokens so he belongs on every theme), glowing gold belly `#FFD24A`, rose cheeks `#FF7AB6`, stubby wings, huge eyes.
- **Per-world accessory overlays** (resolves "single mascot = less per-world personality"): Realm = explorer scarf + tiny lantern staff; Sky = cloud-puff collar; Reef = snorkel + bubble; Meadow = flower crown. These are 4 separate SVG layers composited over the same 6 poses — one commission, four personalities.
- **Worlds (de-gendered, DB values keep `minecraft`/`palace` aliases):**
  - **REALM** — deep night + gold (evolves current Realm; native dark)
  - **SKY** — bloom pastel + rose (evolves current Sky; native light)
  - **REEF** — ocean + teal (new; native light)
  - **MEADOW** — forest + leaf (new; native light)
- **COMMAND** — parent SaaS, indigo, becomes **light-first** (dark remains the mode toggle).
- Brand front-door aurora group (`--brand-night #0F0A1E`, `--brand-deep #1B1140`, `--brand-violet #6D5BD6`, `--brand-glow #A78BFA`, `--brand-rose #FF7AB6`, `--brand-gold #FCDB05`, `--brand-gold-hi #FFF1B8`) is **kept untouched** — it is already the strongest asset.
- Legacy glyph `⛃` is **deleted** from DashboardHome.jsx, DutyManager.jsx, RewardManager.jsx, BiomeMap.jsx — replaced by the `<Coin/>` component (§6).

---

## 2. Token contract changes (`src/styles/tokens.css`)

**DELETE:** `--text-pixel` (line 62), the Press Start 2P `--font-display` override (line 127), the `@font-face` in fonts.css, and the woff2 file. Type floor: **14px kid screens, 12px parent screens** (`--text-2xs` 10px is deprecated; allowed only for uppercase-tracked parent micro-labels, never kid).

**ADD to the theme contract (every theme block must define):**
```css
--color-accent-text;   /* AA-safe accent for text/links on card bg — the fill/text split */
--color-accent-hi;     /* lighter accent: gradient tops, fills on dark */
--color-accent-deep;   /* candy-button bottom bevel, ~18–22% darker than accent */
--surface-line;        /* 1px hairline borders (replaces heavy shadows on light) */
--world-glow;          /* radial ambient behind hero art, per-theme calibrated */
--streak-ember;        /* flame color for streak lanterns */
```
**ADD to `:root`:**
```css
--text-3xl: 2.5rem;  /* 40px, lh 1.1  — hero coin totals */
--text-4xl: 3.25rem; /* 52px, lh 1.05 — landing headline */
--radius-xl: 28px;   /* hero cards, bottom sheets */
--ease-pop: cubic-bezier(0.2, 1.8, 0.4, 1);  /* celebration scale pops */
--chart-1: #6D5BD6; --chart-2: #14B8A6; --chart-3: #F59E0B;
--chart-4: #EC4899; --chart-5: #94A3B8;   /* max 5 categorical series, ever */
/* Currency (theme-independent) */
--coin-face: #FFD24A; --coin-shade: #D9960F; --coin-hi: #FFEFAF;
--coin-keyline: rgba(138,91,0,.12);
--star-face: #F472B6; --star-hi: #FBCFE8; --star-shade: #C0367F;
```
Existing motion tokens (`--ease-out`, `--ease-spring`, `--duration-fast/base/slow` 120/220/480ms) and the reduced-motion collapse are kept as-is. Existing radius/spacing/z scales kept.

**AA enforcement rule baked into the contract:** `--color-accent` may be used for **fills and icons only**; any accent-colored *text* must use `--color-accent-text`. Lint rule: grep CI check forbidding `color: var(--color-accent)` in component CSS.

---

## 3. Palettes — exact hex, every theme, both modes

### REALM (native dark — night + gold)
| Token | Dark (native) | Light |
|---|---|---|
| bg-page | `linear-gradient(180deg,#0B0E20 0%,#141B3D 100%)` | `#FDFBF3` |
| bg-card / elev | `#1A1F3A` / `#242A4D` | `#FFFFFF` / `#FFF8DD` |
| text-primary | `#FFD24A` (headers only) | `#7A5800` |
| text-body / muted | `#E6E8F2` / `#8B92B0` | `#2A2410` / `#6B6248` |
| accent (fill) | `#FFD24A` | `#B88600` |
| accent-text | `#FFD24A` | `#7A5800` |
| accent-hi / deep | `#FFE58A` / `#A66B00` | `#FFD24A` / `#8A6400` |
| accent-soft | `#5C4A1F` | `#FFF1B8` |
| accent-glow | `rgba(255,210,74,.45)` | `rgba(255,210,74,.35)` |
| success / warning / danger | `#4ADE80` / `#FBBF24` / `#F87171` | `#15803D` / `#B45309` / `#B91C1C` |
| surface-line | `rgba(255,255,255,.08)` | `#EDE7D4` |
| world-glow | `radial rgba(255,210,74,.18)` | `radial rgba(255,210,74,.12)` |
| streak-ember | `#FF9D5C` | `#D97706` |
| locked | `rgba(230,232,242,.55)` | `rgba(42,36,16,.55)` |

Realm dark headers additionally get `text-shadow: 0 0 24px var(--color-accent-glow)` — the night-glow treatment replaces the deleted pixel-font identity.

### SKY (native light — bloom pastel + rose)
| Token | Light (native) | Dark (twilight) |
|---|---|---|
| bg-page | `linear-gradient(180deg,#E9D8FF,#FFD9EC)` | `linear-gradient(180deg,#2D1B4E,#4A1F3A)` |
| bg-card / elev | `#FFFFFF` / `#FFF6FD` | `#2A1A40` / `#3A2455` |
| text-primary / body | `#3A1F5C` / `#3A1F5C` | `#FCE4F2` / `#FBE6F0` |
| muted | `#7A6699` | `#C0A8D8` |
| accent (fill) | `#F472B6` | `#F472B6` |
| **accent-text** | **`#C0367F`** (4.6:1 on white — `#F472B6` is ~2.6:1 and banned as text) | `#F9A8D4` |
| accent-hi / deep | `#F9A8D4` / `#C0367F` | `#F9A8D4` / `#9D2463` |
| accent-soft | `#FCE4F2` | `#5C2D49` |
| success / warning / danger | `#15803D` / `#B45309` / `#B91C1C` | `#4ADE80` / `#FBBF24` / `#F87171` |
| surface-line | `#F3E8F6` | `rgba(255,255,255,.08)` |
| world-glow | `radial rgba(244,114,182,.14)` | `radial rgba(244,114,182,.20)` |
| streak-ember | `#F472B6` | `#F9A8D4` |

### REEF (new — ocean; native light)
| Token | Light (native) | Dark |
|---|---|---|
| bg-page | `linear-gradient(180deg,#D9F3FF,#C9F0E8)` | `linear-gradient(180deg,#06202B,#0A3140)` |
| bg-card / elev | `#FFFFFF` / `#EAFBF7` | `#0C2B38` / `#123848` |
| text-primary / body | `#0B4A5C` / `#123B47` | `#DFF7F2` / `#DFF7F2` |
| muted | `#4E7280` | `#9CC6CB` |
| accent (fill) | `#14B8A6` | `#2DD4BF` |
| accent-text | `#0F766E` | `#2DD4BF` |
| accent-hi / deep | `#2DD4BF` / `#0B5F55` | `#7FF0DF` / `#0E8F7A` |
| accent-soft | `#CFF5F0` | `#0F4A44` |
| success / warning / danger | `#15803D` / `#B45309` / `#B91C1C` | `#4ADE80` / `#FBBF24` / `#F87171` |
| surface-line | `#DCEFE9` | `rgba(255,255,255,.08)` |
| world-glow | `radial rgba(45,212,191,.14)` | `radial rgba(45,212,191,.20)` |
| streak-ember | `#F59E0B` | `#FFB454` |

### MEADOW (new — forest; native light)
| Token | Light (native) | Dark |
|---|---|---|
| bg-page | `linear-gradient(180deg,#EAF7D9,#FFF4C9)` | `linear-gradient(180deg,#0E1A0C,#16240F)` |
| bg-card / elev | `#FFFFFF` / `#F3FBE4` | `#182A14` / `#21361B` |
| text-primary / body | `#2F4A0E` / `#26330F` | `#EDF7DF` / `#DDEBC9` |
| muted | `#5F6E43` | `#9DB183` |
| accent (fill) | `#4D7C0F` | `#A3E635` |
| accent-text | `#4D7C0F` (5.1:1 on white) | `#A3E635` |
| accent-hi / deep | `#A3E635` / `#3A5F0B` | `#C8F169` / `#65A30D` |
| accent-soft | `#E4F5C6` | `#2C3F1E` |
| success / warning / danger | `#15803D` / `#B45309` / `#B91C1C` | `#4ADE80` / `#FBBF24` / `#F87171` |
| surface-line | `#E3EED2` | `rgba(255,255,255,.08)` |
| world-glow | `radial rgba(132,204,22,.12)` | `radial rgba(163,230,53,.18)` |
| streak-ember | `#D97706` | `#FFB454` |

**Light-motif on light themes** (resolves the dark-bias concern): on light-native surfaces "brighter" is expressed as *bloom* — the all-done finale adds gold sun rays + sparkle particles and saturates the backdrop's flower/coral accents, instead of raising luminance. `--world-glow` is calibrated per theme above so glows read on both modes.

### COMMAND (parent — light-FIRST; dark is the toggle)
| Token | Light (new default) | Dark (existing, kept) |
|---|---|---|
| bg-page | `#F7F8FC` | `#0E1124` |
| bg-card / elev | `#FFFFFF` / `#F1F3FB` | `#1A1F3A` / `#242A4D` |
| text-primary / body | `#1B1140` / `#1F1A35` | `#FFFFFF` / `#E6E8F2` |
| muted | `#5C5A78` | `#8B92B0` |
| accent / accent-text | `#5A47C9` / `#5A47C9` | `#A78BFA` / `#A78BFA` |
| accent-hi / deep | `#8B7BE8` / `#46389F` | `#C4B5FD` / `#6D5BD6` |
| accent-soft | `#E6E1F9` | `#2A2550` |
| success / warning / danger | `#15803D` / `#B45309` / `#B91C1C` | `#4ADE80` / `#FBBF24` / `#F87171` |
| surface-line | `#E8EAF6` | `rgba(255,255,255,.08)` |

Command light cards use **1px `--surface-line` borders + `--shadow-1` only** — no heavy shadows. Semantic green `#15803D` is reserved for approvals/money.

---

## 4. Typography

- **DELETE Press Start 2P** entirely (file, @font-face, token, every 8px label). Realm's identity moves to the gold night-glow treatment.
- **Display (all kid themes + brand + landing): Fredoka** 500/600/700 (already self-hosted). Card titles 500 18–20px; section headers 600 24px; screen titles 600 32px; hero coin totals 600 40px (`--text-3xl`); landing 700 52px (`--text-4xl`).
- **UI/body: Inter** 400/500/600 (already self-hosted), lh 1.5. `font-variant-numeric: tabular-nums` on **every** counter, timer, table, chart axis, and money figure.
- **Arabic body: IBM Plex Sans Arabic** 400/500/700 (already self-hosted), kid body lh 1.65.
- **Arabic display: Baloo Bhaijaan 2** 500/700 (SIL OFL, self-hosted woff2, Arabic subset ~50KB) — the rounded sibling of Fredoka. Bound through the token system: `:lang(ar), [dir="rtl"] { --font-display: 'Baloo Bhaijaan 2', var(--font-arabic); }`. Arabic display sizes run one step smaller (40→36, 52→44) with lh 1.3 because Baloo sits taller. **QA gate:** native-speaker legibility review at display sizes before ship; fallback is IBM Plex Sans Arabic 700 headings.
- **Parent (Command): Inter only.** Fredoka appears solely in empty-state headlines and the logo — that restraint is what separates "trustworthy SaaS" from "kid app for adults". Display = Inter 600 with `letter-spacing: -0.01em`. No new Latin font families (rejects Concept 2's Nunito/Plus Jakarta churn: net font payload = −1 file +1 file).
- **Scale:** 12 / 14 / 16 / 20 / 24 / 32 / 40 / 52. Kid minimum 14px, parent minimum 12px.
- **Digits:** all counts flow through one `formatNumber(value, locale)` helper — Arabic-Indic digits via `Intl.NumberFormat('ar-EG')` for kid-facing coin counts in the AR locale, always wrapped in `<bdi>`. Timestamps via `Intl.RelativeTimeFormat` in both locales.

---

## 5. Imagery system — "Sticker-flat"

**One locked style across all four worlds + parent + landing:**
- Filled vector shapes; **no strokes** except an 8%-opacity darker keyline.
- Exactly **3 tones per object**: base, base −18% lightness (shade), base +22% (highlight).
- Single top-left 45° light source. Every corner rounded ≥16% of shape width. Gently inflated proportions.
- Every icon sits on a 25%-padded **squircle tile filled with the active theme's `--color-accent-soft`** — this is the core trick: ONE world-neutral icon set recolors itself across all N themes via tokens. New themes never multiply icon assets.
- Ships as SVGO-cleaned SVG <6KB each (icons/mascot/avatars/medallions) or webp (backdrop layers). PNG and emoji are banned.

**Delivery pipeline:** extend the existing sprite contract — add slugs to `ICON_NAMES` in `src/components/Icon/names.js`, keep the `DIRECTIONAL` mirror set, merge into `/public/icons/sprite.svg` (budget ≤60KB gz). New `<IllustratedIcon name="make-bed" size={56}/>` component renders tile + icon; a legacy shim maps stored emoji → slugs so screens migrate incrementally (see §11 migration).

---

## 6. Full asset production list

| # | Asset | Count | Format | Source |
|---|---|---|---|---|
| 0 | **Character/style sheet** — Lumo 6 poses (wave, cheer, sleep, think, point, gentle-sad) × 2 expressions + 4 world accessory overlays + 3 sample duty icons establishing the 3-tone ramp | 1 sheet | vector | **Commissioned FIRST, $150–300, week 1** — the style-reference anchor for ALL AI generation (highest-leverage spend) |
| 1 | Duty icons: make-bed, brush-teeth-am, brush-teeth-pm, wash-face, wash-hands, bath, brush-hair, get-dressed, tidy-room, tidy-toys, shoes-away, pack-schoolbag, homework, read-book, quran-reading, prayer, quiet-time, practice-music, practice-sport, drink-water, eat-breakfast, eat-veggies, set-table, clear-dishes, load-dishwasher, wipe-table, take-out-trash, laundry-basket, fold-clothes, water-plants, feed-pet, walk-pet, help-sibling, kindness-act, screen-time-off, lights-out, vacuum, sweep, help-cook, garden-help | 40 | SVG <6KB | Recraft w/ style lock → Figma 3-tone cleanup → SVGO |
| 2 | Reward icons: ice-cream, cookie, movie-night, popcorn, screen-time, game-hour, park, pool, bike-ride, playdate, sleepover, stay-up-late, pick-dinner, eat-out, small-toy, big-toy, stickers, book-pick, art-supplies, game-night, camping, zoo-trip, day-out, allowance | 24 | SVG | same pipeline (no "mystery box" — no gambling-adjacent items) |
| 3 | Coin + Star currency SVGs, sizes 16/20/24/32 | 2 × 4 | SVG | **hand-drawn in Figma (~2h)** — too important to generate |
| 4 | Lumo pose SVGs (6 poses × 2 expressions, from the sheet) + accessory overlays | 12 + 4 | SVG | traced from commissioned sheet |
| 5 | Lumo Lotties: idle blink-bob (≤80KB), lantern-lift celebration (≤150KB), chest-open (≤150KB) | 3 | dotLottie | commissioned or LottieFiles recolor, $150–400 |
| 6 | Companion avatars (replace gendered emoji avatars): fox, panda, dino, axolotl, owl, cat, robot, dragon × normal + celebrating | 16 | SVG | Recraft w/ style lock |
| 7 | Biome/room medallions replacing 🌲💎🏜️🌊🔥🐉 + palace set — 6 per theme × 4 themes, mapped to existing `coinsRequired` 0/30/80/150/250/400 in `defaultData.js` | 24 | SVG | Recraft batch |
| 8 | World backdrops: **sky layer = token-driven CSS/SVG gradient (free in both modes)** + mid landmass + near foreground as webp, pre-baked per mode: 4 themes × 2 layers × 2 modes | 16 | webp ≤120KB/theme/mode | AI-paint → hand-slice in Figma → Squoosh |
| 9 | Landing: 2 pre-blurred aurora ribbon SVGs, 4 world preview cards (reuse backdrops), 6s device webm of coin flight | ~7 | SVG/webp/webm | assembled |
| 10 | Fonts: +Baloo Bhaijaan 2 500/700 Arabic subset (~50KB); −Press Start 2P | net 0 | woff2 | Google Fonts, self-host |

**Budget: ~$500–1,500 cash, 3–5 solo-dev weeks.** Reject any AI asset needing >10min cleanup. **CI-enforced weight budgets (size-limit):** sprite ≤60KB gz; ≤250KB decoded imagery per screen; first kid-screen load ≤250KB (sprite + one backdrop + one Lumo pose); non-active worlds lazy-loaded with LQIP.

---

## 7. Components

**QUEST CARD** — 24px radius (`--radius-lg`+), card bg, 1px `--surface-line`. Inline-start: 56px `<IllustratedIcon>` squircle tile with a 3px progress ring. Title Fredoka 600 18px. Inline-end: CoinChip. **Quest tiers** (de-gambled rarity — the counterweight against toddler-skew, framed inside the light motif): **Spark** (default, plain) · **Glow** (20+ coins: 1.5px gradient border `accent→accent-hi` + tiny gem dot) · **Beacon** (50+: slow 8s border shimmer, animated via pseudo-element *opacity*, never box-shadow). No loot language, no mystery mechanics. **Done state:** green sweep fills inline-start→inline-end (RTL-aware), then a **wax seal** stamps in (rotate −30°→−12°, scale 1.4→1, 300ms `--ease-pop`), card squashes scaleY(.96) and springs back, then compresses to 72% height into the "Done today" group. **Pending-approval state:** 2px amber dashed ring + mini Lumo peeking over the corner.

**WAX SEAL** — one shared component. The **same seal** appears when the kid completes a quest and when the parent approves it (parent side: smaller, calmer, on the row). One physical gesture binding the two sides of the app.

**CURRENCY** — `<Coin size={16|20|24|32}/>` + `<Star/>` SVG components kill `⛃` everywhere. **CoinChip** = pill on `--color-accent-soft`, coin SVG + Fredoka 600 tabular numeral (Arabic-Indic in AR). **Wallet** = fixed header CoinChip; every balance change count-up animates via Framer Motion `animate()` and the chip springs 1→1.15→1.

**JOURNEY BAR** — 12px rounded track in `accent-soft`, fill gradient `accent→accent-hi`, **Lumo's glowing head (20px) rides the leading edge**; 6 milestone dots (the existing coinsRequired thresholds) pop scale 1→1.2→1 when passed. Below it: **7 streak lantern chips**, one flame lit per consecutive day in `--streak-ember`; day 7 doubles Lumo's glow for the session.

**BUTTONS** — kid "candy": ≥52px tall, radius 16, accent fill with a 3px `--color-accent-deep` bottom edge; press = edge collapses + `scale(.96) translateY(2px)` 120ms, release overshoots 1.02 on `--ease-spring`; 3px offset focus ring. Secondary = `accent-soft` fill + `accent-text` label. Parent: flat 10px-radius SaaS solid/ghost/outline, 40px, Inter 600 14px.

**DUTY CHAPTERS** — kid quest list grouped **Morning / Afternoon / Evening** (Fredoka 600 chapter headers); future chapters show Lumo asleep on the header until scrolled into their time window. (UX win adopted from Storybook Atlas *without* multiplying sky art.)

**MODALS** — bottom sheets on mobile (`--radius-xl` 28px top, drag handle, spring y-in stiffness 260/damping 24), centered 28px cards on desktop. Celebration/empty sheets have Lumo overlapping the top edge by 24px. One scrim `rgba(14,17,36,.6)`, **zero backdrop-filter on kid screens**.

**REWARD SHOP** — shelf layout: cards on a 2px shelf line with ellipse shadow, price = CoinChip tag, grouped by price band ("Little treats / Big adventures"). **Affordable:** soft accent-glow pulse (4s, transform/opacity) + gold candy "Get it!" button. **Unaffordable: full color kept** + coin-gap chip "12 more!" (never gray, never locked-padlock). **Redeem:** coin tag arcs into the wallet, a perforated golden ticket tears off — and the reward becomes a **glowing paper lantern parked in the kid's world-header sky** until the parent approves (approval state as a world object, on the light motif). The same ticket object drops into the parent's approval queue in realtime.

**PARENT COMPONENTS** — KPI stat tiles (white card, 1px `--surface-line`, Inter 600 28px tabular numeral, 40px SVG sparkline in `--chart-1`, delta chip in `#15803D`); **Approval queue** = swipe/click card stack (child avatar chip, duty icon tile, optional photo-proof slot; swipe inline-end = approve + wax seal + tiny coin burst; inline-start = return with note; bulk "Approve all"; optimistic with undo toast); ActivityLog rows with avatar chips + illustrated icons; charts rebuilt on `--chart-1..5` (Recharts: rounded bars radius 4, gridlines `#E8EAF6`, white tooltips, 12px Inter axes) replacing all hand-rolled bars. Skeleton loaders, never spinners.

---

## 8. Motion spec — "weighty candy"

**Contract:** existing tokens only — `--duration-fast` 120 / `--duration-base` 220 / `--duration-slow` 480, `--ease-out`, `--ease-spring`, plus new `--ease-pop`. Framer springs: standard `{type:'spring', stiffness:260, damping:22}`, celebration `{stiffness:300, damping:15}`. Everything squashes on press (.96) and overshoots on release (1.02); nothing moves linearly.

**What moves:**
1. **Coin flight** — 3–5 coin sprites arc a quadratic bezier from card to wallet, 600ms, 60ms stagger, transform-only; bezier control points **mirror in RTL**; wallet squash + count-up.
2. **List entrances** — 40ms stagger, y 12→0 + fade, capped at 8 items.
3. **Shared-element quest open** — map node tile scales into the sheet header via Framer `layoutId`.
4. **Theme flood** — picker worlds float as tilting cards; choosing floods the screen via circular `clip-path` reveal from the fingertip, 480ms. **Gated:** `hardwareConcurrency > 4` and no reduced-motion; fallback = 220ms crossfade.
5. **World-header parallax** — 3 layers translate at 0.2×/0.5×/1× scroll speed, transform-only, **shipped static-first**; parallax is progressive enhancement behind the same gate.
6. **Ambient life** — max 2 looping CSS keyframe elements per scene (Realm fireflies, Sky drifting petals, Reef bubbles, Meadow butterflies), opacity/transform only.
7. **Lumo idle Lottie** — plays only on-screen (IntersectionObserver), paused otherwise; parent side is 10× calmer (120ms fades; spring only on approve/decline).
8. **Haptic** — `navigator.vibrate(30)` on celebrations (feature-detected).

**Perf budget (cheap-Android law):** transform+opacity ONLY — never animated box-shadow/filter/layout; glows ship as pre-blurred assets or pseudo-element opacity; max ONE backdrop-filter per screen, ZERO on kid screens; dotLottie ≤150KB, max 1 playing, webp poster fallback; confetti ≤80 particles from a 6-shape SVG sprite (40 when `hardwareConcurrency<4`); added animation JS ≤40KB gz; must hold 60fps under 6× CPU throttle before merge. Reduced-motion: durations collapse via tokens AND ceremonies swap to static done-frames (seal appears, no flight) so feedback is never lost.

---

## 9. Signature moments (the "$10,000" beats)

1. **Coin flight** — the core loop made physical, dozens of times a day.
2. **Shared wax seal** — kid stamps completion; parent's approval stamps the *same seal*.
3. **All-done finale** — the world visibly brightens: Realm gains stars + fireflies, Sky gains a rainbow arc, Reef water sparkles, Meadow sun-blooms; Lumo lifts his lantern (Lottie), chest opens with shaped confetti; capped 2.5s, tap-to-skip.
4. **Biome unlock** — camera pans, path draws itself (`stroke-dashoffset`), medallion blooms from desaturated to full color with a glow pulse.
5. **Streak lanterns** — the streak lives in the scenery; day 7 doubles Lumo's glow. Streak break = Lumo gentle-encourage pose, kind copy.
6. **Reward lantern** — redeemed reward parks as a glowing paper lantern in the kid's sky until approved; kid and parent see the same ticket object.
7. **Theme flood** — picking a world floods the screen with its gradient from the fingertip.
8. **Morning/Afternoon/Evening chapters** with Lumo asleep on future chapters; time-of-day greeting in the child's language ("صباح الخير يا سارة!").
9. **RTL as theater** — screen transitions are dir-aware (the "page" advances right-to-left in Arabic); the landing hero has a live EN/عربي toggle that mirrors the whole product demo in 480ms.
10. **Inhabited micro-moments** — pull-to-refresh Lumo peek; swipe-to-approve; every empty/error state a Lumo beat.

---

## 10. Landing hero

Full-bleed brand aurora: `#0F0A1E→#1B1140` base, two pre-blurred SVG ribbons in `--brand-violet`/`--brand-rose` on a 20s transform loop (no backdrop-filter), sparse CSS star field. Headline Fredoka 700 52px — EN **"Chores become quests."** / AR **"الواجبات تتحول إلى مغامرات"** in Baloo Bhaijaan 2 700 44px — with a **live EN/عربي pill toggle** directly beneath that mirrors the entire hero RTL as a feature demo. Beside the headline (mirrored in RTL): a **live product demo, not a mockup** — three real quest-card components floating at −4°/2°/−1°, auto-completing every 3–4s so visitors watch seal-stamp → coin-flight → counter-roll on loop (IntersectionObserver-paused; static completed state under reduced-motion). Lumo leans against the demo with the idle-blink Lottie. Primary CTA: gold candy button `#FCDB05` on ink `#1B1140`, bevel `#C9A500` — "Start your family's quest — free"; secondary ghost "I'm a parent →". Below the fold: four world cards (Realm/Sky/Reef/Meadow) tilting on hover, then a parent-trust strip on white in Command indigo voice: approval screenshot, "You approve every coin", "English & عربي · No ads, ever."

---

## 11. Parent dashboard (Command)

Light-first premium SaaS (§3 palette). Desktop: 240px sidebar (logo, Home, **Approvals with count badge**, Quests, Rewards, Kids, Activity, Settings) → bottom tabs on phone. Home = 4 KPI tiles (Coins earned this week / Quests completed / Pending approvals / Active streaks — Inter 600 28px tabular + sparklines) → **Approval queue card stack front-and-center** → per-child weekly chart on the `--chart-1..5` ramp. Kids appear as companion-avatar chips, never emoji. **Lumo appears ONLY in empty states** ("No approvals — enjoy the quiet") and onboarding. Trust cues: full activity log, "You approve every coin" microcopy, PIN screen restyled as a clean keypad card. The unspoken message: playful enough to be the same brand, sober enough to trust with your family's reward economy.

---

## 12. Engineering carry-alongs (ship with the redesign)

1. **Server-side PIN verification** — parent PIN is currently verified client-side; move to a server endpoint with argon2-hashed PIN + rate limiting. Non-negotiable product-trust fix.
2. **Emoji→slug migration** — `duties.icon` / `rewards.icon` are `VARCHAR(10)` emoji (`server/schema.sql:30,53`, seeded in `server/routes/auth.js`): widen to `VARCHAR(40)`, map the seeded emoji to slugs, keep an emoji-passthrough fallback renderer during transition so existing rows never break.
3. **Theme enum migration** — add `reef`/`meadow` values; keep `minecraft`/`palace` legacy aliases in tokens.css; fix `Home.jsx` routing on `c.theme` values.
4. **De-gendering is code + copy, not just tokens** — rename `src/components/boy/` and `src/components/girl/` directories and components (RoyalDuties, PalaceView, BiomeMap) to world-neutral names; sweep EN/AR copy for "Princess"/"Royal".
5. **RTL discipline** — logical properties (`inline-start/end`) everywhere; `DIRECTIONAL` mirror set for chevrons/paths; coin-flight beziers and page-advance direction dir-aware; `<bdi>` around all numerals in AR strings.
6. **CI gates** — size-limit on sprite + per-screen imagery; the accent-as-text grep lint; 6× CPU-throttle manual QA checklist per release.

---

## 13. Risks & mitigations

1. **AI style drift** (#1 way this reads cheap again) → commissioned style sheet FIRST as the reference for every generation; written 3-tone/keyline spec; hard palette hexes; reject anything needing >10min cleanup.
2. **Lumo quality is binary** → the commission budget goes there first; Phases 1–2 ship without the mascot so he never blocks.
3. **Lottie/parallax jank on cheap Androids** → perf budget enforced in PR review; static-first with progressive enhancement behind the `hardwareConcurrency`/reduced-motion gate.
4. **Pixel-font removal erases Realm identity** → replaced by night-glow gold text-shadow + streak-light mechanic; validate with the kids before deleting files.
5. **Baloo Bhaijaan 2 pairing** → native-speaker review at display sizes; bidi/tabular-nums verification in RTL; fallback IBM Plex Sans Arabic 700.
6. **Scope creep (solo dev)** → phases strictly ordered and individually shippable; the project can stop after ANY phase and still look dramatically better. Phase 1 alone removes ~70% of the "2000" reading.
7. **Fredoka toddler-skew for 10–12s** → Beacon/Glow quest tiers, tabular game numerals, and the darker Realm/Reef worlds are the counterweight; verify with older kids.

---

## Implementation order (each phase individually shippable)

1. Phase 1a — Kill the cheap (tokens + type): delete Press Start 2P (fonts.css @font-face, woff2 file) and --text-pixel; extend tokens.css with --text-3xl/--text-4xl/--radius-xl/--ease-pop, the accent fill-vs-text split (--color-accent-text), --color-accent-hi/-deep, --surface-line, --world-glow, --streak-ember, chart ramp, currency tokens; self-host Baloo Bhaijaan 2 500/700 Arabic subset bound via :lang(ar)/[dir=rtl] --font-display; enforce 14px kid / 12px parent floors; Realm dark headers get the gold night-glow text-shadow
2. Phase 1b — Currency system: build <Coin>/<Star> (sizes 16/20/24/32) and <CoinChip>/wallet components hand-drawn in Figma; purge the ⛃ glyph from DashboardHome.jsx, DutyManager.jsx, RewardManager.jsx, BiomeMap.jsx; ship the formatNumber(locale) helper (Intl.NumberFormat('ar-EG') Arabic-Indic digits in <bdi>) and wallet count-up animation
3. Phase 1c (parallel, week 1) — Commission the Lumo character/style sheet ($150-300): 6 poses x 2 expressions + 4 world accessory overlays + 3 sample duty icons locking the 3-tone sticker-flat ramp; this sheet is the mandatory style reference for ALL later AI generation and blocks nothing else
4. Phase 2 — Core-loop feel: candy buttons (52px, --color-accent-deep bevel, press physics), quest card v2 (24px radius, 56px icon tile, Spark/Glow/Beacon tiers), wax-seal completion stamp, coin-flight ceremony with RTL-mirrored bezier, list-entrance staggers; static done-frames under reduced-motion
5. Phase 3 — Icon system + migration: generate 40 duty + 24 reward icons in Recraft against the style sheet, Figma 3-tone cleanup, SVGO to <6KB, extend ICON_NAMES/sprite.svg, ship <IllustratedIcon>; DB migration widening duties.icon/rewards.icon VARCHAR(10)->VARCHAR(40), map seeded emoji to slugs, keep emoji-passthrough fallback renderer
6. Phase 4 — Kid surfaces: reward shop v2 (never-gray-out, coin-gap '12 more!' chips, shelf layout, ticket redeem), Morning/Afternoon/Evening quest chapters, bottom-sheet modals, streak lantern chips under the journey bar
7. Phase 5 — Parent SaaS re-skin: Command flips light-first (white cards, 1px #E8EAF6 hairlines, Inter-only, indigo #5A47C9), KPI tiles + sparklines, approval queue card stack with the shared wax seal + bulk approve + undo toast, Recharts on --chart-1..5 replacing hand-rolled charts; MOVE PARENT PIN VERIFICATION SERVER-SIDE (argon2 + rate limit)
8. Phase 6 — Lumo integration: pose SVGs + 3 dotLotties (idle, lantern-lift, chest-open), mascot empty/error states everywhere (hard rule), time-of-day greeting in child's language, journey-bar head rider, streak-break encourage state, pull-to-refresh peek, vibrate(30) haptics
9. Phase 7 — Worlds: token-driven sky layers + 2 webp backdrop layers per theme/mode, 24 biome medallions replacing emoji BIOMES/PALACE_ROOMS, biome-unlock ceremony (path draw + medallion bloom), all-done brighten finale (dark=luminance, light=bloom), static-first parallax behind the hardwareConcurrency<=4 / reduced-motion gate
10. Phase 8 — Two new themes + de-gendering: Reef + Meadow token blocks (light+dark), theme-enum DB migration keeping minecraft/palace aliases, theme-flood picker (clip-path, crossfade fallback), rename src/components/boy|girl dirs and RoyalDuties/PalaceView/BiomeMap to world-neutral names, EN/AR copy sweep, 8 companion avatars replace emoji avatars
11. Phase 9 — Landing hero: aurora + star field, live self-completing quest-card demo (IntersectionObserver-paused), EN/Arabic live RTL mirror toggle, gold candy CTA, four tilting world cards, parent trust strip
12. Phase 10 — Delight + hardening: reward-lantern parked in the kid's sky until approval (shared ticket object), size-limit CI budgets (sprite <=60KB gz, <=250KB decoded/screen), accent-as-text lint, 6x CPU-throttle QA on real cheap Android, Arabic native-speaker display-font review, WCAG AA + RTL full pass

---

*A browser-viewable mockup of this direction (landing hero + kid Realm screen + parent Command panel) was built alongside this spec.*
