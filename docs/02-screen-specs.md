# 02 - Screen Specs

Audit and redesign direction for every surface in the app. Each section follows the same shape: **Current state → Issues → Target state → Acceptance criteria**.

---

## 2.1 Profile Picker (`/`)

### Current state
Dark cosmic background. "Questlings — Family Rewards Adventure" wordmark. "CHOOSE YOUR ADVENTURE!" subtitle. Four cards stacked: Explorer (Adventure Map, 35 coins), Princess (Star Palace, 14 stars), Parent Dashboard, Admin Dashboard. Arabic toggle top-left, Sign Out top-right. Version string at the bottom.

### Issues
1. Top-right Sign Out is too prominent — easy to tap by accident, especially on mobile.
2. The Arabic toggle is a single button; the language being switched *to* is implicit. New visitors don't know what language they're currently in.
3. Parent Dashboard and Admin Dashboard look identical to kid cards in weight. A child can tap them, hit a PIN gate, and feel locked out — better to make them visually a "staff entrance" without being scary.
4. Version string `Questlings v1.0` is orphaned. Move into an About modal accessible from Parent Settings.

### Target state
- Same overall composition. Keep the cosmic identity — this screen is the "front door" and earns its drama.
- Replace top-right Sign Out with a single avatar/profile-menu icon. Sign Out lives inside that menu, along with Settings, About, and Language.
- Replace the Arabic-only toggle with a `<LangSwitcher>` showing both labels: `EN | عربي`, current is highlighted.
- Parent and Admin cards get a subtle "staff" badge (small key icon top-right of the card) and slightly muted styling so they read as secondary.
- Kid cards get a tiny indicator if there are completed-but-pending-approval items waiting on the parent ("3 ready for review" badge on the Parent card, not on the kid card).

### Acceptance criteria
- [ ] Sign Out is at least 2 taps away.
- [ ] Language switcher always shows both options.
- [ ] Parent card surfaces unapproved-count when > 0.
- [ ] Kid card surfaces today's completion streak when > 0.

---

## 2.2 Kid Quest List — Explorer (`/quest`) and Princess (`/palace` Duties tab)

### Current state
Header: home icon + kid name + score badge. Tab bar: Quests/Map/Shop (or Duties/Palace/Rewards). List of quests grouped by time of day (Morning/Day/Night), each with icon, title, reward value, and a `DO IT!` / `Do it!` button. "Resets in HH:MM:SS" footer.

### Issues
1. **Every quest looks identical regardless of state.** A quest the kid already marked done (waiting for parent approval) still shows `DO IT!`. A quest approved earlier today shows `DO IT!`. There's no way to know progress.
2. **Bitmap font** on Explorer makes 3+ word titles hard to read and breaks completely for Arabic (صلاة الفجر).
3. **Reset timer** is informational but buried in the footer. It's actually a motivational tool — surface it.
4. **No empty state.** What happens when all 9 quests are complete? Currently unknown.
5. **No total-for-today summary.** Kid finishes 3 quests, score went from 30 → 39. The +9 swing should be felt.

### Target state

Quest card states (visual spec):

| State | Card style | Right side | Tap behaviour |
|---|---|---|---|
| Pending (not started) | Normal card, full opacity | `DO IT!` primary button | Marks as submitted, card animates to Submitted state |
| Submitted (awaiting parent approval) | Card with a soft amber outline, "Waiting for parent" caption under the title | Clock icon, no button | Disabled — only a parent can move this forward |
| Approved today | Card with a success-green outline, soft confetti on first paint | Checkmark badge with `+N` | Disabled, but visible all day so the kid sees their wins |
| Locked (e.g. age-gated future feature) | 35% opacity, lock icon | Lock icon | Disabled, with tooltip on hover |

Header changes:
- Score badge becomes the visual anchor — bigger, with the coin/star icon prominent.
- Add a small "Today" pill next to the score showing `+9` accumulated today, resetting each daily-reset.
- Reset timer moves into the header as a small clock chip on the right side.

Group headers (Morning/Day/Night):
- Keep icons. Add a "3/4 done" indicator per group.

Empty state when all done:
- Replace the list with a celebratory card: theme-coloured sparkles, "All quests done!" headline, reset timer prominent, and a "Visit the Map" or "Visit the Shop" CTA.

