# KidQuest — Concept and Requirements Document

This document describes the **current** feature set, structure, and design principles of KidQuest as implemented in the existing system — it is not a planning document for future features (see the other files in `docs/` for that).

## Scope

KidQuest is a German-language web app that connects parents and children around organizing everyday tasks through a gamification system. This document covers the overall concept, technical structure, functional and non-functional requirements, and the key design decisions.

Not part of the system: native mobile apps, multi-family/SaaS operation (the app remains a self-hosted tool for a single family plus an admin role that approves new families), and push notifications (the service worker is intentionally disabled, see `src/main.jsx`).

## Concept

KidQuest turns chores and everyday responsibilities ("Quests") into a reward system built around a virtual game world. Parents define tasks and rewards, children complete tasks in a kid-friendly interface, and a parent dashboard controls approvals, progress, and consequences.

Central to the concept: instead of ad-hoc, unexplained coin changes, the system works exclusively through named **PlayRules** — fixed, reusable rules with a title, an amount, and an optional reason. Every coin or heart change is therefore traceable and explainable to the child, never an unexplained jump in balance.

## Structure

**Frontend:** React 18 + Vite, React Router, CSS Modules on top of a token-driven design system (`src/styles/tokens.css`), Framer Motion for animation (including the Quest Deck's drag physics).

**Backend:** Node.js/Express + PostgreSQL (`pg`), stateless authentication via JWT with two roles (`parent`, `child`), REST routes per domain (`auth`, `children`, `tasks`, `rewards`, `playrules`, `stats`, `coins` — the latter now active only as a deliberate `409` lock since the PlayRules migration, see below).

**Two app shells:**

- **ParentDashboard** — tabs for overview/KPIs (`DashboardHome`), task management (`DutyManager`), reward management (`RewardManager`), PlayRule management (`PlayRuleManager`), approvals (`ApprovalQueue`), activity log (`ActivityLog`), child accounts (`ChildAccounts`), settings (`AccountSettings`).
- **WorldShell** (child-facing) — four tabs on a fixed bottom navigation bar: Quests (task stack), Map (world progress), Shop (reward shop), PlayRules (rule overview + "My Mail" inbox).

**Data model (core entities):** `users` (parent account), `children`, `duties`/`tasks`, `rewards`, `redemptions`, `playrules`, `repairs` (make-it-right), `activity_log` (with a JSONB details column — doubles as the activity log and, via a `childReadAt` field inside it, as an inbox with no dedicated table).

## Functional Requirements

- Parents can create child accounts and assign an avatar and a world theme (currently offered: "Realm" in a Minecraft style and "Sky" in a castle style; two further themes — "Reef" and "Meadow" — exist in the system but are no longer actively offered to new children).
- Parents manage tasks (title, icon/category, coin value, recurring yes/no) and rewards (title, cost, category).
- Children see their daily tasks as a swipeable card stack (Quest Deck) and mark them done.
- Completed tasks enter an approval queue; coins are only credited after parent approval.
- Parents create **PlayRules**: a title, a signed amount (+/−), a currency (coin or heart), and an optional make-it-right (recovery) option with a recovery amount.
- A PlayRule is applied to a child through a two-step confirmation flow that shows the exact before/after balance before the change is committed.
- Freeform coin adjustment (the old "Coin Adjuster") is disabled — the endpoint deliberately returns `409 RULE_REQUIRED`; every change must go through a named rule.
- Children see applied rules in their own "My Mail" inbox (rule title, reason, before/after amount, timestamp); unread entries are flagged ("New") and are automatically marked read once the tab is opened.
- A rule with a deduction can include a **make-it-right** option: the child can earn back part of the deduction through an agreed action; this runs through a separate repair workflow (`repairs` table, choice by the child, approval/denial by the parent).
- Children can redeem rewards in the shop if their balance allows; parents confirm the physical hand-off in the "Purchased" tab.
- The world map ("Karte") shows an illustrated path with milestones unlocked based on coins earned **within the current calendar month**; progress resets fresh each month.
- The parent dashboard shows KPI tiles (coins this week, quests completed, pending approvals, active streaks) as well as weekly and monthly trends per child, including a per-month +/− breakdown (green = added, red = deducted via a rule).
- A child profile panel offers avatar selection and a daily progress overview.

## Non-Functional Requirements

- **Language:** consistently German throughout both the child and parent interfaces — no language toggle.
- **Data integrity:** server-side invariants guarantee a balance can never go negative and a make-it-right recovery can never refund more than was actually deducted (`server/playrule-policy.cjs`); changes run inside transactions with row locks (`FOR UPDATE`) to prevent races on concurrent requests.
- **Access control:** JWT roles strictly separate parent and child access (`requireAuth`/`requireParent`/`requireApproved`); every route additionally verifies a child belongs to the requesting family.
- **Accessibility:** ARIA roles/labels for tabs (`role="tablist"`/`"tab"`/`"tabpanel"`), live regions (`role="alert"`/`"status"`) for error and loading states, a minimum 44px touch-target size on mobile, `prefers-reduced-motion` support in animations.
- **Consistency:** a single, token-driven design system (`tokens.css`) for colors, radii, and shadows across every world theme and both light/dark mode.
- **Simplicity/performance:** rules and inbox refresh via polling (every 15 seconds, paused while the tab is hidden, refreshed immediately on focus) instead of push/WebSocket — a deliberate trade-off against service-worker complexity.
- **Maintainability:** shared validation and business-logic modules (e.g. `playrule-policy.cjs`) are reused across routes instead of duplicated; CSS Modules scope component styles.
- **Compatibility:** mobile-first layout, tested against real device sizes.

## Core Idea and Interaction Concept of KidQuest

The core idea: everyday tasks become motivating rather than tedious through an adventure framing. Each child picks a themed world; tasks become "Quests," progress is made visible on a world map, and consequences for behavior are never experienced as a sudden, unexplained coin deduction — they're a clearly named, readable rule instead.

The central interaction pattern is the **Quest Deck**: a stack of physically-feeling cards the child swipes away to mark a task done (Framer-Motion-driven drag physics; completed cards visibly move to the back of the stack). Audio and visual feedback (sound effects, confetti, coin animations) reinforces the reward moment. Navigation runs through a bottom tab bar with four fixed areas, so the child always knows where they are — including a badge on the PlayRules tab whenever unread mail is waiting.

## Gamification Concept: Points, Rewards, and Persistent Progress

**Points:** coins (and, for some rules, hearts as a second currency) are earned through approved quests and positive PlayRules, and deducted again through negative PlayRules or reward redemptions.

**Two kinds of progress, deliberately kept separate:**

- *Lifetime progress* (`total_earned`) never decreases, even as coins are spent — it permanently unlocks bigger rewards in the shop.
- *Monthly world-map progress* is based solely on coins earned within the current calendar month and resets every month (see Design Decisions below for the rationale).

**Rewards:** a shop with redeemable rewards; unaffordable rewards show a progress bar (current balance vs. cost) instead of being grayed out, plus a wishlist feature (heart toggle).

**Make-it-right (repair):** rules with a deduction can optionally include a recovery option — the child gets a chance to earn back part of the deduction through an agreed action. This shifts the focus from pure punishment toward making amends.

**Streaks:** consecutive active days are counted and shown as a KPI on the parent dashboard.

## Child Interface: Tasks, Game World, and Rewards

**Quests (tasks):** daily tasks as a swipeable card stack; each card shows a title, icon/category, and coin value; completed tasks move into the parent's approval queue.

**Map (world progress):** an illustrated, winding path with milestone islands matching the chosen theme; a "you are here" marker carrying the child's avatar moves along the path; locked islands are grayed out with a lock icon; a treasure chest waits at the end of the path as the month's final goal.

**Shop:** affordable rewards get a direct "Redeem" button with an impact preview (remaining balance); unaffordable rewards show a progress bar and a wishlist heart.

**PlayRules:** two sub-tabs:

- *Rules* — a list of all active rules, filterable by "Earn coins" / "Lose coins," including a note on any available make-it-right option.
- *My Mail* — a chronological inbox of applied rules and completed make-it-right repairs, with the before/after amount, reason, unread flag, and an "Understood" acknowledgment.

## Design Decisions and Rationale

- **Named PlayRules instead of freeform coin adjustment.** Rationale: a child who suddenly has fewer coins without knowing why loses trust in the system. Every change is now tied to a readable rule; the old endpoint is hard-locked server-side (`409`), not just hidden in the UI.
- **Monthly-resetting world map, untouched lifetime progress.** Rationale: a fresh month should feel like a new adventure, not lost progress — while bigger, lifetime-based rewards keep their full value.
- **Server-side balance invariants instead of trusting the frontend.** Rationale: neither bugs nor concurrent requests should ever be able to push a balance negative or over-refund a make-it-right recovery; the check lives in one shared policy function rather than duplicated per route.
- **A confirmation step before every rule application.** Rationale: an accidental tap must never change a child's real balance; parents see the exact resulting math beforehand.
- **An inbox with no schema change.** Rationale: read state is stored as a field inside the already-existing `activity_log` details column (JSONB) instead of introducing a new table/migration — pragmatic and low-risk.
- **Polling instead of push notifications.** Rationale: the service worker is intentionally disabled; a simple, visibility-aware interval is enough for a family app where children check in regularly anyway, and it avoids the complexity of a push infrastructure.
- **Illustrated coin/heart art instead of icon glyphs.** Rationale: for the target audience, currency should feel "real" and tangible rather than an abstract UI symbol — hence the consistent use of high-resolution, realistic coin art instead of flat icons.
- **One token-driven design system for every world theme.** Rationale: each theme should feel distinct (its own accent color, its own milestone art) without reinventing the underlying structure, contrast rules, or component behavior per theme.
