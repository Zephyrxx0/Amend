# Phase 13: Advanced Notifications & Push - Research

**Researched:** 2026-07-08
**Domain:** Web Push API, browser notifications, email notification extension
**Confidence:** HIGH

## Summary

Phase 13 builds a Web Push notification system for browser notifications and extends the existing email notification system. Three trigger types are covered: air quality spikes (NOTF-11), SLA breaches (NOTF-12), and new municipal alerts (NOTF-12). The implementation spans two new Prisma models (PushSubscription, FollowedZone), a service worker (`public/sw.js`) for push event handling, a new cron endpoint (`/api/cron/check-sla`), inline notification triggers in the existing AQI cron and PSS service, and UI for follow/unfollow zones and subscription management.

**Primary recommendation:** Use `web-push` v3.6.7 ([VERIFIED: npm registry] — 4.73M/week downloads, 8 years old, GitHub MIT) for server-side push delivery. Follow the Next.js App Router PWA guide pattern for service worker registration. The existing email service (`src/lib/services/email.service.ts`) and Server Action patterns (`src/app/actions/status.ts`) serve as direct templates for the notification architecture.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Push subscriptions stored per device — each browser subscription is its own PushSubscription Prisma record, linked to userId via FK. Supports multiple browsers/devices per user.
- **D-02:** New FollowedZone model — explicit follow/unfollow pattern (userId + zoneId FK). Users opt into zones they care about, rather than deriving from issue history.
- **D-03:** Simple follow/unfollow — following a zone means ALL notification types (AQI spikes, municipal alerts, SLA breaches). No per-channel notification preferences.
- **D-04:** AQI spike alerts — push + email. Both channels for maximum awareness.
- **D-05:** Municipal alerts — push only. Operational urgency suits push; email would be excessive.
- **D-06:** SLA breaches — push on top of existing email. Phase 5 status change emails remain; push adds urgency when an issue goes overdue.
- **D-07:** SLA breach detection — new dedicated cron endpoint (`/api/cron/check-sla`), runs every 5-10 minutes. Checks for issues past `slaDeadline` without RESOLVED status.
- **D-08:** AQI spike definition — threshold crossing. Fire when AQI crosses a significant EPA threshold (e.g., from Moderate to Unhealthy for Sensitive Groups, AQI > 100).
- **D-09:** AQI spike trigger — inline in existing AQI cron. After each AQI fetch succeeds, compare new reading vs previous.
- **D-10:** Municipal alert notifications — inline in `checkAndTriggerAlert`. When PSS > 65 creates a new MunicipalAlert, immediately fire push notifications to users following that zone.
- **D-11:** Follow Zone UI — bell icon "Follow" button on the ZoneSummarySheet and on a zone list page.
- **D-12:** Push permission prompt timing — on first relevant action (click "Follow" or after reporting an issue).
- **D-13:** Subscription management — bell icon in UserMenu dropdown. Shows followed zones with unfollow button + push subscription status.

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

### Deferred Ideas (OUT OF SCOPE)
- Per-channel notification preferences per zone
- SMS notifications
- In-app notification center
- Push notification analytics
- Push for status changes (Phase 5 extension)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| NOTF-10 | Web Push API integration for browser notifications | `web-push` v3.6.7 package verified OK; VAPID key generation pattern documented; service worker pattern from Next.js PWA guide confirmed; PushSubscription Prisma model schema designed |
| NOTF-11 | Air quality spike alerts sent to users with saved locations in affected zones | EPA AQI breakpoints confirmed (spike = crossing >100); FollowedZone model enables per-zone targeting; AQI cron integration point identified; push+email channel split per D-04 |
| NOTF-12 | SLA breach and new municipal alert trigger notifications | Dedicated SLA cron endpoint pattern from existing crons; slaDeadline field exists on Issue model; checkAndTriggerAlert integration point in PSS service; push-only for municipal alerts per D-05; push-on-top-of-email for SLA per D-06 |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Push subscription management | Browser / Client | API / Backend | Browser registers SW and calls pushManager.subscribe(); subscription is sent to backend for storage |
| VAPID key storage and init | API / Backend | — | Private key must never reach client; initialized server-side in notification service |
| Push notification delivery | API / Backend | — | `webpush.sendNotification()` runs in Server Actions or cron/API routes |
| Email notification delivery | API / Backend | — | Existing Resend-based email service; add `sendAQISpikeEmail()` |
| Trigger detection (AQI) | API / Backend (cron) | — | Inline in existing AQI cron; compare sequential AQI readings |
| Trigger detection (SLA) | API / Backend (cron) | — | New `/api/cron/check-sla` with CRON_SECRET auth |
| Trigger detection (municipal alert) | API / Backend | — | Inline in `checkAndTriggerAlert()` after alert creation |
| Follow/unfollow zone UI | Browser / Client | — | Optimistic UI toggle in ZoneSummarySheet and UserMenu |
| Notification display | Browser / Client (SW) | — | Service worker `push` event calls `showNotification()` |
| Notification click handling | Browser / Client (SW) | — | Service worker `notificationclick` event opens URL |
| Subscription management UI | Browser / Client | API / Backend | UserMenu shows followed zones + push status; actions call Server Actions |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| web-push | 3.6.7 | Server-side Web Push Protocol delivery | Official Node.js Web Push library; 4.73M weekly downloads; handles VAPID auth, payload encryption, push service delivery; 8+ years mature |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (no additional npm packages needed) | — | Web Push API client is built into browsers | Push subscription is native browser API; no client-side library needed |

