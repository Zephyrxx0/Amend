# Phase 11: Municipal Operations Dashboard — Pattern Map

**Mapped:** 2026-07-07
**Files analyzed:** 23 (16 new, 3 modified, 4 implied/hooks)
**Analogs found:** 22 / 23

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/app/(main)/municipal/page.tsx` | page/controller | request-response + CRUD | `src/app/(main)/admin/page.tsx` | exact |
| `src/app/api/alerts/active/route.ts` | API route | CRUD (read) | `src/app/api/zones/[zoneId]/summary/route.ts` | role-match |
| `src/app/api/zones/[zoneId]/analytics/route.ts` | API route | CRUD (read) | `src/app/api/zones/[zoneId]/summary/route.ts` | exact |
| `src/app/api/deployments/route.ts` | API route | CRUD (read) | `src/app/api/issues/route.ts` | role-match |
| `src/app/actions/alerts.ts` | Server Action | CRUD (mutation) | `src/app/actions/status.ts` | role-match |
| `src/app/actions/deployments.ts` | Server Action | CRUD (mutation) | `src/app/actions/issues.ts` | role-match |
| `src/lib/services/alert.service.ts` | service | CRUD | `src/lib/services/pss.service.ts` | role-match |
| `src/lib/services/deployment.service.ts` | service | CRUD | `src/lib/services/zone.service.ts` | role-match |
| `src/lib/services/analytics.service.ts` | service | CRUD (aggregation) | `src/lib/services/dashboard.service.ts` | role-match |
| `src/hooks/useActiveAlerts.ts` | hook | CRUD (polling) | `src/hooks/useZoneSummary.ts` | exact |
| `src/hooks/useDeployments.ts` | hook | CRUD | `src/hooks/useIssues.ts` | role-match |
| `src/hooks/useAnalytics.ts` | hook | CRUD (conditional fetch) | `src/hooks/useZoneSummary.ts` | exact |
| `src/components/municipal/ExpandingAlertCard.tsx` | component | request-response | `src/components/map/ZoneSummarySheet.tsx` | partial (display pattern) |
| `src/components/municipal/AlertActionButtons.tsx` | component | event-driven | `src/components/map/InfoWindowActions.tsx` | partial |
| `src/components/municipal/AQITrendChart.tsx` | component | request-response | — (first Bklit chart in codebase) | no analog |
| `src/components/municipal/CitizenReportChart.tsx` | component | request-response | — (first Bklit chart in codebase) | no analog |
| `src/components/municipal/DeploymentForm.tsx` | component | CRUD | `src/components/report/ReportFlow` | partial (form pattern) |
| `src/components/municipal/DeploymentList.tsx` | component | CRUD | AdminStatsGrid pattern | partial |
| `prisma/schema.prisma` | model/migration | — | `MunicipalAlert` model in same file | exact (existing model) |
| `src/types/index.ts` | type def | — | `PssResult`, `PssBreakdown` types | exact (existing pattern) |
| `src/components/map/MapContainer.tsx` | component (modify) | event-driven | Self — add `onZoneClick` prop | exact |
| `vitest.config.ts` | config (modify) | — | Self — add test pattern include | exact |

## Pattern Assignments

---

### `src/app/(main)/municipal/page.tsx` (page/controller, request-response + CRUD)

**Analog:** `src/app/(main)/admin/page.tsx`

**Imports pattern** (lines 1-22):
```typescript
"use client";

