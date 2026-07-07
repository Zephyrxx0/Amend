# Phase 13: Advanced Notifications & Push - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-08
**Phase:** 13-Advanced Notifications & Push
**Areas discussed:** Subscription & saved-locations model, Notification channel split, Detection mechanisms, UI & permission flow

---

## Subscription & Saved-Locations Model

| Option | Description | Selected |
|--------|-------------|----------|
| Per device | Each subscription is its own record linked to userId. Supports multiple browsers/devices per user. | ✓ |
| Per user only | One subscription per user — overwrite on new subscribe. | |
| You decide | Let the agent pick based on implementation complexity | |

**User's choice:** Per device
**Notes:** Cleaner for sending to all of a user's devices.

| Option | Description | Selected |
|--------|-------------|----------|
| New FollowedZone model | Explicit follow/unfollow — user follows zones they care about. | ✓ |
| Derive from user's reported issues | User is notified for zones where they've reported issues. | |
| All zones → user filters | Send all AQI spike alerts to all push subscribers. | |

**User's choice:** New FollowedZone model
**Notes:** Simple, future-proof, and clear intent.

| Option | Description | Selected |
|--------|-------------|----------|
| Simple follow/unfollow | Following a zone means ALL notification types for that zone. | ✓ |
| Per-channel preferences | FollowedZone model has per-channel boolean fields. Overengineered for hackathon. | |

**User's choice:** Simple follow/unfollow
**Notes:** User can unfollow if too noisy.

---

## Notification Channel Split

| Option | Description | Selected |
|--------|-------------|----------|
| Push + email | Both channels for AQI spike alerts. | ✓ |
| Push only | No email for AQI spikes. | |
| Email only | No push for AQI. | |

**User's choice:** Push + email
**Notes:** Email for async/background reading, push for immediate awareness.

| Option | Description | Selected |
|--------|-------------|----------|
| Push only | Municipal alerts are operational — push is appropriate. | ✓ |
| Push + email | Also email for record-keeping. | |
| Push to admins/repairers only | Only push to admin/repairer roles. | |

**User's choice:** Push only
**Notes:** Municipal alerts are operational urgency — push is the right channel. Email would be excessive.

| Option | Description | Selected |
|--------|-------------|----------|
| Push on top of existing email | Phase 5 emails remain; push adds urgency for overdue items. | ✓ |
| Push replaces email | Only push for SLA breaches, no extra email. | |
| Email only (no push for SLA) | Existing Phase 5 email is sufficient. | |

**User's choice:** Push on top of existing email
**Notes:** SLA breach is urgent (issue gone overdue) — push provides immediate alert alongside existing email.

---

## Detection Mechanisms

| Option | Description | Selected |
|--------|-------------|----------|
| Dedicated SLA cron | New cron endpoint (/api/cron/check-sla), runs every 5-10 minutes. | ✓ |
| Hook into existing AQI cron | Run every 30m alongside AQI fetch. 30m delay may feel slow. | |
| On-read detection | No cron — detect when user views the issue. | |

**User's choice:** Dedicated SLA cron
**Notes:** Reuses existing CRON_SECRET cron pattern.

| Option | Description | Selected |
|--------|-------------|----------|
| Threshold crossing | Fire when AQI crosses a significant threshold (e.g., AQI > 100). | ✓ |
| Rate-of-change | Fire when AQI changes by N points within a time window. | |
| Both | Most accurate but most complex. | |

**User's choice:** Threshold crossing
**Notes:** Simple, aligns with EPA AQI breakpoints.

| Option | Description | Selected |
|--------|-------------|----------|
| Inline in existing AQI cron | Compare new reading vs previous after each fetch. | ✓ |
| Separate dedicated cron | New cron for spike detection. More infrastructure. | |

**User's choice:** Inline in existing AQI cron
**Notes:** The AQI data is already fetched in the existing cron — no need for separate infrastructure.

| Option | Description | Selected |
|--------|-------------|----------|
| Inline in checkAndTriggerAlert | Fire notifications immediately when alert is created. | ✓ |
| Polling cron | New cron checks for new unresolved alerts. 5-10m latency. | |

**User's choice:** Inline in checkAndTriggerAlert
**Notes:** Single pipeline — alert creation + notification in one flow.

---

## UI & Permission Flow

| Option | Description | Selected |
|--------|-------------|----------|
| Zone summary sheet + zone list | Bell icon on ZoneSummarySheet and zone list page. | ✓ |
| Only on municipal dashboard | But citizens don't use it. | |
| Settings page only | Clean but buried. | |

**User's choice:** Zone summary sheet + zone list
**Notes:** Matches existing zone interaction pattern.

| Option | Description | Selected |
|--------|-------------|----------|
| On first relevant action | Prompt when user clicks "Follow" or after reporting an issue. | ✓ |
| On page load (deferred) | Gentle banner first, native prompt on click. | |
| After 3rd report | Prompt after user has reported 3+ issues. | |

**User's choice:** On first relevant action
**Notes:** Strong user intent = high acceptance rate.

| Option | Description | Selected |
|--------|-------------|----------|
| Bell icon in UserMenu dropdown | Notifications item with followed zones + unfollow. | ✓ |
| Dedicated /notifications page | New route for what's essentially a settings page. | |
| In-zone only (no management page) | Users follow/unfollow only by clicking the bell. | |

**User's choice:** Bell icon in UserMenu dropdown
**Notes:** Accessible and consistent with existing UX.

---

## The Agent's Discretion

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

## Deferred Ideas

- Per-channel notification preferences per zone — D-03 settled on simple follow/unfollow.
- SMS notifications — Out of scope per PROJECT.md.
- In-app notification center — Not in scope for hackathon.
- Push notification analytics — Nice-to-have, not in scope.
- Push for status changes (Phase 5 extension) — Future enhancement.