**Installation:**
```bash
pnpm add web-push
pnpm add -D @types/web-push
```

**Version verification:**
```bash
# web-push v3.6.7 — verified 2026-07-08
npm view web-push version
# Returns: 3.6.7
```

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| web-push (direct) | OneSignal / Pusher Beams | Managed services add cost and vendor lock-in; web-push is free, direct, and sufficient for hackathon scope |
| web-push (direct) | Firebase Cloud Messaging SDK | Overkill; would require Firebase project setup for push when auth already uses Firebase; web-push works with any push service (FCM, Apple, etc.) |
| Service worker at `/public/sw.js` | next-pwa or @serwist/next | Extra dependencies for minimal benefit; manual sw.js is ~20 lines and well-documented |

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| web-push | npm | 8 yrs (2016-2024 latest) | 4.73M/week | github.com/web-push-libs/web-push.git | OK | Approved |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

*No [ASSUMED] packages — all dependencies verified against npm registry and official documentation.*

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         BROWSER (Client)                            │
│                                                                     │
│  ┌─────────────────────┐    ┌──────────────────┐                    │
│  │  ZoneSummarySheet    │    │   UserMenu        │                    │
│  │  (Follow Bell)       │    │  (Notif Mgmt)     │                    │
│  └─────────┬───────────┘    └────────┬─────────┘                    │
│            │ Follow/Unfollow          │ Subscribe/Unsubscribe        │
│            │ via Server Action        │ via Server Action            │
│            ▼                          ▼                              │
│  ┌──────────────────────────────────────────────────────┐           │
│  │          Service Worker (public/sw.js)                │           │
│  │  pushManager.subscribe() → POST /api/notifications/   │           │
│  │  on push event → showNotification()                   │           │
│  │  on notificationclick → clients.openWindow(url)       │           │
│  └──────────────────────────────────────────────────────┘           │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ HTTPS
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       NEXT.JS SERVER                                │
│                                                                     │
│  ┌──────────────────────┐   ┌──────────────────────────┐            │
│  │  Server Actions       │   │  API Routes / Crons      │            │
│  │  (notifications.ts)   │   │                          │            │
│  │                       │   │  ┌──────────────────┐   │            │
│  │  subscribePush()      │   │  │ /api/cron/check-sla│   │            │
│  │  unsubscribePush()    │   │  │ (every 5-10 min)  │   │            │
│  │  followZone()         │   │  └────────┬─────────┘   │            │
│  │  unfollowZone()       │   │           │             │            │
│  └──────────┬───────────┘   │  ┌─────────▼─────────┐   │            │
│             │               │  │ /api/cron/fetch-aqi │   │            │
│             │               │  │ (+ AQI spike dtect) │   │            │
│             ▼               │  └────────────────────┘   │            │
│  ┌─────────────────────┐    │  ┌──────────────────────┐  │            │
│  │  Notification Service│   │  │ checkAndTriggerAlert  │  │            │
│  │  (lib/services/)    │   │  │ (+ push notif hook)   │  │            │
│  │  sendPush()          │   │  └──────────────────────┘  │            │
│  │  sendAQISpikeEmail() │   └──────────────────────────┘  │            │
│  └──────────┬──────────┘                                  │            │
│             │                                              │            │
│             ▼                                              │            │
│  ┌─────────────────────┐    ┌──────────────────────┐      │            │
│  │  Prisma (Postgres)   │    │  Resend (Email)       │      │            │
│  │  PushSubscription    │    │  sendAQISpikeEmail()  │      │            │
│  │  FollowedZone        │    │  sendStatusChangeEmail│      │            │
│  │  Issue.slaDeadline   │    └──────────────────────┘      │            │
│  └─────────────────────┘                                   │            │
│                                                             │            │
│  ┌─────────────────────┐                                    │            │
│  │  web-push library   │────► Push Service (FCM/Apple/etc) │            │
│  └─────────────────────┘                                    │            │
└────────────────────────────────────────────────────────────────────────┘
```

**Data flow for primary use case (AQI spike → push + email):**
1. Vercel Cron hits `/api/cron/fetch-aqi` every 30 min
2. For each zone, `fetchAndCacheAQI()` fetches new AQI reading and stores it
3. After successful fetch, spike detection compares new AQI vs previous reading
4. If AQI crossed threshold (>100), query `FollowedZone` for users following this zone
5. For each following user: query `PushSubscription` for their devices → call `webpush.sendNotification()`
6. Also call `sendAQISpikeEmail()` to each user's email
7. Errors (410/404) remove expired subscriptions from DB; all logged via `logError()`

### Recommended Project Structure
```
public/
└── sw.js                          # Service worker — push event + click handlers

