# Phase 3: Verification + Status Lifecycle - Context

**Gathered:** 2026-06-29
**Status:** Ready for planning

## Phase Boundary

Phase 3 adds the community verification chain (upvote → 3 upvotes within 500m → auto-verified) and the full status state machine (Reported → Verified → In Progress → Resolved, with Claim, AI-verified Resolve, Unclaim, and Reopen). All actions surface through the existing map info window — no separate dashboards, repairer pages, or notification systems. Status history is recorded with actor and timestamp. The heatmap responds to status changes (verified intensifies slightly, resolved cools per existing formula).

## Implementation Decisions

### Upvote Interaction & Feedback

- **D-01:** Upvote is an **immediate single tap** from the info window. No confirm dialog. The button text changes to "Upvoted ✓" and disables. Count increments instantly in the info window. Matches Phase 2's zero-friction design.
- **D-02:** Proximity failure (user >500m from issue): **inline error in the info window** — "Move closer to verify (within 500m)". The upvote button stays in "Sign in to verify" state (or upvotable state). No blocking modal, no toast. The user can close the info window and move.
- **D-03:** When the 3rd upvote triggers the **auto-transition to Verified**: subtle inline status change. The info window's status dot changes from amber to blue. Upvote count shows "3/3 ✓". A small "Verified!" label appears below the button. No page-level animation — the map surface stays calm. The pin on the map changes color on the next SWR revalidation.

### Geolocation Accuracy Rejection UX

- **D-04:** Accuracy check happens **before showing the upvote button**. When the info window opens, immediately request browser geolocation. If accuracy > 500m, the info window body **expands to show a mini-map** (compact, ~1.5:1 aspect) with a draggable pin at the user's approximate reported position. The message: "GPS is inaccurate — move the pin to your location." A "Confirm location & upvote" button sits below. After pin placement and confirmation, the regular upvote button appears and the user can upvote normally.
- **D-05:** The mini-map inside the info window is read-only aside from pin dragging — no zoom/pan. Just pinch-to-move. The pin uses the same amber marker style from the report flow (Phase 2 D-20).

### Claim/Resolve & AI Verify Flow