import useSWR from "swr";
import { useAuth } from "@/lib/auth-context";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Bell, BarChart, Truck } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import { MapContainer } from "@/components/map/MapContainer";
import type { ActiveAlert } from "@/types";
```

**Auth guard pattern** (lines 19-53):
```typescript
export default function MunicipalPage() {
  const { user, loading } = useAuth();

  if (!loading && !user) {
    return (
      <div className="min-h-screen bg-stone-50 grid place-items-center">
        <div className="text-center max-w-md px-6">
          <p className="text-sm text-stone-700 mb-2">
            Sign in as an operator to access this page.
          </p>
          <a href="/" className="text-sm text-amber-600 underline underline-offset-2 hover:text-amber-700">
            Go to sign in
          </a>
        </div>
      </div>
    );
  }

  if (!loading && user && user.role !== "ADMIN" && user.role !== "REPAIRER") {
    return (
      <div className="min-h-screen bg-stone-50 grid place-items-center">
        <div className="text-center max-w-md px-6">
          <p className="text-sm text-stone-700 mb-2">
            Operator access required — your role: {user.role}
          </p>
          <a href="/" className="text-sm text-amber-600 underline underline-offset-2 hover:text-amber-700">
            Back to map
          </a>
        </div>
      </div>
    );
  }
```

**SWR fetcher + data pattern** (lines 16-17):
```typescript
const fetcher = (url: string): Promise<SomeType> =>
  fetch(url).then((r) => { if (!r.ok) throw new Error(r.statusText); return r.json(); });
```

**Layout pattern** (lines 57-89) — adapt to 60/40 CSS grid:
```typescript
return (
  <div className="min-h-screen bg-stone-50">
    <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] h-screen">
      {/* Left pane — Map 60% */}
      <div className="sticky top-0 h-screen">
        <MapContainer onZoneClick={handleZoneClick} />
      </div>

      {/* Right pane — Data panel 40% */}
      <div className="overflow-y-auto h-screen border-l border-stone-200">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="p-4">
          <TabsList variant="line" className="w-full justify-start">
            <TabsTrigger value="alerts"><Bell className="size-4" /> Alerts</TabsTrigger>
            <TabsTrigger value="analytics"><BarChart className="size-4" /> Analytics</TabsTrigger>
            <TabsTrigger value="deployments"><Truck className="size-4" /> Deployments</TabsTrigger>
          </TabsList>
          <TabsContent value="alerts">...</TabsContent>
          <TabsContent value="analytics">...</TabsContent>
          <TabsContent value="deployments">...</TabsContent>
        </Tabs>
      </div>
    </div>
  </div>
);
```

---

### `src/app/api/alerts/active/route.ts` (API route, CRUD read)

**Analog:** `src/app/api/zones/[zoneId]/summary/route.ts`

**Full API route pattern** (lines 1-33):
```typescript
import { NextResponse } from "next/server";
import { logError } from "@/lib/logger";
import { heatmapLimiter } from "@/lib/rate-limit";
import { getActiveAlerts } from "@/lib/services/alert.service";

export async function GET(request: Request) {
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = heatmapLimiter.check(`alerts:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get("zoneId");
    const alerts = await getActiveAlerts(zoneId);
    return NextResponse.json(alerts);
  } catch (error) {
    logError("[/api/alerts/active] Error:", error);
    return NextResponse.json({ error: "Failed to load alerts" }, { status: 500 });
  }
}
```

**Rate limiter pattern** (lines 10-12) — exact copy from analog:
```typescript
const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
const { allowed } = heatmapLimiter.check(`alerts:${ip}`);
if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
```

**Error handling pattern** (lines 14-32):
```typescript
try {
  // ... business logic
  return NextResponse.json(result);
} catch (error) {
  logError("[endpoint] Error:", error);
  return NextResponse.json({ error: "Failed message" }, { status: 500 });
}
```

---

### `src/app/api/zones/[zoneId]/analytics/route.ts` (API route, CRUD read)

**Analog:** `src/app/api/zones/[zoneId]/summary/route.ts` (exact match)

**Dynamic route param pattern** (lines 6-9):
```typescript
export async function GET(
  request: NextRequest,
  { params }: { params: { zoneId: string } }
) {
```

**Full handler pattern** (lines 10-33):
```typescript
  try {
    const zoneId = params.zoneId;
    if (!zoneId) {
      return NextResponse.json({ error: "zoneId is required" }, { status: 400 });
    }
    const data = await getZoneAnalytics(zoneId);
    return NextResponse.json(data);
  } catch (error) {
    logError("Failed to fetch analytics", error as Error);
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 });
  }
```

---

### `src/app/api/deployments/route.ts` (API route, CRUD read)

**Analog:** `src/app/api/issues/route.ts`

**Full pattern** (lines 1-25):
```typescript
import { logError } from "@/lib/logger";
import { issuesLimiter } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { getDeployments } from "@/lib/services/deployment.service";

export async function GET(request: Request) {
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = issuesLimiter.check(`deployments:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });

  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get("zoneId");
    const deployments = await getDeployments(zoneId);
    return NextResponse.json(deployments);
  } catch (error) {
    logError("[/api/deployments] Error:", error);
    return NextResponse.json({ error: "Failed to fetch deployments" }, { status: 500 });
  }
}
```

---

### `src/app/actions/alerts.ts` (Server Action, CRUD mutation)

**Analog:** `src/app/actions/status.ts` — multiple mutation actions with auth guard

**Server Action pattern** (from `status.ts` lines 62-70, 108-116):
```typescript
"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { updateAlertStatus } from "@/lib/services/alert.service";
import type { GuardError } from "@/types";