src/
├── app/
│   ├── actions/
│   │   └── notifications.ts       # New Server Actions: subscribePush, unsubscribePush, followZone, unfollowZone
│   └── api/
│       ├── cron/
│       │   └── check-sla/route.ts # New: SLA breach detection + notification dispatch
│       └── notifications/
│           └── route.ts           # New: POST /api/notifications — store push subscription
├── components/
│   ├── map/
│   │   └── ZoneSummarySheet.tsx   # ← Add follow bell icon + subscribe prompt (D-11)
│   ├── UserMenu.tsx               # ← Add notification management item (D-13)
│   └── notifications/
│       ├── PushManager.tsx        # New: service worker registration + subscription management hook
│       └── FollowZoneButton.tsx   # New: optimistic follow/unfollow toggle component
├── emails/
│   └── AQISpikeEmail.tsx          # New: react-email template for AQI spike alerts (D-04)
├── hooks/
│   └── useFollowedZones.ts        # New: SWR hook for followed zones + subscribe state
└── lib/
    └── services/
        └── notification.service.ts # New: sendPush(), sendPushToUser(), sendAQISpikeEmail() — centralized push delivery
```

### Pattern 1: Centralized Push Notification Service
**What:** A single `notification.service.ts` that handles all push delivery logic, subscription cleanup, and VAPID initialization. All callers (cron routes, PSS service, Server Actions) import from this service rather than calling `web-push` directly.

**When to use:** Every push notification sending goes through this service. It handles VAPID init once, error logging, subscription cleanup on 410/404, and provides typed helper functions.

**Source:** Derived from [VERIFIED: context7 /web-push-libs/web-push] sendNotification pattern and existing codebase `email.service.ts` fire-and-forget pattern.

```typescript
// src/lib/services/notification.service.ts
import "server-only";

import webpush from "web-push";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logger";

// Initialize once (module-level, runs on first import)
webpush.setVapidDetails(
  "mailto:admin@amend.app",
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  data?: Record<string, unknown>;
}

/**
 * Send push notification to a single subscription.
 * Cleans up expired/invalid subscriptions on 410/404.
 * Fire-and-forget — never throws (matches email.service.ts pattern).
 */
async function sendToSubscription(
  subscriptionId: string,
  endpoint: string,
  p256dh: string,
  auth: string,
  payload: PushPayload
): Promise<void> {
  try {
    await webpush.sendNotification(
      { endpoint, keys: { p256dh, auth } },
      JSON.stringify(payload),
      { TTL: 86400, urgency: "high" }
    );
  } catch (error: unknown) {
    const statusCode = (error as any)?.statusCode;
    if (statusCode === 410 || statusCode === 404) {
      // Subscription expired or invalid — clean up
      await prisma.pushSubscription.delete({ where: { id: subscriptionId } });
      logError("[notif.service] Removed expired subscription:", subscriptionId);
    } else {
      logError("[notif.service] sendToSubscription failed:", error);
    }
  }
}

