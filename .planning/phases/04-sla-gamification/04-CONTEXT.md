# Phase 4: SLA + Gamification - Context

**Gathered:** 2026-06-29
**Status:** Ready for planning

## Phase Boundary

Phase 4 adds time pressure via SLA breach detection (overdue issues marked red on the map, countdown badge in the info window, heatmap intensifies for overdue clusters) and engagement mechanics via XP, badges, and a leaderboard. SLA deadlines are computed at report time from a flat severity-based config. XP is awarded immediately on tracked actions (report, upvote, verified-bonus, resolve) with an audit trail. Badges are earned at participation milestones across separate citizen and repairer pools. A dedicated `/leaderboard` page shows top reporters with weekly/all-time toggle and zone filter.

## Implementation Decisions

### SLA Config & Computation

- **D-01:** SLA durations are a flat constant in `src/lib/constants.ts` — a typed `SLA_CONFIG` map keyed by severity (not category). Values: Low = 96h, Medium = 72h, High = 48h. Same for all 6 categories. No DB table needed; admin-configurable SLA is a future (Phase 5+) concern.
- **D-02:** `slaDeadline` is computed and stored at report time: `createdAt + SLA_CONFIG[severity]`. Set in `createIssue` (Phase 2) or extended to accept an explicit deadline. Queries for overdue: `WHERE slaDeadline < NOW() AND status != 'RESOLVED'`.
- **D-03:** On Reopen (Resolved → Verified per ADR-0002), SLA resets from reopen time: `slaDeadline = NOW() + SLA_CONFIG[severity]`. A reopened issue gets a fresh deadline since the fix failed.
- **D-04:** Overdue issues intensify the heatmap. Add `+1.0` weight for any non-resolved issue where `now > slaDeadline`. This makes SLA-breach zones visually hotter beyond the existing `+1.0` for age > 7 days in `heatmap.service.ts`.

### Overdue Display & Treatment

- **D-05:** Info window shows overdue as a compact badge (e.g., "Overdue by 3 days" in red) below the status dot, plus a red-left-border accent on the info window. Uses `date-fns formatDistanceStrict` for relative time. Before SLA: "2 days left" / "12 hours left" (switches to hours when <24h remaining). After SLA: "Overdue by 3 days". No exact timestamps inline.
- **D-06:** Overdue is pin-level only on the map — red pin color (already in `STATUS_PIN_COLORS`). No pulsing animation, no glow, no cluster counters. The info window is the only place overdue details appear. No global overdue counter, no "Overdue" filter chip. The heatmap handles the zone-level urgency signal (D-04).
- **D-07:** Overdue is a computed label, not a stored status. The `IssueStatus` enum stays unchanged (REPORTED, VERIFIED, IN_PROGRESS, RESOLVED). That comment already exists in `schema.prisma` line 20.

### XP Model & Storage

- **D-08:** Add `xp` field (Int, default 0) to the `User` model for fast leaderboard reads. Add `XPHistory` model (id, userId, amount, source, issueId?, createdAt) for audit trail. XP writes are transactional: increment `User.xp` + insert `XPHistory` in the same Prisma transaction. Matches the existing `StatusHistory` pattern.
- **D-09:** XP awarded immediately on each write action, in the same Server Action transaction. Report (+10) in `createIssue`. Upvote (+5) in upvote action. Verified-bonus (+20) when status transitions to VERIFIED. Resolve (+30) in resolve action. The user sees their XP update on next SWR revalidation.
- **D-10:** The +20 verified-bonus is awarded to the **reporter** — the citizen whose issue became Verified. Applies regardless of verification path (3 community upvotes OR admin verify via VERF-05). Rewards quality reporting, not the verification mechanism.
- **D-11:** `XPHistory.source` distinguishes actions: `REPORT`, `UPVOTE`, `VERIFIED_BONUS`, `RESOLVE`. The `issueId` field links to the Issue that triggered the XP (nullable — future XP sources may not have an issue).

### Leaderboard & Badge Surface

- **D-12:** Leaderboard lives at a dedicated `/leaderboard` route — a full page, not a sheet or overlay. Navigated to via a "Leaderboard" link in the `UserMenu` dropdown. Reuses the existing `(main)` layout.
- **D-13:** Leaderboard shows top 20 entries: rank number, user avatar, name, total XP, earned badge icons (inline). Weekly toggle filters `XPHistory` to last 7 days (`SUM(amount) WHERE createdAt > NOW() - 7 days`). All-time shows `User.xp`. Zone filter is a dropdown of Mumbai neighborhoods from seed data (Bandra, Andheri, Powai, Colaba, Dadar, etc.) plus "All Zones" default. No pagination.
- **D-14:** New `Badge` model (id, name, description, pool: CITIZEN|REPAIRER, threshold, icon). New `UserBadge` junction (userId, badgeId, earnedAt). Badges checked and awarded after every XP-awarding write — if the user crosses a badge threshold, insert `UserBadge`. Badges display inline as icons next to the user name in the user menu and on the leaderboard.
- **D-15:** Four badges per REQUIREMENTS.md GAME-03:
  - **Road Watcher** (citizen): 5 issues reported
  - **Water Guardian** (citizen): 10 upvotes cast
  - **Community Hero** (citizen): 50 total XP earned
  - **City Fixer** (repairer): 3 issues resolved
  Badges never gate actions or alter system behavior. They are cosmetic only per CONTEXT.md.

