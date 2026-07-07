# Phase 13: Advanced Notifications & Push — Pattern Map

**Mapped:** 2026-07-08
**Files analyzed:** 20 (10 create, 9 modify, 1 seed)
**Analogs found:** 18 / 20 (2 new patterns from research — no-code analogs)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `prisma/schema.prisma` | model | CRUD | `prisma/schema.prisma` (MunicipalAlert + Zone) | exact (same file) |
| `src/lib/services/notification.service.ts` | service | event-driven | `src/lib/services/email.service.ts` | role-match |
| `src/lib/services/email.service.ts` | service | request-response | itself (`sendStatusChangeEmail` pattern) | exact (same file) |
| `src/lib/services/pss.service.ts` | service | CRUD | itself (`checkAndTriggerAlert`) | exact (same file) |
| `src/app/api/cron/check-sla/route.ts` | route (cron) | CRUD | `src/app/api/cron/fetch-aqi/route.ts` | exact |
| `src/app/api/cron/fetch-aqi/route.ts` | route (cron) | CRUD | itself (add inline spike detection) | exact (same file) |
| `src/app/api/notifications/route.ts` | route (API) | request-response | `src/app/api/cron/fetch-aqi/route.ts` (auth+cron pattern) | partial-match |
| `src/app/actions/notifications.ts` | action | request-response | `src/app/actions/status.ts` | exact |
| `public/sw.js` | service-worker | event-driven | RESEARCH.md Pattern 2 (no codebase analog) | no-analog |
| `src/components/map/ZoneSummarySheet.tsx` | component | request-response | itself (extend with follow button) | exact (same file) |
| `src/components/notifications/PushManager.tsx` | component | event-driven | `src/hooks/useZoneSummary.ts` (SWR pattern) | partial-match |
| `src/components/notifications/FollowZoneButton.tsx` | component | request-response | `src/components/RoleChip.tsx` or similar small client component | partial-match |
| `src/components/UserMenu.tsx` | component | request-response | itself (extend with notif management) | exact (same file) |
| `src/types/index.ts` | utility | — | itself (add PushSubscription, FollowedZone types) | exact (same file) |
| `src/lib/constants.ts` | config | — | itself (extend with AQI thresholds) | exact (same file) |
| `src/emails/AQISpikeEmail.tsx` | email-template | — | `src/emails/StatusChangeEmail.tsx` | exact |
| `src/hooks/useFollowedZones.ts` | hook | request-response | `src/hooks/useZoneSummary.ts` | exact |
| `.env.example` | config | — | itself (extend with VAPID keys) | exact (same file) |
| `tests/notifications.test.ts` | test | — | `tests/phase-05/email.service.test.ts` | partial-match |

## Pattern Assignments

---

### `prisma/schema.prisma` (model, CRUD — MODIFY)

**Analog:** Self — existing Prisma schema patterns at lines 205-255

**Model naming convention** (lines 78-96 — User model pattern):
```prisma
model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  ...
  createdAt     DateTime  @default(now())

  accounts      Account[]
  sessions      Session[]
  issues        Issue[]         @relation("ReportedBy")
  ...
}
```

**Composite unique constraint pattern** (lines 138-151 — Upvote model):
```prisma
model Upvote {
  id        String   @id @default(cuid())
  userId    String
  issueId   String
  lat       Float
  lng       Float
  createdAt DateTime @default(now())

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  issue Issue @relation(fields: [issueId], references: [id], onDelete: Cascade)

  @@unique([userId, issueId])
  @@index([issueId])
}
```

**Timestamp index pattern** (lines 240-255 — MunicipalAlert):
```prisma
model MunicipalAlert {
  id           String      @id @default(cuid())
  zoneId       String
  ...
  createdAt                 DateTime    @default(now())
  
  zone                      Zone        @relation(fields: [zoneId], references: [id], onDelete: Cascade)
  @@index([zoneId, createdAt])
  @@index([status])
}
```

**New models to add: PushSubscription + FollowedZone.**
- PushSubscription: id, userId (FK→User), endpoint, p256dh, auth, userAgent?, createdAt
- FollowedZone: userId (FK→User), zoneId (FK→Zone), createdAt; @@unique([userId, zoneId])
- Issue model: add nullable `slaNotifiedAt DateTime?` field (after `slaDeadline` at line 120)

---

### `src/lib/services/notification.service.ts` (service, event-driven — CREATE)

**Analog:** `src/lib/services/email.service.ts` (lines 1-72) — fire-and-forget service pattern