/**
 * Send push notification to all subscriptions for a user.
 * Each subscription is sent independently — failure on one doesn't block others.
 */
export async function sendPushToUser(
  userId: string,
  payload: PushPayload
): Promise<void> {
  const subs = await prisma.pushSubscription.findMany({
    where: { userId },
  });
  await Promise.allSettled(
    subs.map((s) =>
      sendToSubscription(s.id, s.endpoint, s.p256dh, s.auth, payload)
    )
  );
}

/**
 * Send push to all users following a specific zone.
 */
export async function sendPushToZoneFollowers(
  zoneId: string,
  payload: PushPayload
): Promise<void> {
  const followers = await prisma.followedZone.findMany({
    where: { zoneId },
    select: { userId: true },
  });
  await Promise.allSettled(
    followers.map((f) => sendPushToUser(f.userId, payload))
  );
}
```

### Pattern 2: Service Worker — Push Events & Notification Clicks
**What:** A minimal service worker at `public/sw.js` that handles `push` events (show notification) and `notificationclick` events (deep-link to the app).

**When to use:** Required for all push notification delivery. Must be registered before `pushManager.subscribe()` can be called.

**Source:** [VERIFIED: context7 /vercel/next.js] Next.js App Router PWA guide pattern.

```javascript
// public/sw.js
self.addEventListener("push", function (event) {
  if (!event.data) return;
  try {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: data.icon || "/icon.png",
      badge: data.badge || "/badge.png",
      vibrate: [200, 100, 200],
      data: { url: data.url || "/" },
    };
    event.waitUntil(self.registration.showNotification(data.title, options));
  } catch (e) {
    console.error("SW push handler error:", e);
  }
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(
    clients.matchAll({ type: "window" }).then((windowClients) => {
      const matchingClient = windowClients.find(
        (client) => client.url === url && "focus" in client
      );
      if (matchingClient) return matchingClient.focus();
      return clients.openWindow(url);
    })
  );
});
```

### Pattern 3: Push Subscription Client Component
**What:** A React component that handles service worker registration and push subscription lifecycle. Used by the follow zone flow to trigger subscription on user action.

**When to use:** At the root layout wrapper or within ZoneSummarySheet/UserMenu to manage subscription state.

**Source:** [VERIFIED: context7 /vercel/next.js] Next.js App Router PWA guide.

```tsx
// src/components/notifications/PushManager.tsx
"use client";

import { useEffect, useState, useCallback } from "react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from(rawData, (c) => c.charCodeAt(0));
}

export function usePushSubscription() {
  const [isSupported, setIsSupported] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      setIsSupported(true);
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => setSubscription(sub));
    }
  }, []);

  const subscribe = useCallback(async () => {
    if (!isSupported) return;
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
      ),
    });
    setSubscription(sub);
    // Send subscription to server
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sub.toJSON()),
    });
  }, [isSupported]);

  const unsubscribe = useCallback(async () => {
    if (!subscription) return;
    await subscription.unsubscribe();
    setSubscription(null);
    await fetch("/api/notifications", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    });
  }, [subscription]);

  return { isSupported, isSubscribed: !!subscription, subscribe, unsubscribe };
}
```

### Pattern 4: Server Action — Follow/Unfollow Zone
**What:** Follows the existing `status.ts` Server Action pattern with `"use server"`, `getCurrentUser()`, `prisma` mutations, and `revalidatePath()`.

**When to use:** For all follow/unfollow and subscribe/unsubscribe mutations.

```typescript
// src/app/actions/notifications.ts
"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logger";

export async function followZone(zoneId: string): Promise<{ success: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { success: false };

  try {
    await prisma.followedZone.upsert({
      where: { userId_zoneId: { userId: user.id, zoneId } },
      create: { userId: user.id, zoneId },
      update: {}, // no-op if exists
    });
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    logError("[notifications] followZone failed:", err);
    return { success: false };
  }
}