### the agent's Discretion

- Exact `SLA_CONFIG` constant structure and TypeScript typing.
- `XPHistory.source` enum values — naming convention for the source field.
- Badge icon representation — emoji, lucide-react icon, or custom SVG. Pick one and be consistent.
- Leaderboard page layout, shadcn components used, responsive behavior (mobile table vs card stack).
- Overdue badge CSS — red-left-border accent implementation (border-left on info window container, or a pseudo-element).
- Zone filter implementation — whether to use exact neighborhood string matching from `Issue` location data, or compute neighborhoods dynamically.
- Whether to add a "View Leaderboard" call-to-action in the user menu XP display area.
- Heatmap overdue weight integration — modify `computeWeightedPoints` to add `+1.0` when `now > slaDeadline && status !== RESOLVED`, or apply as a separate factor.

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project intent & design
- `.planning/PROJECT.md` — Core value, constraints, key decisions (XP system + badges + leaderboard are v1 Active requirements), out of scope
- `PRODUCT.md` — Brand personality ("easy, convenient, minimal"), anti-references (no nested cards, no gradients), design principles ("action first", "the map is the product")
- `DESIGN.md` — "Committed" color rule (amber), "Choreographed" motion, flat layouts
- `CONTEXT.md` — Ubiquitous language: SLA, Overdue, Badge, Zone, Civic Health Score. **SLA definition** at line 46: "A resolution-time expectation configured per category and severity... Each Issue's `slaDeadline` is computed at report time." **Badge definition** at line 57: "A cosmetic achievement... Distinct badge pools exist for Citizens and Repairers."

### Architecture Decision Records (locked)
- `docs/adr/0001-claim-resolve-lifecycle.md` — ADR-0001: Mandatory Claim + AI-verified Resolve. The resolve action is where +30 XP is awarded to the repairer.
- `docs/adr/0002-reopen-resolved-issues.md` — ADR-0002: Reopen → Verified. D-03 applies: SLA resets on reopen.

### Prior phases (carries forward)
- `.planning/phases/01-foundation-map-core/01-CONTEXT.md` — D-01 through D-22 locking auth surface, roles (CITIZEN/REPAIRER/ADMIN), demo city (Mumbai), 6 categories, heatmap color (amber), filter chips, WebGL2 fallback, JWT session strategy, inline auth button morph.
- `.planning/phases/02-ai-issue-reporting/02-CONTEXT.md` — D-01 through D-22 locking bottom sheet pattern, AI advisory (never gate), SWR+Server Actions, service layer in `lib/services/`, severity scale (1-3), amber committed color. `createIssue` Server Action is where `slaDeadline` gets set (D-02).
- `.planning/phases/03-verification-status-lifecycle/03-CONTEXT.md` — D-01 through D-13 locking upvote interaction, geolocation accuracy checks, claim/resolve flow, AI verify (advisory), status guards, reopen behavior. The upvote, verify transition, and resolve actions are where XP gets awarded (D-09/D-10).

### Research
- `.planning/research/STACK.md` — Locked tech stack: Next.js 14.2.25, Prisma 6, SWR, Zod, shadcn/ui, date-fns ^4.1.0 (used for SLA countdown formatting)
- `.planning/research/ARCHITECTURE.md` — Service layer pattern, computed-not-stored (leaderboard rankings, overdue status), SWR reads + Server Action writes
- `.planning/research/PITFALLS.md` — Pitfall #10 (race conditions on status transitions — use Prisma transactions for XP writes)

### Requirements traceability
- `.planning/REQUIREMENTS.md` — Phase 4 owns: SLA-01, SLA-02, SLA-03, GAME-01, GAME-02, GAME-03, GAME-04, GAME-05
- `.planning/ROADMAP.md` — Phase 4 goal, success criteria (4), research flag (none — standard patterns)

## Existing Code Insights

