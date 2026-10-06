# Questlings — UX/UI Improvement Plan

A `/docs` specification tree for the next iteration of Questlings (`kids-quests.hatton-ai.de`), produced after a full browser walkthrough of the live app on 26 May 2026.

The current build is functional and charming, but suffers from one big structural problem (four disconnected visual systems across the app) and a handful of focused issues (security theater on the parent gate, low-contrast lock states, broken progress bar, incomplete RTL, no celebration moments). This spec is the plan to fix all of that.

## How this spec is organised

| File | What's in it |
|---|---|
| `01-vision-and-design-system.md` | Product principles, design tokens, the two-theme system, icon and typography strategy, component inventory. |
| `02-screen-specs.md` | Screen-by-screen audit of every surface I saw: current state, issues, target state, acceptance criteria. |
| `03-implementation-plan.md` | Phased rollout with priorities, RTL pass, accessibility, motion, parent-side features. |

## Scope at a glance

- **Visual unification.** One design system, two themes ("Realm" for Explorer, "Sky" for Princess). Parent + Admin re-skinned to live in the same universe.
- **Trust + safety.** Remove the literal default-PIN string from the parent gate. First-run PIN setup. Optional WebAuthn.
- **Quest list states.** Pending-approval, approved-today, locked, all visually distinct. Right now everything looks identical.
- **Reward shop polish.** "Almost there" banner, real reward for the placeholder, wishlist, sort order.
- **Map fixes.** Contrast on locked nodes, working progress bar in "Your Journey", consistent map sizing across both themes.
- **RTL + Arabic fonts done properly.** Currently mixed-direction text rendered in a Latin bitmap font.
- **Parent dashboard.** Re-skin to match the family identity. Better approval queue, day-grouped activity log, streaks, manual adjustment UI for "Good deed / Misbehaviour" promoted out of being an Activity-log-only concept.

## Out of scope (for now)

- Native mobile apps.
- Multi-family / SaaS multi-tenant. This stays a single-family self-hosted tool.
- Backend rewrites. The current data model (one underlying "coins" currency, labelled coins or stars per profile) is fine — fix the inconsistency at the presentation layer.

## Source of truth