**Imports pattern** (lines 1-8 of email.service.ts):
```typescript
import { logError } from "@/lib/logger";
import { prisma } from "@/lib/db";
```

**Fire-and-forget error handling pattern** (lines 22-43 of email.service.ts):
```typescript
export async function sendStatusChangeEmail(params: StatusChangeParams): Promise<void> {
  try {
    // ... delivery logic ...
  } catch (error) {
    logError("[email.service] sendStatusChangeEmail failed:", error);
  }
}
```

**Core delivery pattern — sendPushToUser** (analog: sendStatusChangeEmail, lines 22-43):
Use `web-push` library. Initialize VAPID once at module level (`webpush.setVapidDetails`).
`sendToSubscription` cleans up expired subs on 410/404.
`sendPushToUser` queries all subscriptions for a userId and sends via `Promise.allSettled`.
`sendPushToZoneFollowers` queries FollowedZone → followers → sendPushToUser per follower.

---

### `src/lib/services/email.service.ts` (service, request-response — EXTEND)

**Analog:** Self — `sendStatusChangeEmail` at lines 22-43

**New function pattern to add** — `sendAQISpikeEmail()`:
```typescript
// Follows exact same pattern as sendStatusChangeEmail (lines 22-43)
export async function sendAQISpikeEmail(params: AQISpikeParams): Promise<void> {
  try {
    const html = await render(
      AQISpikeEmail({ userName, zoneName, aqi, category, mapUrl })
    );
    await resend.emails.send({
      from: FROM,
      to: params.toEmail,
      subject: `AQI Alert: ${params.zoneName} — ${params.aqi} ${params.category}`,
      html,
    });
  } catch (error) {
    logError("[email.service] sendAQISpikeEmail failed:", error);
  }
}
```

**Params interface pattern** (lines 12-19):
```typescript
interface AQISpikeParams {
  toEmail: string;
  userName: string;
  zoneName: string;
  aqi: number;
  category: string;
  mapUrl: string;
}
```

---

### `src/lib/services/pss.service.ts` (service, CRUD — EXTEND)

**Analog:** Self — `checkAndTriggerAlert` at lines 91-119

**Existing notification hook point** (lines 110-118 — after alert creation):
```typescript
await prisma.municipalAlert.create({
  data: {
    zoneId,
    pssAtTrigger: result.pss,
    status: 'TRIGGERED'
  }
});

console.log(`[PSS] Alert created for zone ${zoneId}: PSS=${result.pss}`);
```

**Extension pattern:** After line 117 (`console.log(...)`), add fire-and-forget push notification dispatch:
```typescript
// D-10: Notify users following this zone about the new alert
import { sendPushToZoneFollowers } from './notification.service';

// After console.log line:
void sendPushToZoneFollowers(zoneId, {
  title: `Alert: ${zoneName}`,
  body: `PSS ${result.pss} — Municipal alert triggered for this zone.`,
  icon: "/icon.png",
  badge: "/badge.png",
  data: { url: `/admin?tab=alerts` },
});
```

---

### `src/app/api/cron/check-sla/route.ts` (route/cron, CRUD — CREATE)

**Analog:** `src/app/api/cron/fetch-aqi/route.ts` (lines 1-33)

**CRON_SECRET auth pattern** (lines 6-9 of fetch-aqi):
```typescript
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const authHeader = request.headers.get('Authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
```

**Zone iteration + response pattern** (lines 12-33 of fetch-aqi):
```typescript
  try {
    const zones = await prisma.zone.findMany();
    let count = 0;
    
    for (const zone of zones) {
      // ... operation per zone ...
    }

    return NextResponse.json({
      success: true,
      processed: zones.length,
      count
    });
  } catch (error) {
    console.error('Error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
```

**Dedup pattern (slaNotifiedAt):** Query issues where `slaDeadline < now && status != RESOLVED && slaNotifiedAt == null`. Set `slaNotifiedAt: new Date()` after firing notification.

---

### `src/app/api/cron/fetch-aqi/route.ts` (route/cron, CRUD — EXTEND)

**Analog:** Self — add spike detection after line 20 (`await checkAndTriggerAlert(zone.id)`)

**Spike detection insertion point** (after line 20 in existing route):
```typescript
await checkAndTriggerAlert(zone.id);
// --- ADD SPIKE DETECTION HERE ---
```

**Extension imports to add at top** (lines 1-3):
```typescript
import { sendPushToZoneFollowers } from '@/lib/services/notification.service';
import { sendAQISpikeEmail } from '@/lib/services/email.service';
```

---

### `src/app/api/notifications/route.ts` (route/API, request-response — CREATE)