- **D-06:** The info window is **role-aware** — it shows only actions the current user can perform. **Citizens** see: upvote. **Repairers** (on a Verified issue): "Claim this issue" + upvote. **Claiming repairer** (on their In Progress issue): "Resolve" + "Unclaim". **Admins**: "Verify" (promote, skips 3-upvote check) + claim + upvote. **Unauthenticated**: "Sign in to verify" button morph per Phase 1 D-02.
- **D-07:** Claim requires **inline confirmation in the info window**. Tapping "Claim this issue" expands to show: "Take responsibility for this [category]?" with "Confirm" and "Cancel" below. After confirming, the info window updates to show "In Progress · Claimed by you" and the "Resolve" button replaces the claim button. The pin color changes from blue to light blue (IN_PROGRESS).
- **D-08:** The **resolve flow** is a **2-step bottom sheet** (reuses Phase 2's Sheet/drawer pattern from the report flow, but simpler — no AI categorization step). Step 1: capture or upload resolution photo with a preview in the sheet. Step 2: AI compares the resolution photo against the original — shows both photos side-by-side with a binary result badge: "✓ Fix confirmed" (green) or "⚠ Photos differ" (amber). Below the comparison, a "Confirm resolve" button. The repairer always has the final say — submit is always enabled, matching Phase 2's "AI is advisory, never a gate" philosophy.
- **D-09:** AI verification is **advisory, not a gate**. The comparison informs the repairer, it doesn't block. If the repairer disagrees with the AI and submits anyway, the resolution proceeds. The AI result is still recorded in the status history.

### Status Guards & Error Feedback

- **D-10:** **Hide invalid actions** — the info window shows only buttons the user can currently perform (see D-06 for per-role breakdown). Don't show disabled buttons or "why you can't" explanations. The UI is quiet — if you can't do it, you don't see it. The unauthenticated "Sign in to..." morph from Phase 1 D-02 is the exception.
- **D-11:** Server-side guard errors return **structured error codes** for edge cases (direct API calls, race conditions, stale UI state): `{ code: string, message: string }`. Examples: `ISSUE_ALREADY_CLAIMED`, `ISSUE_NOT_VERIFIED`, `UPVOTE_TOO_FAR`, `UPVOTE_ALREADY_CAST`, `NOT_YOUR_ISSUE` (for unclaim). Client renders these as a brief inline toast via shadcn Sonner. The info window stays open so the user sees the updated state on next SWR revalidation.
- **D-12:** Reopen (ADR-0002): visible in the info window on Resolved issues to the **reporter, the resolving repairer, and admins**. Inline confirm: "Reopen this issue? It will return to Verified." Pin changes green → blue. Status history records the reopen event with actor and timestamp.
- **D-13:** Unclaim (STAT-04): visible in the info window to the **claiming repairer only**, on their In Progress issues. Inline confirm: "Release this issue? It will return to Verified." Pin changes light-blue → blue. Admin Verify (VERF-05): admins viewing a Reported issue see an explicit **"Verify" action** — separate from, and alongside, the regular upvote. One admin verify transitions to Verified immediately (bypasses 3-upvote requirement). This is a separate action label, not disguised as an upvote — transparent about the admin override.

### the agent's Discretion

- Exact amber variant for the "Verified!" label and upvote animation — amber-500 (#F59E0B) for consistency, but lighter tints for backgrounds.
- Mini-map component implementation — whether to use a simplified Google Maps instance or a static map tile with CSS-positioned pin.
- Error code naming convention (snake_case, SCREAMING_SNAKE_CASE, or camelCase) — pick one and be consistent.
- AI comparison prompt for Gemini — what instructions to give for before/after photo comparison.
- Whether Unclaim asks for an optional reason or just a confirm.
- Toast duration and positioning for Sonner errors.
- Whether the "Verified!" label has a brief fade-out animation or is persistent in the info window.

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project intent & design
- `.planning/PROJECT.md` — Core value, constraints, key decisions, out of scope
- `PRODUCT.md` — Brand personality, anti-references, design principles
- `DESIGN.md` — "Committed" color rule (amber), "Choreographed" motion, flat layouts
- `CONTEXT.md` — Ubiquitous language: Issue, Report, Upvote, Claim, Resolve, Citizen, Repairer, Admin

### Architecture Decision Records (locked)
- `docs/adr/0001-claim-resolve-lifecycle.md` — **ADR-0001**: Mandatory Claim + AI-verified Resolve. Locks the resolve flow: claim → In Progress → photo upload → AI compare → resolve. AI comparison is required by ADR but agent discretion on prompt engineering.
- `docs/adr/0002-reopen-resolved-issues.md` — **ADR-0002**: Reopen → Verified (not Reported). Locks that reopened issues keep their community verification. Must distinguish "reopened" from "newly verified" in history.

### Prior phases (carries forward)
- `.planning/phases/01-foundation-map-core/01-CONTEXT.md` — D-01 through D-22 locking auth surface, roles (CITIZEN/REPAIRER/ADMIN), demo city (Mumbai), 6 categories, heatmap color (amber), filter chips, WebGL2 fallback, JWT session strategy, inline auth button morph. All D-xx decisions remain active constraints.
- `.planning/phases/02-ai-issue-reporting/02-CONTEXT.md` — D-01 through D-22 locking bottom sheet pattern, multi-step flow UX, amber committed color, SWR+Server Actions, service layer in lib/services/, AI advisory (never gate), graceful degradation.

### Research
- `.planning/research/STACK.md` — Locked tech stack: Next.js 14.2.25, Prisma 6, NextAuth v5 beta, @google/genai ^2.10.0, SWR, Zod, shadcn/ui
- `.planning/research/ARCHITECTURE.md` — Service layer pattern, Haversine in `lib/geo.ts`, status state machine, computed-not-stored pattern, SWR reads + Server Action writes
- `.planning/research/PITFALLS.md` — Critical reading for Phase 3: Pitfall #8 (Prisma no PostGIS — Haversine in raw SQL), Pitfall #9 (NextAuth role in session), Pitfall #10 (race conditions on status transitions — use Prisma optimistic locking or unique constraints)

### Requirements traceability
- `.planning/REQUIREMENTS.md` — Phase 3 owns: VERF-01 through VERF-05, STAT-01 through STAT-07, AI-06
- `.planning/ROADMAP.md` — Phase 3 goal, success criteria (5), research flags (Haversine in Prisma raw queries, state machine guards, geolocation UX)

## Existing Code Insights

### Reusable Assets
- **`src/lib/geo.ts`** — Haversine function already implemented, specifically written for Phase 3's 500m proximity check. Use for both upvote geofencing and accuracy validation.
- **`src/lib/constants.ts`** — `STATUS_PIN_COLORS` (REPORTED amber, VERIFIED blue, IN_PROGRESS light blue, RESOLVED green, OVERDUE red). Already used by `IssuePins`. `CATEGORIES` array for claim confirmation text.
- **`src/components/map/IssuePins.tsx`** — Info window already renders with status badge, category, title, photo, and "0 upvotes" text. Has an `isOverdue()` helper. The info window is `w-52` (~208px) — new actions must fit within or expand from this.
- **`src/components/report/PulseRing.tsx`** — Already implemented for the duplicate-awareness pulse. Could reuse for a subtle "3rd upvote" animation.
- **`src/components/report/*.tsx`** — PhotoStep's camera capture, compression, and preview patterns are reusable for the resolve flow's resolution photo upload.
- **`src/hooks/useIssues.ts`** — SWR hook for issue list. Will need a mutation helper for optimistic upvote count updates.
- **`src/lib/services/heatmap.service.ts`** — Heatmap weight formula already accounts for RESOLVED cooling. The status transition to In Progress does not affect heatmap weight yet (only RESOLVED reduces it).
- **shadcn components** — `Sheet`, `Sonner` (toast) already installed. Sheet is the bottom sheet implementation. Sonner is the toast library.

### Established Patterns
- **SWR for reads, Server Actions for writes** — Upvote/create, claim, resolve, unclaim, and reopen are all Server Actions. Issue list and upvote counts are SWR reads. Optimistic updates for upvote count (immediate, revalidate on server response).
- **Service layer in `lib/services/`** — Create `lib/services/verification.service.ts` (upvote, proximity checks, 3-upvote transition logic) and `lib/services/status.service.ts` (claim, resolve, unclaim, reopen, state machine guards, status history). Extend `lib/services/ai.service.ts` with the photo comparison method.
- **AI advisory, never gate** — Phase 2 established that AI results inform but never block. Phase 3 extends this to the resolve comparison (D-09).
- **Bottom sheet for multi-step flows** — Phase 2's 3-step report flow establishes the pattern. Phase 3's resolve flow uses the same pattern but with 2 steps (upload → AI review).
- **Computed not stored** — Heatmap weights, proximity checks, and SLA deadlines are computed on-read or at transition time, not cached.
- **Single committed color (amber)** — All new UI surfaces (verified badge, resolve confirm, AI result badge) use amber-500 and its opacity variants.
- **Quiet UI — hide don't disable** — Phase 1/2 established that the UI doesn't show things the user can't do. Phase 3 extends this per D-10.

### Integration Points
- **Google Maps on `app/(main)/page.tsx`** — The info window and all actions live on this page. The mini-map for accuracy correction (D-04) may need a second Maps instance or a lightweight map component.
- **NextAuth session** — All actions require authentication. The info window reads session role to determine which buttons to show (D-06). Middleware checks on API routes.
- **Prisma schema** — The `Issue` model needs new fields: `claimedById` (FK to User, nullable), `claimedAt` (DateTime, nullable), `resolutionPhotoUrl` (String, nullable). New models: `Upvote` (userId, issueId, lat, lng, createdAt; unique on userId+issueId), `StatusHistory` (issueId, fromStatus, toStatus, changedById, changedAt, metadata JSON).
- **`app/api/issues/route.ts`** — Existing GET endpoint. New endpoints: `POST /api/issues/[id]/upvote`, `POST /api/issues/[id]/claim`, `POST /api/issues/[id]/resolve`, `POST /api/issues/[id]/unclaim`, `POST /api/issues/[id]/reopen`, `POST /api/issues/[id]/verify` (admin).
- **Supabase Storage** — Resolution photos uploaded by repairers need the same bucket/storage pattern as report photos from Phase 2 (INFR-03).

## Specific Ideas

- **The info window is the action hub** — every Phase 3 interaction starts from the pin info window. This keeps the map as the primary surface and avoids building separate pages/views prematurely. Phase 5's dashboards will complement this, not replace it.
- **Upvote as a lightweight action** — no confirm, no sheet, no animation on the map. The user taps and moves on. The community effect is felt on the next SWR refresh when the status changes.
- **Geolocation is a gate, not a request** — the system checks accuracy before showing the button. The user never sees a failure — they see the mini-map correction flow first. This avoids the frustration of "I tapped but it failed."
- **AI verification builds trust, not friction** — the repairer sees the AI comparison but always has the final say. This matches how real repair workflows work: the repairer knows they fixed it better than any AI. The AI is a second opinion, not a blocking approval.
- **Keep the info window compact** — actions should fit within or marginally expand the existing w-52. If it gets too tall, consider collapsing optional sections (description, photo) to make room.

## Deferred Ideas

None — discussion stayed within phase scope. Adjacent capabilities (SLA detection, XP/badges, gamification, leaderboard, dashboards, notifications, complaint letters, AI insights, polish/deploy) are explicitly out of scope per ROADMAP and were not proposed.

---

*Phase: 3-Verification + Status Lifecycle*
*Context gathered: 2026-06-29*