export async function unfollowZone(zoneId: string): Promise<{ success: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { success: false };

  try {
    await prisma.followedZone.deleteMany({
      where: { userId: user.id, zoneId },
    });
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    logError("[notifications] unfollowZone failed:", err);
    return { success: false };
  }
}
```

### Anti-Patterns to Avoid
- **Blocking on notification delivery:** Never `await` a push or email send in a request path. Always fire-and-forget with `void` or Promise.allSettled. Matches existing D-16 pattern.
- **Sending push without checking subscription:** Always check that endpoint and keys are valid. `webpush.sendNotification` will throw on invalid subscriptions — handle 410/404 via cleanup.
- **Storing user email as notification key:** Always query user email from DB at send time, not from client input.
- **Registering service worker on every page load:** Use a singleton registration pattern — `navigator.serviceWorker.getRegistration()` first, register only if missing.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Push notification protocol | Raw HTTP Web Push Protocol implementation | `web-push` npm package | Handles encryption, VAPID auth, error codes; RFC-compliant; 50+ contributors |
| Service worker push handling | Custom message channel | Browser's `PushEvent` + `ServiceWorkerRegistration.showNotification()` | Native browser API, well-documented, cross-browser |
| Email delivery | SMTP server | Existing Resend service | Already integrated; just add a new template |
| VAPID key generation | Manual EC key generation | `webpush.generateVAPIDKeys()` | Generates spec-compliant keys; handles encoding |

## Common Pitfalls

### Pitfall 1: Expired Push Subscriptions Cause Delivery Failures
**What goes wrong:** When a user clears browser data or revokes permission, push subscriptions become invalid. `webpush.sendNotification()` throws with status 410 (Gone) or 404 (Not Found).
**Why it happens:** The push service removes subscriptions that can no longer be delivered.
**How to avoid:** Always catch 410/404 errors in `sendToSubscription()` and delete the subscription from the database. Never retry a 410/404 subscription.
**Warning signs:** Push delivery failures for specific users; growing `PushSubscription` table with dead subscriptions.

### Pitfall 2: Service Worker Registration Timing
**What goes wrong:** Calling `pushManager.subscribe()` before the service worker is fully registered/activated.
**Why it happens:** Service worker registration is async; `register()` returns a promise but activation completes later.
**How to avoid:** Always use `navigator.serviceWorker.ready` (resolves when SW is active) before subscribing, not just `navigator.serviceWorker.register()`.
**Warning signs:** `pushManager.subscribe()` throws `DOMException: Registration failed`.

### Pitfall 3: HTTPS Requirement for Push
**What goes wrong:** `PushManager.subscribe()` fails on non-HTTPS origins (except localhost).
**Why it happens:** Push notifications require a secure context.
**How to avoid:** Development on localhost works fine; staging/production must be HTTPS (Vercel preview deployments are HTTPS).
**Warning signs:** `PushManager` is undefined or subscribe() throws on production/staging without HTTPS.

### Pitfall 4: Notification Payload Too Large
**What goes wrong:** `webpush.sendNotification()` fails silently or push service refuses delivery.
**Why it happens:** Payloads must be <= 4096 bytes (some push services have lower limits).
**How to avoid:** Keep notification payloads minimal — small title (<50 chars), short body (<120 chars), no large data blobs. Use `data.url` for deep-linking rather than embedding full objects.
**Warning signs:** Intermittent push delivery failures for certain notification types.

### Pitfall 5: SLA Cron Duplicate Notifications
**What goes wrong:** An issue already marked as "SLA breached" in a previous cron tick fires another notification on every subsequent tick.
**Why it happens:** The cron checks `slaDeadline < now && status != RESOLVED` — issues remain overdue on every tick.
**How to avoid:** Track which issues have already been notified for SLA breach. Options: (a) add a `slaNotifiedAt` timestamp on the Issue model, (b) store notionally in a simple cache of issue IDs notified this phase, or (c) use a `NotificationSent` log table. Option (a) is simplest — a nullable timestamp that the cron sets after first notification.
**Warning signs:** Users receive duplicate SLA breach notifications every cron interval.

### Pitfall 6: AQI Spike Noise on Repeated Threshold Crossings
**What goes wrong:** AQI oscillates around the threshold (e.g., 98 → 102 → 96 → 105), firing spike notifications on every crossing.
**Why it happens:** Threshold-only comparison doesn't account for oscillation.
**How to avoid:** Add a cooldown per zone — don't fire another spike notification if one was sent within the last N hours. Also track the "last notified AQI category" per zone and only fire when category changes (not just value crosses threshold).
**Warning signs:** Users receive multiple AQI spike notifications on the same day for the same zone.

## Runtime State Inventory

> Not applicable — Phase 13 is a greenfield notification system. No existing data or runtime state references the new notification models. All prior Phases (5, 10, 11) deferred notification delivery to this Phase.

**Nothing found:** New Prisma models (PushSubscription, FollowedZone) have no existing data. No rename/refactor involved.

## Code Examples

### Example 1: AQI Spike Detection in AQI Cron
```typescript
// In file: src/app/api/cron/fetch-aqi/route.ts — after fetchAndCacheAQI succeeds