**Analog:** POST route pattern — closest match is cron routes with auth + JSON response

**Auth pattern** (analog from `src/app/api/cron/fetch-aqi/route.ts` lines 6-9):
Use `getCurrentUser()` from auth.service for session-based auth (not bearer token).

**Request parsing + Zod validation pattern**:
```typescript
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/services/auth.service';
import { prisma } from '@/lib/db';
import { logError } from '@/lib/logger';

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { endpoint, keys } = body; // PushSubscriptionJSON shape
    // Validate + store
    return NextResponse.json({ success: true });
  } catch (error) {
    logError('[notifications/route] POST failed:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
```

**DELETE endpoint** — same auth, lookup subscription by endpoint + userId, delete if owned by user.

---

### `src/app/actions/notifications.ts` (action, request-response — CREATE)

**Analog:** `src/app/actions/status.ts` (lines 1-116) — Server Action pattern

**Imports + "use server" pattern** (lines 1-14 of status.ts):
```typescript
"use server";
import { logError } from "@/lib/logger";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { prisma } from "@/lib/db";
import type { GuardError } from "@/types";

type ActionResult = { success: boolean; error?: GuardError };
```

**Authenticated action pattern** (lines 62-70 of status.ts — claimAction):
```typescript
export async function followZone(zoneId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to follow zones." } };
  }

  try {
    await prisma.followedZone.upsert({
      where: { userId_zoneId: { userId: user.id, zoneId } },
      create: { userId: user.id, zoneId },
      update: {},
    });
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    logError("[notifications] followZone failed:", err);
    return { success: false };
  }
}
```

**unfollowZone pattern** — same, uses `deleteMany` instead of upsert:
```typescript
export async function unfollowZone(zoneId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user?.id) return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in." } };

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

**subscribePush / unsubscribePush** — same pattern, creates/deletes PushSubscription records. `subscribePush` receives `{ endpoint, keys: { p256dh, auth }, userAgent }`, creates record. `unsubscribePush` receives `endpoint` string, deletes record where userId + endpoint match.

---

### `public/sw.js` (service-worker, event-driven — CREATE)

**No codebase analog.** Use RESEARCH.md Pattern 2 (lines 321-353).

**Full service worker pattern:**
```javascript
// public/sw.js — Push event + notification click handler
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

---

### `src/components/map/ZoneSummarySheet.tsx` (component, request-response — EXTEND)

**Analog:** Self — existing component at lines 57-179

**Insertion point for follow button** — after the CHS section (after line 174 `</div>`) and before closing `</div>` at line 175:
```tsx
{/* Follow zone section — add after line 174 */}
<div className="border-t border-stone-200" />
<div className="space-y-1">
  <p className="text-xs text-stone-500 uppercase tracking-wide">Notifications</p>
  <FollowZoneButton zoneId={zoneId} zoneName={data.name} />
</div>
```

**Use existing component patterns:**
- Import `FollowZoneButton` from `@/components/notifications/FollowZoneButton`
- Uses `"use client"` already at line 1 — no change needed
- Layout pattern: `space-y-1` for label, sizing matches existing AQI/Hotspot sections (lines 113-131)

---

### `src/components/notifications/PushManager.tsx` (component, event-driven — CREATE)

**Analog (partial):** `src/hooks/useZoneSummary.ts` (lines 1-27) for SWR pattern

**SWR pattern** (lines 3-10 of useZoneSummary.ts):
```typescript
"use client";
import useSWR from "swr";
import type { PushSubscriptionStatus } from "@/types";

const fetcher = (url: string) => fetch(url).then((r) => {
  if (!r.ok) throw new Error(r.statusText);
  return r.json();
});
```

**Push subscription lifecycle hook** — Use RESEARCH.md Pattern 3 (lines 375-419) which provides:
- `usePushSubscription()` hook returning `{ isSupported, isSubscribed, subscribe, unsubscribe }`
- `urlBase64ToUint8Array()` helper for VAPID key conversion
- Service worker registration via `navigator.serviceWorker.register("/sw.js")`
- Subscribe via `reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })`
- POST subscription to `/api/notifications` endpoint

---

### `src/components/notifications/FollowZoneButton.tsx` (component, request-response — CREATE)

**Analog (partial):** Server Action call pattern from `src/app/actions/verify.ts` (lines 1-29) + existing client components