### Reusable Assets
- **`src/lib/constants.ts`** — Add `SLA_CONFIG` map (D-01), badge definitions (D-15). Already has `STATUS_PIN_COLORS` with OVERDUE red (#DC2626), `CATEGORIES` array, `MUMBAI_CENTER`.
- **`src/lib/services/heatmap.service.ts`** — `computeWeightedPoints()` already computes weight with age factor + overdueIntensify (+1.0 for REPORTED + age > 7 days). Add overdue check: `now > slaDeadline && status !== RESOLVED` adds `+1.0` weight (D-04). The `slaDeadline` field must be added to the `select` clause.
- **`src/lib/services/status.service.ts`** — The resolve, verify transition, and reopen functions are where XP awarding hooks in (D-09/D-10). Extend with XP transaction logic.
- **`src/lib/services/verification.service.ts`** — The upvote function is where +5 XP is awarded per upvote. The auto-transition to VERIFIED is where +20 is awarded to the reporter.
- **`src/lib/services/issue.service.ts`** — `createIssue` is where `slaDeadline` gets set (D-02).
- **`src/components/map/IssuePins.tsx`** — Already has `isOverdue()` helper. Info window renders with status badge, category, title, photo. Extend with overdue badge + red-left-border accent (D-05).
- **`src/components/UserMenu.tsx`** — Add XP display + badge icons + "Leaderboard" link (D-12, D-14).
- **`src/hooks/useIssues.ts`** — SWR hook + `useIssueMutations` pattern. Extend for XP-aware optimistic mutations.
- **shadcn components** — `Table` (leaderboard), `Tabs` (weekly/all-time), `Select` (zone filter), `Badge` (overdue/achievement badges) already available or installable.

### Established Patterns
- **SWR for reads, Server Actions for writes** — Leaderboard data is an SWR read (`useLeaderboard` hook → `/api/leaderboard`). XP writes are Server Action transactions.
- **Service layer in `lib/services/`** — Create `lib/services/gamification.service.ts` (XP awarding, badge checks, leaderboard queries). Extend existing services for XP hooks.
- **Computed not stored** — Overdue status is computed from `slaDeadline`. Leaderboard rankings are computed from `User.xp` and `XPHistory`. Badge eligibility is checked on each write, not polled.
- **Single committed color (amber)** — Leaderboard and badges use amber-500 accent. Overdue uses existing red (#DC2626) from `STATUS_PIN_COLORS` — no new color families.
- **Quiet UI — hide don't disable** — If user has zero XP, show 0 not "—". Leaderboard shows all users with XP > 0 (no empty state message needed for a growing community).
- **Server Action writes with Prisma transactions** — XP awarding must be atomic with the action that triggered it (D-09). Use `prisma.$transaction([...])`.
- **Relative time via date-fns** — Phase 2 already uses `date-fns` for "Reported 2 days ago" display. Phase 4 extends this for SLA countdown (D-05).

### Integration Points
- **Prisma schema** — `User` model adds `xp` (Int, default 0). New models: `XPHistory`, `Badge`, `UserBadge`. `Issue.slaDeadline` field already exists. Schema migration required.
- **`app/(main)/leaderboard/page.tsx`** — New route. Uses the `(main)` layout group with the map as background? Or a standalone page? (Agent discretion — the map could be a subtle background or the page could be standalone.)
- **`app/api/leaderboard/route.ts`** — New GET endpoint returning leaderboard entries. Query params: `?period=weekly|all-time&zone=Bandra`. Returns top 20 with user avatar, name, XP, badges.
- **`app/api/issues/route.ts`** — Existing GET endpoint. May need to return `slaDeadline` in the response for the info window to compute overdue status client-side.
- **Existing Server Actions** — `app/actions/verify.ts` (upvote → +5 XP, verified-bonus → +20 XP), `app/actions/status.ts` (resolve → +30 XP, reopen → reset SLA), `app/actions/issues.ts` (create → set slaDeadline). Extend with XP and SLA logic.
- **NextAuth session** — User menu reads session user for XP display. Leaderboard is public (no auth required to view rankings). Badge display in user menu requires session.

## Specific Ideas

- **SLA as urgency, not punishment** — overdue isn't a "you failed" marker. It's a signal that this zone needs attention. The red pin says "this has been waiting too long" rather than "someone didn't do their job." This framing matters for UI copy.
- **XP as reputation, not gamification fluff** — the leaderboard shows who's contributing to civic health. Badges celebrate milestones. There's no "level up" mechanic or XP decay — just a simple running total. Earned trust, not game points.
- **Leaderboard as community mirror** — the leaderboard page is the one place users see each other. It's a social surface that reinforces "people are participating." Keep it clean, celebratory, and amber-accented.
- **Badges are small and discoverable** — they appear next to the user's name without fanfare. No "Badge earned!" modal or toast on award. The badge just appears on next SWR refresh. Discovery by noticing, not by notification.
- **Heatmap tells the SLA story** — overdue zones glow hotter because of D-04. A citizen looking at the map can see which neighborhoods have been neglected. The heatmap IS the SLA dashboard.

## Deferred Ideas

None — discussion stayed within phase scope. Adjacent capabilities (Repairer dashboard overdue-first sorting, Admin AI Insights panel, Civic Health Score, email notifications for SLA breach, complaint letters) are explicitly out of scope per ROADMAP (Phase 5).

---

*Phase: 4-SLA + Gamification*
*Context gathered: 2026-06-29*