type ActionResult = { success: boolean; error?: GuardError };

export async function acknowledgeAlert(alertId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to acknowledge alerts." } };
  }

  const parsed = z.string().min(1).safeParse(alertId);
  if (!parsed.success) return { success: false, error: { code: "INVALID_INPUT", message: "Invalid alert ID" } };

  try {
    await updateAlertStatus(alertId, "ACKNOWLEDGED");
    revalidatePath("/municipal");
    return { success: true };
  } catch (err) {
    return { success: false, error: { code: "INTERNAL_ERROR", message: (err as Error).message } };
  }
}

export async function markDeploying(alertId: string): Promise<ActionResult> {
  // same pattern — status: "DEPLOYING"
}

export async function resolveAlert(alertId: string): Promise<ActionResult> {
  // same pattern — status: "RESOLVED"
}
```

**Analog from `actions/issues.ts`** (lines 9-35) — simpler return signature without GuardError:
```typescript
export async function createIssue(
  input: Omit<CreateIssueInput, "reporterId">
): Promise<{ success: boolean; issue?: IssueWithCategory; error?: string }> {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: "Sign in to report issues." };
  }
  // Zod validation
  const schema = z.object({ ... });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    const issue = await createIssueService({ ...input, reporterId: user.id });
    revalidatePath("/");
    return { success: true, issue };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
```

**Decision:** Use the string-return pattern from `issues.ts` (simpler) since alert actions don't need `GuardError` codes. One function per status action.

---

### `src/app/actions/deployments.ts` (Server Action, CRUD mutation)

**Analog:** `src/app/actions/issues.ts`

```typescript
"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { createDeployment } from "@/lib/services/deployment.service";

const createDeploymentSchema = z.object({
  alertId: z.string().min(1),
  resourceType: z.string().min(1).max(100),
  notes: z.string().max(1000).nullable(),
});

export async function createDeploymentAction(
  input: z.infer<typeof createDeploymentSchema>
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: "Not authenticated" };
  }

  const parsed = createDeploymentSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    await createDeployment(parsed.data);
    revalidatePath("/municipal");
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
```

---

### `src/lib/services/alert.service.ts` (service, CRUD)

**Analog:** `src/lib/services/pss.service.ts` — Prisma multi-table queries with zone context

**Service pattern** (from `pss.service.ts` lines 35-89):
```typescript
import { prisma } from '@/lib/db';
import type { AlertStatus } from '@prisma/client';

export interface ActiveAlertWithZone {
  id: string;
  zoneId: string;
  pssAtTrigger: number;
  status: AlertStatus;
  createdAt: Date;
  resolvedAt: Date | null;
  zone: { name: string };
}