**Optimistic update pattern** — call server action, handle result, show toast:
```tsx
"use client";

import { useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { followZone, unfollowZone } from "@/app/actions/notifications";
import { toast } from "sonner";

interface FollowZoneButtonProps {
  zoneId: string;
  zoneName: string;
  initiallyFollowing?: boolean;
}

export function FollowZoneButton({ zoneId, zoneName, initiallyFollowing = false }: FollowZoneButtonProps) {
  const [following, setFollowing] = useState(initiallyFollowing);
  const [pending, setPending] = useState(false);

  async function handleToggle() {
    setPending(true);
    // Optimistic toggle
    setFollowing(!following);
    const result = following
      ? await unfollowZone(zoneId)
      : await followZone(zoneId);

    if (!result.success) {
      setFollowing(following); // revert on failure
      toast.error(result.error?.message ?? "Failed to update");
    } else {
      toast.success(following ? `Unfollowed ${zoneName}` : `Following ${zoneName}`);
    }
    setPending(false);
  }

  return (
    <Button
      variant={following ? "default" : "outline"}
      size="sm"
      onClick={handleToggle}
      disabled={pending}
    >
      {following ? <BellOff className="h-4 w-4 mr-1" /> : <Bell className="h-4 w-4 mr-1" />}
      {following ? "Following" : "Follow"}
    </Button>
  );
}
```

---

### `src/components/UserMenu.tsx` (component, request-response — EXTEND)

**Analog:** Self — existing DropdownMenu item pattern at lines 191-206

**DropdownMenu items pattern** (lines 191-206):
```tsx
<DropdownMenuItem onClick={() => window.location.href = "/leaderboard"}>
  <Trophy size={16} className="mr-2" />
  View Leaderboard
</DropdownMenuItem>
```

**Extension point** — add notification management item after line 206 (after Admin Dashboard):
```tsx
<DropdownMenuSeparator />
<DropdownMenuItem onClick={() => setNotifDialogOpen(true)}>
  <Bell size={16} className="mr-2" />
  Notifications
</DropdownMenuItem>
```

**Notification dialog** — shows followed zones + push subscription status:
- Follows dialog pattern from lines 215-238 (signOutDialog)
- Shows list of followed zones with unfollow buttons
- Shows push subscription status with enable/disable button
- Uses `usePushSubscription()` hook + `useFollowedZones()` hook

---

### `src/types/index.ts` (utility — EXTEND)

**Analog:** Self — existing types at lines 1-333

**New types to add — PushSubscription** (after line 271 or in a `// ─── Phase 13: Notifications types` section):
```typescript
// ─── Phase 13: Notifications types ──────────────────────

export interface PushSubscriptionData {
  id: string;
  userId: string;
  endpoint: string;
  userAgent: string | null;
  createdAt: Date;
}

export interface FollowedZoneData {
  userId: string;
  zoneId: string;
  createdAt: Date;
  zone?: { id: string; name: string; lat: number; lng: number };
}
```

**Issue type extension** — add `slaNotifiedAt` to the Issue interface (line 24 area):
```typescript
export interface Issue {
  // ... existing fields ...
  slaDeadline?: Date | null;
  slaNotifiedAt?: Date | null;  // Phase 13: SLA breach notification dedup
  // ... rest ...
}
```

---

### `src/lib/constants.ts` (config — EXTEND)

**Analog:** Self — existing constants at lines 1-60

**New constants to add** (after line 48, before MUMBAI_ZONES):
```typescript
// ─── Phase 13: AQI Spike Detection ────────────────────────────

/** EPA AQI threshold: spike fires when AQI crosses this value */
export const AQI_SPIKE_THRESHOLD = 100;

/** AQI spike cooldown in hours — prevents oscillation spam */
export const AQI_SPIKE_COOLDOWN_HOURS = 6;

/** EPA AQI category labels for notification body */
export function aqiCategory(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

// VAPID config for web-push (values from env vars)
export const VAPID_SUBJECT = "mailto:admin@amend.app";
```

---

### `src/emails/AQISpikeEmail.tsx` (email-template — CREATE)

**Analog:** `src/emails/StatusChangeEmail.tsx` (lines 1-59)

**Full template pattern** (follow lines 1-59 of StatusChangeEmail.tsx):
```typescript
import { Html, Body, Container, Heading, Text, Link } from "react-email";

interface AQISpikeEmailProps {
  userName: string;
  zoneName: string;
  aqi: number;
  category: string;
  mapUrl: string;
}

export function AQISpikeEmail({
  userName, zoneName, aqi, category, mapUrl,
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

---

### `src/hooks/useFollowedZones.ts` (hook, request-response — CREATE)

**Analog:** `src/hooks/useZoneSummary.ts` (lines 1-27)

**Full SWR hook pattern:**
```typescript
"use client";