### Acceptance criteria
- [ ] Quest card has four distinct visual states implemented.
- [ ] Tapping `DO IT!` immediately moves the card to Submitted (optimistic), and rolls back if the API call fails.
- [ ] Score badge animates on award (see §1.8 Celebrate).
- [ ] Arabic quest titles render in Plex Arabic regardless of theme.
- [ ] All-done empty state ships.

---

## 2.3 Kid Map — Explorer Adventure Map (`/quest` Map tab) and Princess Star Palace (`/palace` Palace tab)

### Current state
"Your Journey" card at top with current node, next destination, "N coins to go", and a progress bar. Below: a vertical winding path with nodes — current (highlighted), and locked nodes showing a cost (150, 250, 400). Explorer fills the viewport; Princess is constrained inside a fixed-width box on a wider pastel canvas.

### Issues
1. **Progress bar in "Your Journey" appears empty** even when partway to the next unlock. Either it's bugged or it's keyed off a different metric than the text claims.
2. **Locked node labels are nearly invisible** (especially on Princess). The lock state communicates "broken" rather than "earn more to unlock".
3. **Cost numbers (150, 250, 400)** have no currency icon — they could be anything.
4. **Princess map is boxed.** Looks like an embedded iframe rather than a first-class part of the screen.
5. **No "what's at this location" preview.** Kids see icons but can't read the names of locked locations clearly enough to dream about them.

### Target state

`<MapNode>` states:

| State | Visual |
|---|---|
| Current | Theme-coloured glow ring, full-saturation icon, label always visible |
| Unlocked, past | Faded-but-visible (60% opacity), label visible, small checkmark badge |
| Locked, next | Lock icon, cost chip prominent with coin/star icon, label visible at 75% opacity |
| Locked, far | Lock icon, cost chip, label at 50% opacity (still readable, ≥ 4.5:1) |

"Your Journey" card:
- Progress bar is correctly bound to `coinsToNext / costOfNext` (fix the bug).
- Replace "70 coins to go" copy with both a count and a percentage: `70 coins to go (12%)`.
- Add a small icon of the destination node so the kid sees what they're working towards.

Layout:
- Princess Palace fills the viewport identically to Explorer.
- Both maps support vertical scroll and pinch-zoom on touch devices.
- Tap on any node opens a small sheet: name, cost, lock state, and a "Set as goal" button (see §2.5 below).

### Acceptance criteria
- [ ] Progress bar calculation matches the text.
- [ ] Locked node labels pass contrast at ≥ 4.5:1.
- [ ] Cost chips show a currency icon.
- [ ] Princess map fills the same area Explorer's does.
- [ ] Tap-to-preview sheet works on both maps.

---

## 2.4 Kid Reward Shop — Explorer (`/quest` Shop tab) and Princess (`/palace` Rewards tab)

### Current state
"Reward Shop" / "Royal Rewards" title. Flat list of rewards each with icon, name, cost, and `GET!` / `Claim!` button if affordable or a lock icon if not. First entry is a placeholder "Choose a reward" for 10 coins. Locked items are barely visually distinct from affordable ones on Princess.

### Issues
1. **"Choose a reward" placeholder** for 10 coins gives no information. Is it a wildcard? A surprise box? Kids hesitate.
2. **Locked items have no "how much more"** — kid has 14 stars, "30 min of cartoons" is 15, but nothing says "1 more star".
3. **No sort or filter.** Once the family adds 15 rewards, this list will be unwieldy.
4. **No wishlist.** Kid sees a 50-coin reward, wants it, has no way to mark it as a goal.
5. **No purchase confirmation.** Tapping `GET!` should require a confirm step — otherwise misclicks spend earnings.
6. **No purchase history visible to the kid.** Only the parent sees redemptions in the Activity log.

### Target state

Sections, top to bottom:
1. **"Almost there" banner** if there's a locked reward within 20% of affordability. `🍿 Movie night — 15 coins away`.
2. **Affordable now.** Cards with `GET!` and a current-coin-impact preview ("You'll have 20 left").
3. **Saving up.** Locked cards with a clear "+ N to unlock" badge and an optional ⭐ "I want this!" toggle that pins the reward to the Almost-there banner.
4. **My redemptions.** Last 5 redemptions, collapsible. Shows the kid's earned-and-spent track record.