export async function getActiveAlerts(zoneId?: string | null): Promise<ActiveAlertWithZone[]> {
  const where: any = { status: { not: "RESOLVED" } };
  if (zoneId) where.zoneId = zoneId;

  return prisma.municipalAlert.findMany({
    where,
    include: { zone: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateAlertStatus(alertId: string, status: AlertStatus): Promise<void> {
  const data: any = { status };
  if (status === "RESOLVED") data.resolvedAt = new Date();

  await prisma.municipalAlert.update({
    where: { id: alertId },
    data,
  });
}
```

**Import pattern** (from `pss.service.ts` line 1):
```typescript
import { prisma } from '@/lib/db';
```

---

### `src/lib/services/deployment.service.ts` (service, CRUD)

**Analog:** `src/lib/services/zone.service.ts` — Prisma read/write pattern

```typescript
import { prisma } from "@/lib/db";
import type { DeploymentStatus } from "@prisma/client";

export interface CreateDeploymentInput {
  alertId: string;
  resourceType: string;
  notes?: string | null;
}

export async function getDeployments(zoneId?: string | null) {
  const where: any = {};
  if (zoneId) {
    where.alert = { zoneId };
  }

  return prisma.resourceDeployment.findMany({
    where,
    include: {
      alert: {
        include: { zone: { select: { name: true } } },
      },
    },
    orderBy: { dispatchedAt: "desc" },
  });
}

export async function createDeployment(input: CreateDeploymentInput) {
  return prisma.resourceDeployment.create({
    data: {
      alertId: input.alertId,
      resourceType: input.resourceType,
      notes: input.notes ?? null,
    },
  });
}
```

---

### `src/lib/services/analytics.service.ts` (service, CRUD aggregation)

**Analog:** `src/lib/services/dashboard.service.ts` — multi-table aggregation with `Promise.all`

**Aggregation pattern** (from `dashboard.service.ts` lines 58-70):
```typescript
import { prisma } from "@/lib/db";

export interface AqiDataPoint {
  date: Date;
  value: number;
}

export interface ReportTimelinePoint {
  hour: string;
  count: number;
}

export interface ZoneAnalyticsResponse {
  aqiReadings: AqiDataPoint[];
  reportTimeline: ReportTimelinePoint[];
}

export async function getZoneAnalytics(zoneId: string): Promise<ZoneAnalyticsResponse> {
  const now = new Date();
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [aqiReadings, zone] = await Promise.all([
    prisma.airQualityReading.findMany({
      where: {
        zoneId,
        createdAt: { gte: twentyFourHoursAgo },
      },
      orderBy: { createdAt: "asc" },
      select: { aqi: true, createdAt: true },
    }),
    prisma.zone.findUnique({ where: { id: zoneId }, select: { name: true } }),
  ]);

  // Citizen reports from Issue model — grouped by hour
  const recentIssues = await prisma.issue.findMany({
    where: {
      zone: zone?.name,
      createdAt: { gte: twentyFourHoursAgo },
    },
    select: { createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  // Bucket issues by hour for timeline
  const hourlyBuckets: Record<string, number> = {};
  for (const issue of recentIssues) {
    const hourKey = issue.createdAt.toISOString().slice(0, 13); // "2026-07-07T10"
    hourlyBuckets[hourKey] = (hourlyBuckets[hourKey] ?? 0) + 1;
  }

  return {
    aqiReadings: aqiReadings.map((r) => ({ date: r.createdAt, value: r.aqi })),
    reportTimeline: Object.entries(hourlyBuckets).map(([hour, count]) => ({ hour, count })),
  };
}
```

---

### `src/hooks/useActiveAlerts.ts` (hook, CRUD with SWR polling)

**Analog:** `src/hooks/useZoneSummary.ts`

**Exact SWR polling pattern** (from `useZoneSummary.ts` lines 1-27):
```typescript
"use client";

import useSWR from "swr";
import type { ActiveAlert } from "@/types";

const fetcher = (url: string): Promise<ActiveAlert[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<ActiveAlert[]>;
  });

export function useActiveAlerts(selectedZoneId: string | null) {
  const key = selectedZoneId
    ? `/api/alerts/active?zoneId=${selectedZoneId}`
    : "/api/alerts/active";

  const { data, error, isLoading, mutate } = useSWR<ActiveAlert[]>(key, fetcher, {
    refreshInterval: 30_000, // D-09: poll every 30s for live alerts
    dedupingInterval: 5_000,
    keepPreviousData: true,
  });

  return { data: data ?? [], error, isLoading, mutate };
}
```

**Key differences from analog:** `refreshInterval: 30_000` (instead of 60_000 for zone summary), return `mutate` for post-action revalidation (analog doesn't return it — extra for alert actions to trigger immediate refresh).

---

### `src/hooks/useDeployments.ts` (hook, CRUD)

**Analog:** `src/hooks/useIssues.ts`

```typescript
"use client";

import useSWR from "swr";
import type { DeploymentWithAlert } from "@/types";

const fetcher = (url: string): Promise<DeploymentWithAlert[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<DeploymentWithAlert[]>;
  });

export function useDeployments(selectedZoneId: string | null) {
  const key = selectedZoneId
    ? `/api/deployments?zoneId=${selectedZoneId}`
    : "/api/deployments";

  const { data, error, isLoading, mutate } = useSWR<DeploymentWithAlert[]>(key, fetcher, {
    keepPreviousData: true,
  });

  return { data: data ?? [], error, isLoading, mutate };
}
```

**No `refreshInterval`** — deployments only change on user action (create), not via external updates.

---

### `src/hooks/useAnalytics.ts` (hook, CRUD with conditional key)

**Analog:** `src/hooks/useZoneSummary.ts` — conditional null key pattern

```typescript
"use client";

import useSWR from "swr";
import type { ZoneAnalyticsResponse } from "@/types";

const fetcher = (url: string): Promise<ZoneAnalyticsResponse> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<ZoneAnalyticsResponse>;
  });

export function useAnalytics(selectedZoneId: string | null) {
  // Null key if no zone selected — use aggregate "all zones" or target a specific zone
  const key = selectedZoneId
    ? `/api/zones/${selectedZoneId}/analytics`
    : "/api/zones/all/analytics";

  const { data, error, isLoading } = useSWR<ZoneAnalyticsResponse>(key, fetcher, {
    dedupingInterval: 5_000,
    keepPreviousData: true,
  });

  return { data, error, isLoading };
}
```

---

### `src/components/municipal/ExpandingAlertCard.tsx` (component, request-response)

**Analog:** `src/components/map/ZoneSummarySheet.tsx` — data display with loading/error/empty states

**Component pattern** (from `ZoneSummarySheet.tsx` lines 57-180):
```typescript
"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertActionButtons } from "./AlertActionButtons";
import { formatDistanceToNow } from "date-fns";
import type { ActiveAlert } from "@/types";

interface ExpandingAlertCardProps {
  alert: ActiveAlert;
  onStatusChange: () => void; // triggers SWR mutate
}

export function ExpandingAlertCard({ alert, onStatusChange }: ExpandingAlertCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className="border-stone-200 shadow-sm">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left p-4 flex items-center justify-between"
      >
        <div className="space-y-1">
          <p className="text-sm font-semibold text-stone-900">{alert.zone.name}</p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500">PSS: {alert.pssAtTrigger}</span>
            <span className="text-xs text-stone-400">·</span>
            <span className="text-xs text-stone-500">
              {formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}
            </span>
          </div>
        </div>
        <Badge
          variant="outline"
          className={
            alert.status === "TRIGGERED"
              ? "border-red-300 text-red-700"
              : alert.status === "ACKNOWLEDGED"
              ? "border-amber-300 text-amber-700"
              : alert.status === "DEPLOYING"
              ? "border-blue-300 text-blue-700"
              : "border-green-300 text-green-700"
          }
        >
          {alert.status}
        </Badge>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-stone-100 pt-3">
          {/* Signal breakdown */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <span className="text-stone-500">AQI</span>
              <p className="font-semibold">{alert.pssBreakdown?.aqi ?? "—"}</p>
            </div>
            <div>
              <span className="text-stone-500">FIRMS</span>
              <p className="font-semibold">{alert.pssBreakdown?.firms ?? "—"}</p>
            </div>
            <div>
              <span className="text-stone-500">Citizen</span>
              <p className="font-semibold">{alert.pssBreakdown?.citizen ?? "—"}</p>
            </div>
          </div>

          {/* Action buttons */}
          <AlertActionButtons alertId={alert.id} status={alert.status} onAction={onStatusChange} />
        </div>
      )}
    </Card>
  );
}
```

---

### `src/components/municipal/AlertActionButtons.tsx` (component, event-driven)

**Analog pattern derived from:** Server Action call pattern in `actions/status.ts`

```typescript
"use client";

import { Button } from "@/components/ui/button";
import { acknowledgeAlert, markDeploying, resolveAlert } from "@/app/actions/alerts";

interface AlertActionButtonsProps {
  alertId: string;
  status: string;
  onAction: () => void;
}

export function AlertActionButtons({ alertId, status, onAction }: AlertActionButtonsProps) {
  async function handleAcknowledge() {
    const result = await acknowledgeAlert(alertId);
    if (result.success) onAction();
  }

  if (status === "TRIGGERED") {
    return (
      <div className="flex gap-2">
        <Button size="sm" onClick={handleAcknowledge}>
          Acknowledge
        </Button>
      </div>
    );
  }

  if (status === "ACKNOWLEDGED") {
    return (
      <div className="flex gap-2">
        <Button size="sm" onClick={async () => { await markDeploying(alertId); onAction(); }}>
          Mark Deploying
        </Button>
      </div>
    );
  }

  if (status === "DEPLOYING") {
    return (
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={async () => { await resolveAlert(alertId); onAction(); }}>
          Resolve
        </Button>
      </div>
    );
  }

  return null;
}
```

---

### `src/components/municipal/AQITrendChart.tsx` (chart component) — NO EXISTING ANALOG

This is the first Bklit chart in the codebase. Use pattern from RESEARCH.md §Code Examples:

```typescript
"use client";
import { AreaChart, Area, Grid, XAxis, ChartTooltip } from "@bklitui/ui/charts";
import type { AqiDataPoint } from "@/types";

interface Props {
  data: AqiDataPoint[];
  isLoading: boolean;
}

export function AQITrendChart({ data, isLoading }: Props) {
  return (
    <div className="w-full">
      <h3 className="text-sm font-semibold text-stone-700 mb-2">24h AQI Trend</h3>
      <AreaChart
        data={data}
        status={isLoading ? "loading" : "ready"}
        loadingLabel="Loading AQI data…"
        yDomainTween
      >
        <Grid horizontal />
        <Area
          dataKey="value"
          fill="#F59E0B"
          fillOpacity={0.35}
          stroke="#F59E0B"
          strokeWidth={2}
          showMarkers={false}
        />
        <XAxis numTicks={6} />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}
```

---

### `src/components/municipal/CitizenReportChart.tsx` (chart component) — NO EXISTING ANALOG

Same Bklit pattern, different data:

```typescript
"use client";
import { AreaChart, Area, Grid, XAxis, ChartTooltip } from "@bklitui/ui/charts";
import type { ReportTimelinePoint } from "@/types";

interface Props {
  data: ReportTimelinePoint[];
  isLoading: boolean;
}

export function CitizenReportChart({ data, isLoading }: Props) {
  return (
    <div className="w-full">
      <h3 className="text-sm font-semibold text-stone-700 mb-2">Citizen Reports (24h)</h3>
      <AreaChart
        data={data}
        status={isLoading ? "loading" : "ready"}
        loadingLabel="Loading report data…"
        yDomainTween
      >
        <Grid horizontal />
        <Area
          dataKey="count"
          fill="#D97706"        // amber-600
          fillOpacity={0.25}
          stroke="#D97706"
          strokeWidth={2}
          showMarkers={false}
        />
        <XAxis numTicks={6} />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}
```

---

### `src/components/municipal/DeploymentForm.tsx` (form component, CRUD)

**Analog pattern from:** `src/components/report/ReportFlow.tsx` — Server Action form with alert selector:

```typescript
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createDeploymentAction } from "@/app/actions/deployments";

interface DeploymentFormProps {
  alertId?: string; // pre-selected from linked alert context
  onCreated: () => void;
}

export function DeploymentForm({ alertId, onCreated }: DeploymentFormProps) {
  const [resourceType, setResourceType] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const result = await createDeploymentAction({
      alertId: alertId ?? "",
      resourceType,
      notes: notes || null,
    });

    setPending(false);
    if (result.success) {
      setResourceType("");
      setNotes("");
      onCreated();
    } else {
      setError(result.error ?? "Failed to create deployment");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <Label>Resource Type</Label>
        <Input value={resourceType} onChange={(e) => setResourceType(e.target.value)} placeholder="e.g., Fire truck, Ambulance" required />
      </div>
      <div>
        <Label>Notes</Label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes…" />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <Button type="submit" disabled={pending} size="sm">
        {pending ? "Deploying…" : "Deploy Resource"}
      </Button>
    </form>
  );
}
```

---

### `src/components/municipal/DeploymentList.tsx` (list component, CRUD)

**Pattern from:** SWR data + list rendering (inspired by `IssuePins`/`AdminStatsGrid` patterns)

```typescript
"use client";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import type { DeploymentWithAlert } from "@/types";

interface DeploymentListProps {
  deployments: DeploymentWithAlert[];
  isLoading: boolean;
}

export function DeploymentList({ deployments, isLoading }: DeploymentListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="border rounded-lg p-3 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (deployments.length === 0) {
    return (
      <p className="text-sm text-stone-500 text-center py-8">
        No deployments yet. Dispatch resources from an active alert.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {deployments.map((d) => (
        <div key={d.id} className="border border-stone-200 rounded-lg p-3">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-semibold text-stone-900">{d.resourceType}</p>
            <Badge
              variant="outline"
              className={
                d.status === "DISPATCHED"
                  ? "border-blue-300 text-blue-700"
                  : d.status === "ON_SITE"
                  ? "border-amber-300 text-amber-700"
                  : "border-green-300 text-green-700"
              }
            >
              {d.status}
            </Badge>
          </div>
          <p className="text-xs text-stone-500">
            {d.alert.zone.name} · {formatDistanceToNow(new Date(d.dispatchedAt), { addSuffix: true })}
          </p>
          {d.notes && <p className="text-xs text-stone-600 mt-1">{d.notes}</p>}
        </div>
      ))}
    </div>
  );
}
```

---

### `prisma/schema.prisma` (model — modify existing file)

**New model pattern** — follows existing `MunicipalAlert` model pattern (lines 240-251):

```prisma
enum DeploymentStatus {
  DISPATCHED
  ON_SITE
  COMPLETED
}

model ResourceDeployment {
  id           String           @id @default(cuid())
  alertId      String
  resourceType String
  status       DeploymentStatus @default(DISPATCHED)
  notes        String?          @db.Text
  dispatchedAt DateTime         @default(now())
  completedAt  DateTime?

  alert MunicipalAlert @relation(fields: [alertId], references: [id], onDelete: Cascade)

  @@index([alertId])
  @@index([status])
}
```

---

### `src/types/index.ts` (type defs — modify existing file)

**New type pattern** — follows Phase 10 PSS types pattern (lines 244-265):

```typescript
// ─── Phase 11: Municipal Dashboard types ────────────────────

import type { AlertStatus, DeploymentStatus } from '@prisma/client';

export interface ActiveAlert {
  id: string;
  zoneId: string;
  pssAtTrigger: number;
  status: AlertStatus;
  createdAt: Date;
  resolvedAt: Date | null;
  zone: { name: string };
  pssBreakdown?: PssBreakdown;
}

export interface DeploymentWithAlert {
  id: string;
  alertId: string;
  resourceType: string;
  status: DeploymentStatus;
  notes: string | null;
  dispatchedAt: Date;
  completedAt: Date | null;
  alert: {
    zone: { name: string };
  };
}

export interface AqiDataPoint {
  date: Date;
  value: number;
}

export interface ReportTimelinePoint {
  hour: string;
  count: number;
}

export interface ZoneAnalyticsResponse {
  aqiReadings: AqiDataPoint[];
  reportTimeline: ReportTimelinePoint[];
}
```

---

### `src/components/map/MapContainer.tsx` (component — modify)

**Add `onZoneClick` prop pattern** — extend existing `MapContainer` (lines 189-197) and modify `MapInner` (lines 78-87):

```typescript
// Change MapContainer signature to accept optional prop:
interface MapContainerProps {
  onZoneClick?: (zoneId: string) => void;
  selectedZoneId?: string | null;
}

export function MapContainer({ onZoneClick, selectedZoneId }: MapContainerProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;
  return (
    <APIProvider apiKey={apiKey}>
      <MapInner onZoneClick={onZoneClick} selectedZoneId={selectedZoneId} />
    </APIProvider>
  );
}
```

**Modify `MapInner`** to accept and call `onZoneClick`:
```typescript
// Add prop to MapInner
function MapInner({ onZoneClick, selectedZoneId: externalZoneId }: MapContainerProps) {
  // Modify handleZoneClick (line 78):
  function handleZoneClick(info: { object: ZoneAqiReading }) {
    const zone = info.object;
    if (!zone) return;
    map?.panTo({ lat: zone.lat, lng: zone.lng });
    setSelectedZoneId(zone.zoneId);
    // Call external callback if provided
    onZoneClick?.(zone.zoneId);
  }
}
```

---

### `vitest.config.ts` (config — modify)

**Add Phase 11 test inclusion** (line 10):
```typescript
include: ["tests/phase-02/...", "tests/phase-11/**/*.test.{ts,tsx}", ...rest],
```

---

## Shared Patterns

### Authentication & Authorization
**Source:** `src/app/(main)/admin/page.tsx` (lines 20-53) + `src/lib/services/auth.service.ts`

**Apply to:** `municipal/page.tsx`, all API routes, all Server Actions

**Page-level guard pattern:**
```typescript
const { user, loading } = useAuth();
if (!loading && !user) { /* redirect to sign-in */ }
if (!loading && user && user.role !== "ADMIN" && user.role !== "REPAIRER") { /* role access denied */ }
```

**Server Action guard pattern:**
```typescript
const user = await getCurrentUser();
if (!user?.id) return { success: false, error: "Not authenticated" };
```

**API route auth pattern** (from `dashboard/admin/route.ts`):
```typescript
const user = await getCurrentUser();
if (!user?.id) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
```

### SWR Data Fetching with Polling
**Source:** `src/hooks/useZoneSummary.ts` + `src/hooks/useIssues.ts`

**Apply to:** All 3 new hooks

**Pattern:**
```typescript
"use client";
import useSWR from "swr";

const fetcher = (url: string): Promise<DataType> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<DataType>;
  });

