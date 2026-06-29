# Phase 4: SLA + Gamification - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-29
**Phase:** 4-SLA + Gamification
**Areas discussed:** SLA config & computation, Overdue display & treatment, XP model & storage, Leaderboard & badge surface

---

## SLA Config & Computation

| Option | Description | Selected |
|--------|-------------|----------|
| Flat constants file | SLA_CONFIG in src/lib/constants.ts as typed map | ✓ |
| DB table (SlaConfig model) | New Prisma model, admin-configurable | |

**User's choice:** Flat constants in constants.ts
**Notes:** Hackathon-friendly — admin-configurable SLA is a Phase 5+ concern.

---

| Option | Description | Selected |
|--------|-------------|----------|
| At report time, stored on Issue | Set slaDeadline = createdAt + SLA_CONFIG[severity] when issue created | ✓ |
| Computed on-read, never stored | Compute overdue in query, never write slaDeadline | |

**User's choice:** At report time, stored on Issue
**Notes:** Simpler query pattern: `WHERE slaDeadline < NOW()`.

---

| Option | Description | Selected |
|--------|-------------|----------|
| 48h/72h/96h | Low=96h, Medium=72h, High=48h | ✓ |
| 24h/48h/72h | Tighter deadlines — more overdue drama | |
| Let the agent decide | Agent picks values | |

**User's choice:** 48h/72h/96h
**Notes:** Same for all 6 categories, varies by severity only.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Reset SLA from reopen time | Fresh deadline on reopen | ✓ |
| Keep original SLA deadline | Reopened issue may already be overdue | |
| Extend original by 50% | Middle ground | |

**User's choice:** Reset SLA from reopen time
**Notes:** The fix failed — the clock restarts.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Overdue intensifies heatmap | +1.0 weight for non-resolved overdue | ✓ |
| No change | Overdue is pin-level only | |

**User's choice:** Overdue intensifies heatmap
**Notes:** Makes SLA-breach zones visually hotter.

---

## Overdue Display & Treatment

| Option | Description | Selected |
|--------|-------------|----------|
| Countdown badge + red accent | Badge text + red-left-border on info window | ✓ |
| Red badge only, no accent | Just the badge text | |
| Full red treatment | Red-tinted background, border, header | |

**User's choice:** Countdown badge + red-left-border accent
**Notes:** Clear urgency signal without overwhelming the compact info window.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Red pin only — no additional treatment | Red pin color, no pulse/glow | ✓ |
| Overdue pins pulse subtly | Gentle red pulse animation | |
| Overdue cluster counter | Red badge on dense clusters at city zoom | |

**User's choice:** Red pin only — no additional map treatment
**Notes:** Matches quiet map design philosophy.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Relative time with threshold | "2 days left" / "12 hours left" / "Overdue by 3 days" | ✓ |
| Exact timestamp | "Due: Jun 30, 14:30" | |
| Both — relative + exact on hover | Relative inline, exact tooltip | |

**User's choice:** Relative time with threshold
**Notes:** Switches to hours when <24h remaining. Uses date-fns formatDistanceStrict.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Info window only | No global counter, filter chip, or banner | ✓ |
| Add an 'Overdue' filter chip | New filter chip for repairers | |

**User's choice:** Info window only
**Notes:** Phase 5 dashboards add overdue-first sorting. Keep the map clean in Phase 4.

---

## XP Model & Storage

| Option | Description | Selected |
|--------|-------------|----------|
| Single xp field + XPHistory table | xp on User + audit table | ✓ |
| XPHistory only — compute on read | SUM() on every leaderboard query | |
| Just xp field, no history | No audit trail | |

**User's choice:** Single xp field + XPHistory table
**Notes:** Matches existing StatusHistory pattern. Fast leaderboard reads + audit trail.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Awarded immediately on each write | Same Server Action transaction | ✓ |
| Batch-awarded on next page load | XPHistory inserted but User.xp updated later | |

**User's choice:** Awarded immediately on each write
**Notes:** User sees XP update on next SWR revalidation.

---

| Option | Description | Selected |
|--------|-------------|----------|
| The reporter | Reporter gets +20 when their issue becomes Verified | ✓ |
| The 3rd upvoter | User whose upvote triggered transition | |
| All 3 upvoters split it | +7 XP each | |

**User's choice:** The reporter
**Notes:** Rewards quality reporting — the reporter's issue was confirmed real.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — admin verify awards the bonus | Reporter gets +20 regardless of path | ✓ |
| No — bonus only for community-verified | Only 3-upvote auto-transition triggers bonus | |

**User's choice:** Yes — admin verify awards the bonus
**Notes:** The bonus rewards the reporter for a real issue, not the verification path.

---

## Leaderboard & Badge Surface

| Option | Description | Selected |
|--------|-------------|----------|
| Dedicated /leaderboard page | Full page from user menu link | ✓ |
| Sheet overlay on the map | Bottom sheet, reuses Sheet pattern | |
| Section in user menu | Top 5 + "View all" link | |

**User's choice:** Dedicated /leaderboard page
**Notes:** Clean, focused surface — doesn't compete with the map.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Badge model + inline display | Badge + UserBadge models, icons on user menu & leaderboard | ✓ |
| Computed badge checks | No stored awards — check thresholds at display time | |
| Badge model + /profile page | Separate profile route for badge collection | |

**User's choice:** Badge model + inline on user menu & leaderboard
**Notes:** No separate profile page needed; badges appear next to user name.

---

| Option | Description | Selected |
|--------|-------------|----------|
| REQUIREMENTS.md defaults | Road Watcher, Water Guardian, Community Hero, City Fixer | ✓ |
| Let the agent design | Agent picks badge names | |

**User's choice:** REQUIREMENTS.md defaults
**Notes:** Road Watcher (5 reports), Water Guardian (10 upvotes), Community Hero (50 XP), City Fixer (3 resolved).

---

| Option | Description | Selected |
|--------|-------------|----------|
| Top 20, rank + avatar + name + XP + badges | Clean list with weekly/all-time toggle + zone filter | ✓ |
| Top 50 with pagination | Paginated list | |
| Top 10, compact card grid | Hall-of-fame grid | |

**User's choice:** Top 20, rank + avatar + name + XP + badge icons
**Notes:** No pagination. Zone filter uses seed neighborhoods dropdown.

---

| Option | Description | Selected |
|--------|-------------|----------|
| User menu link + seed neighborhoods dropdown | Leaderboard link in UserMenu, zone filter from seed data | ✓ |
| Dedicated nav tab/icon on map | Trophy icon on map surface | |

**User's choice:** User menu link + seed neighborhoods dropdown
**Notes:** Keeps the map surface clean. Zone filter uses neighborhoods from seed data.

---

## the agent's Discretion

- Exact `SLA_CONFIG` constant structure and TypeScript typing
- `XPHistory.source` enum naming convention
- Badge icon representation (emoji, lucide-react, or custom SVG)
- Leaderboard page layout and shadcn components
- Overdue badge CSS (red-left-border accent implementation)
- Zone filter implementation approach (exact neighborhood string match vs geospatial)
- Whether to add "View Leaderboard" CTA in user menu XP area
