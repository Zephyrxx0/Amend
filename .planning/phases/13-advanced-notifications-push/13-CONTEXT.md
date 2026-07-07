# Phase 13: Advanced Notifications & Push - Context

**Gathered:** 2026-07-08
**Status:** Ready for planning

<domain>
## Phase Boundary

Build a push notification system (Web Push API) for browser notifications and extend the existing email notification system for three trigger types: air quality spikes (NOTF-11), SLA breaches (NOTF-12), and new municipal alerts (NOTF-12). This includes user subscription management (push subscriptions + followed zones), trigger detection, and delivery via both push and email channels.

**Requirements:** NOTF-10 (Web Push API), NOTF-11 (AQI spike alerts to followed zones), NOTF-12 (SLA breach + municipal alert notifications)

</domain>

<decisions>
## Implementation Decisions

### Subscription & Saved-Locations Model
- **D-01:** **Push subscriptions stored per device** — each browser subscription is its own PushSubscription Prisma record, linked to userId via FK. Supports multiple browsers/devices per user.
- **D-02:** **New FollowedZone model** — explicit follow/unfollow pattern (userId + zoneId FK). Users opt into zones they care about, rather than deriving from issue history.
- **D-03:** **Simple follow/unfollow** — following a zone means ALL notification types (AQI spikes, municipal alerts, SLA breaches). No per-channel notification preferences. User can unfollow if too noisy.

### Notification Channel Split
- **D-04:** **AQI spike alerts** — push + email. Both channels for maximum awareness.
- **D-05:** **Municipal alerts** — push only. Operational urgency suits push; email would be excessive.
- **D-06:** **SLA breaches** — push on top of existing email. Phase 5 status change emails remain; push adds urgency when an issue goes overdue. No new email for SLA breaches.

### Detection Mechanisms
- **D-07:** **SLA breach detection** — new dedicated cron endpoint (`/api/cron/check-sla`), runs every 5-10 minutes. Checks for issues past `slaDeadline` without RESOLVED status. Reuses existing CRON_SECRET bearer auth pattern.
- **D-08:** **AQI spike definition** — threshold crossing. Fire when AQI crosses a significant EPA threshold (e.g., from Moderate to Unhealthy for Sensitive Groups, AQI > 100). Simple, aligns with EPA breakpoints.
- **D-09:** **AQI spike trigger** — inline in existing AQI cron. After each AQI fetch succeeds, compare new reading vs previous. If threshold-crossing spike detected, fire notifications to users following that zone.
- **D-10:** **Municipal alert notifications** — inline in `checkAndTriggerAlert`. When PSS > 65 creates a new MunicipalAlert, immediately fire push notifications to users following that zone.

### UI & Permission Flow
- **D-11:** **Follow Zone UI** — bell icon "Follow" button on the ZoneSummarySheet (shows when user clicks a zone on the map) and on a zone list page. Matches existing zone interaction pattern.
- **D-12:** **Push permission prompt timing** — on first relevant action. Prompt when user clicks "Follow" on a zone or after they report an issue. Strong user intent = high acceptance rate. User gesture satisfies browser prompt requirements.
- **D-13:** **Subscription management** — bell icon in UserMenu dropdown. Shows followed zones with unfollow button + push subscription status. No dedicated /notifications page.

### The Agent's Discretion
- Exact Prisma schema field names and types for PushSubscription and FollowedZone models
- Push notification payload shape (title, body, icon, click URL)
- Service worker file location and registration strategy
- VAPID key generation and environment variable naming
- `/api/cron/check-sla` exact interval and implementation details
- AQI threshold values for spike detection mapping
- Exact UI placement of follow bell in ZoneSummarySheet
- Notification deduplication (same user on multiple devices)
- Error handling for failed push deliveries (expired subscriptions cleanup)
- Email template for AQI spike alerts (new react-email template or inline)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & Phase Context
- `.planning/REQUIREMENTS.md` §NOTF-10 — Web Push API integration requirement
- `.planning/REQUIREMENTS.md` §NOTF-11 — AQI spike alerts to saved locations
- `.planning/REQUIREMENTS.md` §NOTF-12 — SLA breach + municipal alert notifications
- `.planning/ROADMAP.md` §Phase 13 — Goal, requirements, dependencies (Phase 11)

### Prior Context (relevant decisions)
- `.planning/phases/10-pollution-severity-score-triggers/10-CONTEXT.md` — D-15 "Store alert only. Notifications (Web Push, email) are Phase 13's responsibility." MunicipalAlert model, alert lifecycle, cooldown rules
- `.planning/phases/11-municipal-operations-dashboard/11-CONTEXT.md` — Deferred: "Alert notifications (Web Push, email) — Phase 13 handles notification delivery for new alerts." Alert card UI patterns
- `.planning/phases/05-dashboards-ai-features/05-CONTEXT.md` — Existing email notification pattern (Resend, react-email, fire-and-forget)