import useSWR from "swr";
import type { FollowedZoneData } from "@/types";

const fetcher = (url: string): Promise<FollowedZoneData[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<FollowedZoneData[]>;
  });

export function useFollowedZones() {
  const { data, error, isLoading, mutate } = useSWR<FollowedZoneData[]>(
    "/api/user/followed-zones",
    fetcher,
    {
      refreshInterval: 60_000,
      dedupingInterval: 5_000,
      keepPreviousData: true,
    },
  );

  return { data: data ?? [], error, isLoading, mutate };
}
```

---

### `.env.example` (config — EXTEND)

**Analog:** Self — insert after line 28 (Resend section):
```env
# Web Push (VAPID keys — generated via webpush.generateVAPIDKeys())
# Generate: npx web-push generate-vapid-keys
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-vapid-public-key
VAPID_PRIVATE_KEY=your-vapid-private-key
# Cron auth for notification endpoints
CRON_SECRET=your-cron-secret
```

---

## Shared Patterns

### Authentication (Server Actions)
**Source:** `src/app/actions/status.ts` lines 62-70
**Apply to:** `src/app/actions/notifications.ts` (all 4 actions), `/api/notifications/route.ts`
```typescript
const user = await getCurrentUser();
if (!user?.id) {
  return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to ..." } };
}
```

### CRON_SECRET Bearer Auth
**Source:** `src/app/api/cron/fetch-aqi/route.ts` lines 6-9
**Apply to:** `src/app/api/cron/check-sla/route.ts` (new), `src/app/api/cron/fetch-aqi/route.ts` (existing)
```typescript
const authHeader = request.headers.get('Authorization');
if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
  return new NextResponse('Unauthorized', { status: 401 });
}
```

### Fire-and-Forget Notification Pattern
**Source:** `src/lib/services/email.service.ts` lines 22-43 + `src/app/actions/status.ts` line 68
**Apply to:** `src/lib/services/notification.service.ts` (sendPush), email extension, PSS extension, AQI cron extension
```typescript
// Caller uses `void` to fire-and-forget:
void sendPushToZoneFollowers(zoneId, payload);
void sendAQISpikeEmail(...);

// Callee wraps in try/catch with logError:
try {
  // delivery logic
} catch (error) {
  logError("[service] operation failed:", error);
}
```

### Error Logging Pattern
**Source:** `src/lib/logger.ts` lines 1-9
**Apply to:** All new/modified files
```typescript
import { logError } from "@/lib/logger";
logError("[notif.service] sendToSubscription failed:", error);
```

### Prisma Client Singleton
**Source:** `src/lib/db.ts` lines 1-13
**Apply to:** All services + actions + cron routes
```typescript
import { prisma } from "@/lib/db";
```

### SWR Client Data Fetching
**Source:** `src/hooks/useZoneSummary.ts` lines 1-27
**Apply to:** `src/hooks/useFollowedZones.ts` (new), `PushManager.tsx` (new)
```typescript
import useSWR from "swr";
const fetcher = (url: string): Promise<DataType> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<DataType>;
  });
// With refreshInterval, dedupingInterval, keepPreviousData
```

### Prisma Composite Unique Constraint
**Source:** `prisma/schema.prisma` lines 149, 202
**Apply to:** New `FollowedZone` model
```prisma
@@unique([userId, zoneId])
```

### react-email Template Pattern
**Source:** `src/emails/StatusChangeEmail.tsx` lines 1-59
**Apply to:** `src/emails/AQISpikeEmail.tsx` (new)
```typescript
import { Html, Body, Container, Heading, Text, Link } from "react-email";
// inline styles, amber (#F59E0B) accent color
// View on Amend Map link
// Thank you for helping keep Mumbai better. — The Amend Team
```

## No Analog Found

Files with no close match in the codebase (planner should use RESEARCH.md patterns instead):

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `public/sw.js` | service-worker | event-driven | No existing service worker pattern in codebase. Use RESEARCH.md Pattern 2 (lines 321-353) |
| `src/app/api/notifications/route.ts` | route (API) | request-response | No POST API route with JSON body + session auth exists. Closest is cron routes with Bearer auth. Use `getCurrentUser()` + Zod validation pattern |

## Metadata

**Analog search scope:** `prisma/`, `src/lib/services/`, `src/app/api/cron/`, `src/app/actions/`, `src/components/`, `src/emails/`, `src/types/`, `src/lib/`, `src/hooks/`, `tests/`, `.env.example`
**Files scanned:** ~40 source files
**Pattern extraction date:** 2026-07-08