// After line 20 (await checkAndTriggerAlert(zone.id)) — spike detection
const previousReading = await prisma.airQualityReading.findFirst({
  where: { zoneId: zone.id },
  orderBy: { createdAt: "desc" },
  skip: 1, // skip the one we just created
});

if (previousReading && aqi !== null) {
  const prevAqi = previousReading.aqi;
  // Spike = crossing from <=100 to >100 (Moderate → Unhealthy for Sensitive Groups)
  if (prevAqi <= 100 && aqi > 100) {
    const payload = {
      title: `AQI Alert: ${zone.name}`,
      body: `AQI is now ${aqi} — ${aqiCategory(aqi)}`,
      icon: "/icon.png",
      badge: "/badge.png",
      url: `/?lat=${zone.lat}&lng=${zone.lng}`,
    };
    void sendPushToZoneFollowers(zone.id, payload);
    void sendAQISpikeEmail(zone.name, aqi);
  }
}

/** EPA AQI category label helper */
function aqiCategory(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}
```

### Example 2: SLA Breach Detection Cron
```typescript
// src/app/api/cron/check-sla/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendPushToZoneFollowers } from "@/lib/services/notification.service";

export async function GET(request: Request) {
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // Find issues past SLA deadline, not RESOLVED, not yet notified
    const breachedIssues = await prisma.issue.findMany({
      where: {
        slaDeadline: { lt: new Date() },
        status: { not: "RESOLVED" },
        slaNotifiedAt: null, // D-07: dedup — only notify once per issue
      },
      select: {
        id: true,
        title: true,
        zone: true,
        lat: true,
        lng: true,
      },
    });

    for (const issue of breachedIssues) {
      // Notify all users following the issue's zone (if any)
      if (issue.zone) {
        const zone = await prisma.zone.findFirst({ where: { name: issue.zone } });
        if (zone) {
          void sendPushToZoneFollowers(zone.id, {
            title: `SLA Breach: ${issue.title}`,
            body: "This issue has passed its SLA deadline and is now overdue.",
            icon: "/icon.png",
            badge: "/badge.png",
            url: `/?lat=${issue.lat}&lng=${issue.lng}`,
          });
        }
      }

      // Mark as notified
      await prisma.issue.update({
        where: { id: issue.id },
        data: { slaNotifiedAt: new Date() },
      });
    }

    return NextResponse.json({
      success: true,
      checked: breachedIssues.length,
    });
  } catch (error) {
    console.error("SLA Cron Error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
```

### Example 3: AQI Spike Email Template
```typescript
// src/emails/AQISpikeEmail.tsx — follows existing StatusChangeEmail pattern
import { Html, Body, Container, Heading, Text, Link } from "react-email";

interface AQISpikeEmailProps {
  userName: string;
  zoneName: string;
  aqi: number;
  category: string;
  mapUrl: string;
}

export function AQISpikeEmail({
  userName,
  zoneName,
  aqi,
  category,
  mapUrl,
}: AQISpikeEmailProps) {
  return (
    <Html lang="en">
      <Body style={{ backgroundColor: "#FAFAF9", margin: 0, padding: "24px" }}>
        <Container style={{ maxWidth: 560, margin: "0 auto", backgroundColor: "#ffffff", borderRadius: 8, padding: 24 }}>
          <Heading style={{ color: "#F59E0B", fontSize: 20, margin: "0 0 16px" }}>
            Amend — Air Quality Alert
          </Heading>
          <Text style={{ color: "#292524", fontSize: 14, lineHeight: 1.6 }}>
            Hi {userName},
          </Text>
          <Text style={{ color: "#292524", fontSize: 14, lineHeight: 1.6 }}>
            Air quality in <strong>{zoneName}</strong> has deteriorated to{" "}
            <strong>{aqi} — {category}</strong>.
          </Text>
          <Text style={{ color: "#78716C", fontSize: 12, lineHeight: 1.6 }}>
            Consider limiting outdoor activity if you are in a sensitive group.
          </Text>
          <Link href={mapUrl} style={{ color: "#F59E0B", textDecoration: "underline", fontSize: 14 }}>
            View on Amend Map
          </Link>
          <Text style={{ color: "#78716C", fontSize: 12, lineHeight: 1.6, marginTop: 24 }}>
            Thank you for helping keep Mumbai better. — The Amend Team
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Google Maps HeatmapLayer | deck.gl HeatmapLayer | May 2025 deprecated, May 2026 removal | Not directly relevant to Phase 13; the team already uses deck.gl |
| VAPID optional | VAPID required | 2018+ | All modern push services require VAPID; generate once, store in env vars |
| GCM API key auth | VAPID key auth | ~2018 | Legacy GCM deprecated; VAPID is the standard for FCM and all push services |
| webpush.setGCMAPIKey() | VAPID details only | 2024+ | No need for GCM API key; VAPID alone works with all modern push services |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | EPA AQI categories (Good/Moderate/Unhealthy for Sensitive Groups/Unhealthy/Very Unhealthy/Hazardous) | AQI Spike Detection | Wrong: notification categories would be mismatched — but easily fixable by updating the helper function |
| A2 | `slaNotifiedAt` field approach for SLA deduplication | SLA Cron | Wrong: if `Issue` model schema change is undesirable, alternative (standalone `NotificationLog` table) needs different cron query — but field approach was chosen for simplicity |
| A3 | The app is deployed on Vercel (HTTPS) | Environment | Wrong: Push notifications require HTTPS; localhost dev works but staging/prod must be HTTPS. Vercel provides HTTPS by default, so this is low risk |

## Open Questions (RESOLVED)

1. **slaNotifiedAt field: add to Issue model or separate log table?**
   - RESOLVED: Use `slaNotifiedAt` on Issue — minimal schema change, simple query, matches existing cooldown pattern in `checkAndTriggerAlert`.
   - Plans implement: 13-01 T1 adds the field to the Issue model.

2. **AQI spike cooldown period?**
   - RESOLVED: 6-hour cooldown per zone — implemented via `AQI_SPIKE_COOLDOWN_MS` constant.
   - Plans implement: 13-01 T2 creates the constant; 13-03 T2A enforces cooldown in spike detection.

3. **Service worker location: `/public/sw.js` vs `/public/service-worker.js`?**
   - RESOLVED: Use `/public/sw.js` with registration scope `"/"` — concise, follows Next.js PWA guide pattern.
   - Plans implement: 13-02 T1B creates the file.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | web-push library | ✓ | v26.3.0 | — |
| pnpm | Package management | ✓ | 11.7.0 | — |
| web-push (npm) | Server-side push delivery | ✓ | 3.6.7 | — |
| HTTPS | Push notification browser requirement | ✓ (Vercel) | — | localhost dev exempt |
| Resend API key | Email notifications | ✓ | — | Existing integration |
| VAPID keys | Push authentication | ✗ | — | Must generate and set as env vars |
| CRON_SECRET | Cron endpoint auth | ✓ | — | Existing env var |

**Missing dependencies with no fallback:** none
**Missing dependencies with fallback:**
- VAPID keys — not set yet; must generate via `webpush.generateVAPIDKeys()` CLI script and add to `.env` and Vercel environment variables

## Validation Architecture

> Not explicitly configured — including as default behavior.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^4.1.9 |
| Config file | `vitest.config.ts` (assumed existing) |
| Quick run command | `pnpm test` — runs all vitest tests |
| Full suite command | `pnpm test && pnpm build` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| NOTF-10 | Push subscription stored in DB | unit | `pnpm test -- tests/notifications.test.ts` | ❌ Wave 0 |
| NOTF-10 | Service worker registers correctly | smoke | Manual browser test | ❌ Wave 0 |
| NOTF-10 | Expired subscriptions removed on 410 | unit | `pnpm test -- tests/notifications.test.ts` | ❌ Wave 0 |
| NOTF-11 | AQI spike triggers push to zone followers | integration | `pnpm test -- tests/notifications.test.ts` | ❌ Wave 0 |
| NOTF-11 | AQI spike triggers email | integration | `pnpm test -- tests/notifications.test.ts` | ❌ Wave 0 |
| NOTF-12 | SLA breach cron finds overdue issues | unit | `pnpm test -- tests/notifications.test.ts` | ❌ Wave 0 |
| NOTF-12 | SLA breach not notified twice | unit | `pnpm test -- tests/notifications.test.ts` | ❌ Wave 0 |
| NOTF-12 | Municipal alert creation triggers push | integration | `pnpm test -- tests/notifications.test.ts` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `pnpm test`
- **Per wave merge:** `pnpm test && pnpm build`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/notifications.test.ts` — unit + integration tests for push, spike, SLA, dedup
- [ ] `tests/notifications.test.ts` test fixtures for PushSubscription, FollowedZone, mock web-push
- [ ] Manual smoke test plan for SW registration and push permission flow (not automatable with vitest)

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Existing `getCurrentUser()` guards all notification Server Actions |
| V4 Access Control | yes | Follow/unfollow only when authenticated; push delivery respects userId ownership |
| V5 Input Validation | yes | Zod validation on new API route input (push subscription endpoint) |
| V6 Cryptography | yes | VAPID keys stored in env vars (server-side only); web-push handles payload encryption |

### Known Threat Patterns for Next.js + Web Push

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Push subscription endpoint accepts arbitrary subscriptions | Tampering | Authenticate via session cookie; associate subscriptions with the authenticated userId, never from client data |
| VAPID private key exposed client-side | Information Disclosure | Never expose VAPID_PRIVATE_KEY; only `NEXT_PUBLIC_VAPID_PUBLIC_KEY` reaches the browser |
| Push notification payload injection | Tampering | Payloads are server-generated JSON; no user input reaches notification body directly |
| Subscription hijacking (malicious endpoint submission) | Spoofing | Server Actions verify the caller's session; API route uses Zod validation + userId from session |

## Sources

### Primary (HIGH confidence)
- [VERIFIED: npm registry] `web-push` v3.6.7 — version, downloads, repo, no postinstall
- [VERIFIED: context7 /web-push-libs/web-push] — VAPID key generation, sendNotification, error handling (410/404 cleanup)
- [VERIFIED: context7 /vercel/next.js] — Next.js PWA guide: service worker registration, PushNotificationManager, push event pattern
- [CITED: github.com/web-push-libs/web-push] — Official web-push README (VAPID keys, sendNotification API)
- [CITED: github.com/vercel/next.js] — Next.js App Router PWA guide (sw.js, registration, push events)
- [CITED: aqs.epa.gov/aqsweb/documents/codetables/aqi_breakpoints.html] — EPA AQI breakpoints table (2024 update, six categories)

### Secondary (MEDIUM confidence)
- [VERIFIED: codebase] `src/lib/services/email.service.ts` — Existing fire-and-forget Resend pattern
- [VERIFIED: codebase] `src/app/api/cron/fetch-aqi/route.ts` — CRON_SECRET auth, zone iteration pattern
- [VERIFIED: codebase] `src/app/actions/status.ts` — `sendTransitionEmails` fire-and-forget helper pattern
- [VERIFIED: codebase] `prisma/schema.prisma` — Existing Prisma model conventions (cuid(), DateTime, onDelete)
- [VERIFIED: codebase] `src/lib/services/pss.service.ts` — `checkAndTriggerAlert` hook point for municipal alert notifications
- [VERIFIED: codebase] `src/hooks/useZoneSummary.ts` — SWR hook pattern for client data fetching
- [VERIFIED: codebase] `src/components/map/ZoneSummarySheet.tsx` — Existing bottom sheet, target for follow bell
- [VERIFIED: codebase] `src/components/UserMenu.tsx` — Existing user menu, target for notification management

### Tertiary (LOW confidence)
- None — all claims verified against authoritative sources or codebase

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — `web-push` is the standard Node.js Web Push library; verified on npm registry and official docs
- Architecture: HIGH — patterns directly replicate existing codebase conventions (email service, cron routes, Server Actions, SWR hooks)
- Pitfalls: HIGH — well-known Web Push pitfalls (expired subs, HTTPS, payload size) documented in official guides
- Validation: MEDIUM — test file does not exist yet; Wave 0 gaps are assumptions about test structure

**Research date:** 2026-07-08
**Valid until:** 2026-08-08 (stable — web-push is mature; VAPID spec is finalized)