Confirm step:
- Tapping `GET!` opens a sheet: reward name + icon, cost, current balance, "Confirm" + "Cancel". Confirm fires the redemption and triggers the celebration animation.

Placeholder "Choose a reward":
- Either give it a proper name and description ("Wildcard treat — pick any small thing for 10 coins, parent's discretion") or remove it.

### Acceptance criteria
- [ ] Three sections with clear hierarchy.
- [ ] Locked card shows exact gap to affordability.
- [ ] Wishlist toggle persists per-profile.
- [ ] Confirmation sheet ships.
- [ ] Redemption triggers `<CelebrationOverlay variant="redemption">`.

---

## 2.5 Parent Gate (`/parent`)

### Current state
After tapping "Parent Dashboard" on the picker, a white-background card appears with a lock icon, "Parent Access" heading, "Enter your 4-digit PIN", 4 PIN dots, a 3×4 keypad (1–9, 0, with a key icon for "forgot PIN" in the bottom-right), and **"Default PIN: 1234"** in muted text at the bottom of the card.

### Issues
1. **Default PIN exposed.** Showing `1234` on the lock screen is security theatre at best, an own-goal at worst. Anyone with physical access to the device can enter the parent dashboard, manually grant themselves coins, edit duties, etc.
2. **No first-run PIN setup.** The default is hardcoded; there's no flow to set a new one on first launch.
3. **Visual mismatch.** This screen looks like a generic Material/iOS template — different from every other surface.
4. **No rate-limiting visible.** Five wrong attempts should at least back off.
5. **No biometric option.** On supported devices, WebAuthn / passkeys would skip the PIN entirely.
6. **Loading state after correct PIN** showed a fully blank black screen for several seconds before the dashboard appeared. Felt broken.

### Target state

- Re-skin to the Command theme (`--color-bg-page: #0E1124`). Glass panel with a soft indigo glow. The lock icon stays.
- **First-run flow.** If `parentPin` is unset in storage, replace the keypad with a "Set your 4-digit PIN" flow (enter → confirm → save).
- **Hint copy.** Remove the "Default PIN: 1234" line entirely once a PIN has been set. During the first-run flow only, show a one-time tip explaining you can change the PIN later from Settings.
- **Forgot-PIN flow.** The key icon currently has no obvious destination. Wire it to a recovery flow — e.g. if the user can produce a recovery code generated at first-run, allow PIN reset.
- **Rate limit.** 5 wrong attempts → 30s cooldown, growing to 5min after 10. Show a visible countdown.
- **WebAuthn.** If available and previously registered, show a biometric prompt by default with "Use PIN instead" fallback below.
- **Loading state.** Skeleton dashboard, not blank screen, during the post-auth load.

### Acceptance criteria
- [ ] No hardcoded PIN string anywhere in the production bundle.
- [ ] First-run flow exists and is mandatory before the dashboard renders.
- [ ] Rate limiting active.
- [ ] Theme matches Command.
- [ ] Post-auth loading shows a skeleton, not black.

---

## 2.6 Parent Dashboard (`/parent` after auth)

### Current state
Plain white SaaS-style layout. Left sidebar: Approvals, Duties, Rewards, Purchased, Coins, Activity, Kids. Top: two kid summary cards (Explorer 35/Total 80, Princess 14/Total 39) with refresh buttons. Main panel shows the active section.

Sections explored:
- **Approvals:** empty state "No pending approvals" with a clock icon.
- **Duties:** list of 9 chores with emoji, title, time-of-day, value. "Add Duty" button top right. Each row has an unidentified action button (probably edit).
- **Activity:** chronological log of completions, approvals, manual adjustments, redemptions. ~50+ entries, no grouping or filtering.

