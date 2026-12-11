# 03 - Implementation Plan

## 3.1 Phasing

Five phases. Each one ships independently — no big-bang redesign. Each phase has a "done when" line that's the only thing required to call it shipped.

### Phase 1 - Foundation (1 week)
The boring work that unblocks everything else.

- Extract `tokens.css` with all base + theme tokens from §1.3.
- Wire `prefers-color-scheme` and `prefers-reduced-motion` into theme resolution.
- Self-host Inter, Press Start 2P, Fredoka, IBM Plex Sans Arabic in `/public/fonts` (woff2, latin + arabic subset where applicable).
- Replace the current icon usage with a single sprite (`/public/icons/sprite.svg`) and an `<Icon name=…>` component.
- Set up `<AppShell>`, `<ScoreBadge>`, `<EmptyState>`, `<ProgressBar>` primitives.
- Visual regression baseline (Percy or a self-hosted equivalent — happy to run on the home server).

**Done when:** All four current themes render via tokens, no hardcoded hex values remain in component files.

### Phase 2 - Trust + safety (2–3 days)
The smallest, highest-impact phase. Ship before anything else user-facing.

- Remove the literal `Default PIN: 1234` string from the parent gate.
- First-run PIN flow.
- Recovery code generated at first run, stored encrypted, displayed once.
- Rate limiting on the PIN keypad.
- Re-skin parent gate in the Command theme.
- Skeleton loading after PIN success.

**Done when:** No PIN string is visible anywhere in production. First-run flow is mandatory.

### Phase 3 - Kid surfaces (1–2 weeks)
The visible redesign. This is where the app starts to feel like one app.

- Quest card states: pending / submitted / approved / locked.
- Score badge animation on award.
- Reset timer chip in the header.
- "Today" pill showing accumulated earnings.
- All-done celebration empty state.
- Map node states with proper contrast.
- "Your Journey" progress bar bug fix.
- Cost chips with currency icons on map nodes.
- Princess Palace fills viewport (parity with Explorer).
- Reward shop sections (Almost there / Affordable / Saving up / My redemptions).
- Reward purchase confirmation sheet.
- Wishlist toggle.
- Replace pixel-art icons on Explorer with themed icons from the unified set.

**Done when:** Both kid surfaces use the same component set, themed differently.

### Phase 4 - Localization + accessibility (1 week)
Quality pass. Done in parallel with Phase 3 once components exist.

- Full RTL pass: every screen mirrored when `dir="rtl"`.
- IBM Plex Sans Arabic used for any Arabic glyph regardless of theme.
- `<LangSwitcher>` shows both options.
- `<html lang="…" dir="…">` updates on language change.
- Arabic translations for every kid-facing string. Quest titles get an Arabic field in the parent editor.
- Focus rings on every interactive element.
- ARIA labels on every icon-only button.
- Contrast audit — every text/background pair ≥ 4.5:1.
- Reduced-motion fallbacks for all spring animations.

**Done when:** Lighthouse Accessibility ≥ 95 on every screen, and a manual screen-reader pass works.

### Phase 5 - Parent power tools (1 week)
The features that turn this from a chore tracker into a family OS.

- Re-skin parent dashboard in Command theme.
- New dashboard home view (replacing Approvals as default).
- Approvals queue with bulk approve + reject reasons.
- Day-grouped + filterable Activity log.
- Coins screen with primary UI for manual adjustments.
- Streak tracking (consecutive days with ≥ 1 approved quest per kid).
- Weekly summary view per kid.
- Reset Daily Tasks moved into a confirm-modal.
- Web push notifications when a kid submits a quest (PWA-grade).
- Optional: WebAuthn / passkey on the parent gate.

**Done when:** A parent can do everything from this dashboard that they previously did via the Activity log or manual SQL.

## 3.2 RTL specifics

A short list because it's where the rough edges hide.

- **`dir="rtl"` on `<html>`** when Arabic is active. Don't try to mirror by hand — let CSS logical properties (`margin-inline-start` etc) do the work.
- **Icons that imply direction** (back chevron, arrow on cards) must flip. Use `transform: scaleX(-1)` keyed off `[dir="rtl"]`, or maintain mirrored variants in the sprite.
- **Numerals stay Western** in kid UI (see §1.4) but Arabic-locale date/time formats are fine in the parent activity log (`٢٦ مايو`).
- **Mixed Latin/Arabic strings** ("Brush teeth / غسل الأسنان") render correctly because the font supports both. Don't smash them together with `\u200F` unless you've tested it.
- **Form inputs** keep their visual alignment matching the text direction. Numbers in PIN dots are not flipped.

## 3.3 Accessibility specifics

- Touch targets minimum 44×44px. The current top-bar chevron and home icon are ~32px — bump them.
- Focus visibility: 2px solid `var(--color-accent)` with 2px offset. Never `outline: none` without a replacement.
- `aria-live="polite"` region for the "Coins +N" announcement when a quest is approved.
- `role="button"` only on actual buttons. Quest cards as a whole should be `<button>`, not divs with click handlers.
- All animations respect `prefers-reduced-motion: reduce`. The celebration overlay degrades to a simple toast.

## 3.4 Performance budget

- Bundle: under 250KB JS gzipped for the kid surfaces. The parent dashboard can be larger but lazy-loaded.
- LCP under 2s on a mid-range Android over 4G — kids open this on iPads, parents on phones, both should feel instant.
- Self-host everything. No runtime calls to Google Fonts, no analytics, no third-party CDN. Keeps the privacy-first posture and removes network-dependence on the family LAN.

## 3.5 Testing

- **Visual regression** on every screen at three themes × two languages = six baselines per screen.
- **Playwright** end-to-end on: complete a quest → parent approves → kid sees approved state → kid redeems a reward → balance updates correctly.
- **Manual** screen-reader pass on the kid quest list once per phase.
- **Manual kid test.** Sit a child in front of it for 5 minutes per release, watch what they get stuck on, fix that thing first next time.

## 3.6 Risks and open questions

| Risk | Mitigation |
|---|---|
| Pixel-art lovers (incl. the developer) push back on losing the Realm aesthetic | Realm theme keeps pixel-art *display font* and gold-on-night palette; only the icon set changes |
| RTL pass uncovers a forest of hardcoded `margin-left`s | Phase 1 includes a sweep replacing physical properties with logical ones |
| WebAuthn complicates the self-hosted-on-LAN deployment | Make it opt-in; PIN is always the fallback |
| Notifications need HTTPS and a service worker | Already served over HTTPS via Cloudflare Tunnel; SW addition is small |
| Adding Arabic strings doubles the content surface area | Use one source-of-truth JSON per locale, write a script that fails CI if keys are missing in any locale |
| Two themes diverge again over time as one-off "just for this screen" hacks creep in | Treat tokens as a public API; any new token requires a PR to `tokens.css` first |

## 3.7 Ordered priority list

If the team has to pick just three things to ship first, in order:

1. **Remove the default-PIN exposure** (Phase 2). This is a free fix that closes a real hole.
2. **Quest card states** (part of Phase 3). The single biggest day-to-day usability win for kids — they finally see what's pending vs done.
3. **Parent re-skin + day-grouped Activity log** (parts of Phase 5). Turns the parent side from "admin panel" into "family dashboard".

Everything else is real, but those three deliver the most felt improvement per hour spent.