export function useSomeData(param: string | null) {
  const key = param ? `/api/endpoint?param=${param}` : "/api/endpoint";
  const { data, error, isLoading, mutate } = useSWR<DataType>(key, fetcher, {
    refreshInterval: 30_000, // optional polling
    dedupingInterval: 5_000,
    keepPreviousData: true,
  });
  return { data: data ?? [], error, isLoading, mutate };
}
```

### Server Action Pattern
**Source:** `src/app/actions/issues.ts` (lines 1-35)

**Apply to:** `actions/alerts.ts`, `actions/deployments.ts`

**Pattern:**
```typescript
"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";

export async function actionName(input: string): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user?.id) return { success: false, error: "Not authenticated" };

  const parsed = z.string().min(1).safeParse(input);
  if (!parsed.success) return { success: false, error: "Invalid input" };

  try {
    await serviceMethod(parsed.data);
    revalidatePath("/municipal");
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
```

### Rate Limiting Pattern
**Source:** `src/app/api/issues/route.ts` (lines 7-9) + `src/lib/rate-limit.ts`

**Apply to:** All 3 new API routes

```typescript
const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
const { allowed } = issuesLimiter.check(`namespace:${ip}`);
if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });
```

### Error Handling Pattern
**Source:** All API routes + ZoneSummarySheet

**Apply to:** Services, API routes, hooks, components

**Service error handling:**
```typescript
try {
  // Prisma operations
} catch (err) {
  logError("[context] Error:", err);
  throw new Error("User-friendly message");
}
```

**Component error handling** (from `ZoneSummarySheet.tsx` lines 84-93):
```typescript
{error && !isLoading && (
  <div className="px-4 text-center py-8">
    <p className="text-sm font-semibold text-stone-700">Could not load data</p>
    <p className="text-xs text-stone-500 mt-1">There was a problem fetching data.</p>
  </div>
)}
```

### Loading State Pattern
**Source:** `ZoneSummarySheet.tsx` lines 74-82

```typescript
{isLoading && (
  <div className="space-y-3">
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-4 w-1/2" />
    <Skeleton className="h-20 w-full rounded-lg" />
  </div>
)}
```

### SWR Mutate After Server Action
**Source:** `MapContainer.tsx` `handleIssueSubmitted` (lines 89-93) + `useSWRConfig` pattern

**Apply to:** Alert action buttons and deployment form — after calling Server Action, call `mutate()` on matching SWR keys:

```typescript
import { useSWRConfig } from "swr";

const { mutate } = useSWRConfig();

// After server action succeeds:
mutate((key: unknown) => typeof key === "string" && key.startsWith("/api/alerts"));
```

## No Analog Found

Files with no close match in the codebase (planner should use RESEARCH.md patterns instead):

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/components/municipal/AQITrendChart.tsx` | component | request-response | First Bklit chart in codebase. Use RESEARCH.md §Code Examples Bklit AreaChart pattern. |
| `src/components/municipal/CitizenReportChart.tsx` | component | request-response | Same — first Bklit chart. Use same pattern with different data shape. |

## Metadata

**Analog search scope:** `src/app/(main)/`, `src/app/api/`, `src/app/actions/`, `src/lib/services/`, `src/hooks/`, `src/components/map/`, `src/components/dashboard/`, `prisma/schema.prisma`, `src/types/index.ts`
**Files scanned:** 30+
**Pattern extraction date:** 2026-07-07