### Issues
1. **Fourth disconnected design system.** Plain white, indigo accents, system font — looks unfinished next to the kid surfaces.
2. **Activity log is unfiltered and ungrouped.** With weeks of data this is unscannable.
3. **Manual adjustments ("Good deed +10", "Misbehavior -5") are hidden inside Activity.** No primary UI for parents to do this — they presumably have to dig into Coins. Promote it.
4. **Kid summary cards show "Total: 80" and "Total: 39"** but no context — is that lifetime earnings? This week? Today? Unclear.
5. **Refresh buttons** on the kid cards are labelled "Reset daily tasks" in the accessibility tree. That's a destructive action sitting one button away from a refresh icon — dangerous. Move out of the card, into a confirm-modal.
6. **No streaks, no weekly summary.** The two highest-leverage parent features are missing.
7. **No notifications.** A kid completes "Brush teeth" — the parent finds out next time they open the app.

### Target state

Re-skin in the Command theme to match the kid screens visually (same fonts, same surfaces, dark theme).

#### Dashboard home (replaces "Approvals" as the default view)
- Kid summary cards at top, but expanded: today's earnings, today's spending, current streak, total balance.
- "Pending approvals" panel front-and-centre with an inline approve/reject UI.
- "This week" mini-chart: coins earned per day per kid.
- "Recent activity" preview (last 10 entries) with a link to the full log.

#### Approvals queue
- Each row: kid avatar, duty icon, duty name, value, submitted-at, Approve / Reject buttons.
- Bulk approve when multiple are queued.
- Reject requires a reason (free text or a quick-pick: "Try again tomorrow", "Already done by someone else").

#### Duties
- Add/edit/delete chores. Per-kid assignment (currently appears to be shared; that's fine but should be explicit).
- Per-chore: name, icon, value (coins), time of day, active days (M-Sun checkboxes), optional Arabic translation.
- Reorder via drag.

#### Rewards
- Same shape as Duties: name, icon, cost, optional "available to" (both kids / Explorer only / Princess only).
- Locked status is automatic based on the kid's balance — don't expose a manual "is locked" toggle.

#### Coins (promote manual adjustment)
- Picker per kid. "Award" or "Deduct" with a value and a reason. Quick-picks for common reasons.
- Reason text shows up verbatim in the Activity log and on the kid's "Today" view if positive ("Mum gave you 10 coins: Helped with shopping").

#### Activity
- Day-grouped. "Today", "Yesterday", "Wed 20 May", etc.
- Filters: kid, action type (completed / approved / rejected / adjusted / redeemed), date range.
- Search box.
- Pagination or virtual scroll.

#### Kids (profiles management)
- Add/remove profiles. Set display name, avatar, currency label ("coins" / "stars" / custom).
- Set theme: Realm / Sky / Custom.
- Set PIN to enter parent mode from this profile (optional — supports multiple parents).

### Acceptance criteria
- [ ] Command theme applied throughout parent + admin.
- [ ] Dashboard home view exists; Approvals is no longer the empty default.
- [ ] Reset Daily Tasks moved to a confirm-modal action, not adjacent to a refresh icon.
- [ ] Activity log is day-grouped + filterable.
- [ ] Manual adjustment has dedicated UI in Coins, not hidden in Activity.

---

## 2.7 Admin Dashboard

Not explored in depth, but per the picker subtitle "Manage user approvals" this is the user-account-management surface — distinct from the per-family parent dashboard.

### Target state (placeholder for now)

- Same Command theme as Parent.
- Manages: family accounts (create / delete), per-family parent PINs, per-family backup export.
- Lives under the same auth gate as Parent or a separate stronger one if multi-tenant comes later.
- Add when there's a concrete need; currently a single-family deployment doesn't really exercise this surface.

### Acceptance criteria
- [ ] Theme matches Command.
- [ ] If only one family exists, surface a hint to back up/restore data rather than feeling empty.

---

## 2.8 Cross-cutting: empty states, errors, loading

Every list view above can be empty. Every list view can fail to load. Currently most of these are unaddressed.

| Surface | Empty | Error | Loading |
|---|---|---|---|
| Quest list | "All quests done!" celebration | "Couldn't load today's quests" + retry | 3 skeleton cards |
| Reward shop | "No rewards yet — ask a parent to add some" | Same pattern | Skeleton |
| Map | n/a (always has nodes) | Same pattern | Skeleton path |
| Approvals | "No pending approvals" with a sun icon | Same pattern | Skeleton rows |
| Activity | "Nothing happened yet today" | Same pattern | Skeleton rows |

All loading skeletons use the active theme tokens.