### Existing Code Infrastructure
- `src/lib/services/email.service.ts` — Existing Resend email service. Pattern for new AQI spike email. Non-blocking fire-and-forget pattern.
- `src/app/actions/status.ts` — Existing email integration on status transitions. Pattern for integrating push alongside existing email.
- `src/lib/services/alert.service.ts` — `getActiveAlerts()`, `updateAlertStatus()`. Alert lifecycle management.
- `src/lib/services/pss.service.ts` — `checkAndTriggerAlert(zoneId)`. Inline notification hook point for municipal alerts (D-10).
- `src/app/api/cron/fetch-aqi/route.ts` — Existing AQI cron with CRON_SECRET auth, zone iteration. AQI spike detection hooks in here (D-09).
- `src/app/api/cron/fetch-firms/route.ts` — Existing FIRMS cron. Pattern for new SLA cron endpoint (D-07).
- `prisma/schema.prisma` — Zone model (for FollowedZone FK), User model (for PushSubscription FK), MunicipalAlert model, Issue model (slaDeadline field for SLA checking)
- `src/components/map/ZoneSummarySheet.tsx` — Zone summary bottom sheet. Follow bell icon placement here (D-11).
- `src/components/UserMenu.tsx` — Existing user menu. Notification management entry point (D-13).
- `src/lib/services/auth.service.ts` — `getCurrentUser()` pattern for auth checks when sending notifications
- `src/lib/logger.ts` — `logError()` pattern for notification delivery error logging

### Constants & Config
- `src/lib/constants.ts` — MUMBAI_ZONES array (zone list for follow/unfollow), MUMBAI_CENTER
- `src/types/index.ts` — Existing type definitions (zone, alert types extend for push)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **Email service** (`src/lib/services/email.service.ts:1-72`) — Full Resend email pattern with react-email rendering. Add `sendAQISpikeEmail()` following the same structure.
- **Cron pattern** (`src/app/api/cron/fetch-aqi/route.ts`, `fetch-firms/route.ts`) — CRON_SECRET bearer auth, zone iteration loop. Reuse for SLA cron (D-07) and AQI spike notification trigger (D-09).
- **PSS alert trigger** (`src/lib/services/pss.service.ts:98-115`) — `checkAndTriggerAlert` creates MunicipalAlert records. Notification hook point after alert creation (D-10).
- **Status action pattern** (`src/app/actions/status.ts:19-59`) — `sendTransitionEmails` helper shows fire-and-forget email + push notification integration pattern.
- **ZoneSummarySheet** (`src/components/map/ZoneSummarySheet.tsx`) — Zone detail bottom sheet. Add "Follow" bell button and subscription state.

### Established Patterns
- **Non-blocking notification** — Email sends are `void`-called, never block the main action. Push notifications follow the same pattern.
- **CRON_SECRET auth** — All cron endpoints use Bearer token auth. New SLA cron follows same approach.
- **Fire-and-forget** — Notification failures are logged, never thrown. `logError()` for error tracking.
- **Server Action pattern** — Existing `"use server"` actions in `src/app/actions/`. Push subscription management actions follow same pattern.
- **SWR for client data** — Followed zone list fetched via SWR hook. Subscription state managed client-side.

### Integration Points
- **prisma/schema.prisma** — Add `PushSubscription` model (userId, endpoint, keys, userAgent, createdAt) and `FollowedZone` model (userId, zoneId createdAt).
- **New Server Actions** — `src/app/actions/notifications.ts`: `subscribePush()`, `unsubscribePush()`, `followZone()`, `unfollowZone()`.
- **New API routes** — `/api/cron/check-sla` — SLA breach detection + notification dispatch.
- **Existing AQI cron** — Add spike detection + notification after each zone fetch.
- **Existing PSS service** — Add notification dispatch after `checkAndTriggerAlert` creates a new alert.
- **ZoneSummarySheet** — Add follow/unfollow bell icon + subscription state.
- **UserMenu** — Add "Notifications" item with followed zones list + manage subscriptions.
- **public/sw.js** — New service worker file for handling push events and notification clicks.
- **Root layout** — Service worker registration script.

</code_context>

<specifics>
## Specific Ideas

- Push notifications should feel urgent but not alarming — clear title ("AQI Alert: Bandra"), concise body ("AQI is now 142 — Unhealthy for Sensitive Groups"), and click-through to the map centered on that zone.
- AQI spike notification body should include the AQI value and the EPA category name — actionable without opening the app.
- SLA breach push should deep-link to the map zoomed to the overdue issue.
- Municipal alert push should deep-link to the municipal dashboard's Live Alerts tab.
- Follow/unfollow should be instant (optimistic update in the UI) — no loading spinners for a simple toggle.
- The FollowedZone model enables future features: "What's happening in my zones?" digest, zone-specific notification preferences.

</specifics>

<deferred>
## Deferred Ideas

- **Per-channel notification preferences per zone** — D-03 settled on simple follow/unfollow. Could be added later if users find push+email for all types too noisy.
- **SMS notifications** — Out of scope per PROJECT.md (TCPA cost/regulatory burden).
- **In-app notification center** — A persistent notification tray within the app (not push). Not in scope — push + email is sufficient for hackathon.
- **Push notification analytics** — Tracking delivery rates, open rates. Nice-to-have, not in scope.
- **Push for status changes (Phase 5 extension)** — Currently only email. Could add push alongside email for status transitions, but NOTF-10..12 don't require it. Future enhancement.

</deferred>

---

*Phase: 13-Advanced Notifications & Push*
*Context gathered: 2026-07-08*
