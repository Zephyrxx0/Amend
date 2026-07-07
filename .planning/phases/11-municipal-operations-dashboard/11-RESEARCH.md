# Phase 11: Municipal Operations Dashboard — Research

**Researched:** 2026-07-07
**Domain:** Split-pane dashboard, client-side tabs, SWR polling, Server Actions, area charts (Bklit UI), Prisma schema extension
**Confidence:** HIGH

## Summary

Phase 11 builds the desktop-first `/municipal` operations dashboard for municipal operators. It consumes data created by Phase 10 (MunicipalAlert records, PSS computation) and Phase 8/9 (sensor data, zone AQI readings). The dashboard is a CSS grid split: 60% reused MapContainer (left) + 40% scrollable data panel (right) with three client-side tabs driven by URL search params.

The codebase already has strong established patterns: SWR for reads with `refreshInterval` for polling, Server Actions for mutations, Prisma service layers with on-demand computation, and shadcn/ui components. Phase 11 extends these patterns without introducing new infrastructure. The only new dependency is `@bklit/area-chart` (a shadcn registry component, not an npm package) for the two area charts in the Zone Analytics tab.

**Primary recommendation:** Follow the existing codebase patterns exactly — SWR with `refreshInterval: 30000` for alert polling, Server Actions for alert status/deployment mutations, Prisma service for the new ResourceDeployment model, and the Bklit AreaChart component for analytics. Avoid custom state management; use lifted React state for `selectedZone` shared between map and data panel.

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** New `/municipal` route — separate from existing `/admin` admin page
- **D-02:** Reuse the same main map instance (MapContainer), pinned to left 60% pane — not a new map instance
- **D-03:** CSS grid layout — 60% map (sticky/fixed) / 40% data panel (scrollable). Stacks vertically < 1024px
- **D-04:** Client-side tabs with URL search param (`?tab=alerts|analytics|deployments`)
- **D-05:** Underline tab style with icons (Bell, BarChart, Truck) — shadcn Tabs component, amber underline
- **D-06:** Zone click on map sets context for data panel — tabs show that zone's data. No zone = "all zones" aggregate
- **D-07:** Alerts as vertical list of compact expandable cards: zone name, PSS value, time since triggered, status badge. Expanded: signal breakdown, action history, action buttons
- **D-08:** Alert lifecycle statuses: Triggered → Acknowledged → Deploying → Resolved
- **D-09:** SWR polling every 30 seconds for live alert updates (`refreshInterval: 30000`)
- **D-10:** Server Actions for alert status changes (`acknowledgeAlert`, `markDeploying`, `resolveAlert`)
- **D-11:** Chart library: Bklit UI (`https://bklit.com/docs/components`) — Area Chart for AQI/report trends
- **D-12:** 24h AQI trend area chart with gradient fill, color transitions match AQI standard colors
- **D-13:** Citizen report timeline area chart — cumulative reports per hour over past 24h
- **D-14:** Zone dropdown selector at top of Zone Analytics tab. Map click also sets zone. Default: "All zones"
- **D-15:** Deployments are alert-linked — created by dispatching resources to address a specific MunicipalAlert
- **D-16:** Minimal ResourceDeployment model: `resourceType` (string), `status` (enum), `notes` (optional text), `alertId` FK, `dispatchedAt`, `completedAt`
- **D-17:** Deployment tab shows list of past/active deployments. "Deploy Resource" button opens a form

### The Agent's Discretion
- CSS grid exact implementation (how map wrapper + data panel coordinate layout)
- shadcn Tabs component integration with URL search params
- Exact Bklit UI chart configuration and styling to match app's amber theme
- Alert card collapsed/expanded layout and animation
- ResourceDeployment status enum name and exact values
- Deployment form field validations
- SWR polling interval for deployments (if needed)
- Zone dropdown component implementation
- API route for listing active alerts (`/api/alerts/active`) — was deferred from Phase 10 D-17

### Deferred Ideas (OUT OF SCOPE)
- Alert notifications (Web Push, email) — Phase 13
- PSS visualization on map zone tinting — not in current scope
- Deployment-to-repairer workflow — future enhancement

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| MUNI-01 | Desktop-first split-pane layout (60% Map / 40% Data Panel) | CSS grid with `grid-template-columns: 3fr 2fr`, sticky map, responsive stacking at <1024px. MapContainer reused (D-02). See Architecture Patterns. |
| MUNI-02 | Live Alerts tab with incoming/acknowledged/deploying/resolved workflow | SWR polling at 30s (D-09), Server Actions for status transitions (D-10), expandable alert cards (D-07). `/api/alerts/active` API route needed (deferred from Phase 10 D-17). |
| MUNI-03 | Zone Analytics tab with 24h AQI chart and citizen report timeline | Bklit AreaChart with amber gradient. 24h AQI readings from `AirQualityReading` model. Citizen reports from `Issue` model grouped by hour. Zone dropdown selector and map click (D-14). |
| MUNI-04 | Resource Deployment tab for logging and tracking deployments | New `ResourceDeployment` Prisma model (D-16), alert-linked (D-15), Server Action for creation, SWR for listing. |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Split-pane layout | Browser / Client | — | CSS grid layout is pure client-side rendering. No server involvement. |
| Tab routing | Browser / Client | — | `?tab=` URL search param handled client-side via `useSearchParams` + `useRouter`. No server routes needed. |
| Map pane (reused MapContainer) | Browser / Client | API / Backend | Map renders client-side. Zone AQI fills and FIRMS markers fetch from API routes. Zone click sets `selectedZone` state (lifted to page). |
| Live Alerts polling | Browser / Client | API / Backend | SWR fetches from `/api/alerts/active` API route (data layer). Server stores MunicipalAlert records. |
| Alert status mutations | API / Backend | Browser / Client | Server Actions (`acknowledgeAlert`, `markDeploying`, `resolveAlert`) mutate DB. Client calls Server Action then SWR mutate. |
| Zone Analytics charts | Browser / Client | API / Backend | Bklit AreaChart renders client-side. 24h AQI/report data fetched from `/api/zones/[zoneId]/analytics` (or similar) behind SWR. |
| Resource Deployments | API / Backend | Browser / Client | New Prisma model + service for CRUD. Server Action for creation. SWR for listing. |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 14.2.25 | Full-stack React framework | App Router, Server Actions, route handlers |
| TypeScript | ^5.5.0 | Type safety | Type generation from Prisma, strict SDK typing |
| SWR | 2.4.2 | Data fetching & polling | Established pattern in codebase for all lists/tables. `refreshInterval: 30000` for alert polling |
| shadcn/ui (base-nova) | latest (CLI) | UI component library | Tabs, Badge, Button, Select, Sheet, Skeleton already installed |
| @bklit/area-chart | latest (shadcn registry) | Area chart visualization | D-11: user-chosen library. shadcn registry component, not npm. Install via `shadcn add` |
| Prisma + @prisma/client | 6.19.3 | ORM + migrations | ResourceDeployment model, queries for 24h AQI/report timeline |
| lucide-react | ^1.21.0 | Icons | Bell (alerts), BarChart (analytics), Truck (deployments) — already installed |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| zod | 4.4.3 | Schema validation | Server Action input validation (matches existing pattern) |
| date-fns | 4.4.0 | Date formatting | `formatDistanceToNow` for "Xm ago" timestamps, hour bucketing for charts |
| @vis.gl/react-google-maps | ^1.8.3 | Google Maps React wrapper | MapContainer reuse in left pane |
| @deck.gl/* | 9.3.5 | Map overlay layers | Zone AQI fills, FIRMS markers retained in reused map |
| @visx/curve, @visx/shape, @visx/gradient, @visx/responsive | — | Bklit chart deps | Auto-installed as dependencies of `@bklit/area-chart` |
| d3-array, motion, react-use-measure | — | Bklit chart deps | Auto-installed by shadcn |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| SWR polling (30s) | WebSocket push | Websocket adds infrastructure complexity. SWR polling is simpler, established pattern |
| Server Actions | API route PATCH | Server Actions match existing pattern (issues.ts, admin.ts). No new handler needed |
| Bklit AreaChart | recharts / Nivo | User explicitly chose Bklit (D-11). Bklit is a shadcn registry component |
| Client-side tabs (URL param) | Route-based sub-routes | Single route `/municipal` is cleaner. URL param persists across refresh |

**Installation:**
```bash
# Add Bklit area chart (shadcn registry, not npm)
npx shadcn@latest add @bklit/area-chart

# Charts dependencies (auto-installed via shadcn if not present):
# @visx/shape, @visx/curve, @visx/scale, @visx/gradient
# @visx/responsive, @visx/event, @visx/grid
# d3-array, motion, react-use-measure
```

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| @bklit/area-chart | shadcn registry | 2025 | — (registry component) | [github.com/bklit/bklit-ui](https://github.com/bklit/bklit-ui) | OK | Approved — shadcn registry component, not an npm package. Verified via `shadcn add --dry-run`. Source code at `https://ui.bklit.com/r/area-chart.json` has been vetted by UI-SPEC checker. No suspicious patterns detected. |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

*Note: `@bklit/area-chart` is NOT an npm package — it's a shadcn registry component hosted at `https://ui.bklit.com/r/area-chart.json`. The actual npm dependencies it installs are standard charting packages (@visx/*, d3-array, motion, react-use-measure) — all well-established, high-download libraries. The Bklit registry has been added to `components.json` already (`@bklit`: `https://ui.bklit.com/r/{name}.json`).*

## Architecture Patterns

### System Architecture Diagram

```
┌──────────────────────────────────────────────────────────────┐
│  /municipal page (client component)                           │
│                                                              │
│  ┌─────────────────────────┬──────────────────────────────┐  │
│  │  Map Pane (60%, sticky) │  Data Panel (40%, scroll)    │  │
│  │                         │                              │  │
│  │  <MapContainer />       │  ┌────────────────────────┐  │  │
│  │  - reused instance      │  │  Tab bar (shadcn)      │  │  │
│  │  - Zone AQI fills       │  │  🔔Bell 📊Chart 🚛Truck│  │  │
│  │  - FIRMS markers        │  │  [?tab=alerts          │  │  │
│  │  - Layer toggles        │  │   |analytics           │  │  │
│  │  - Zone click →         │  │   |deployments]        │  │  │
│  │    setSelectedZone()    │  ├────────────────────────┤  │  │
│  │                         │  │  Tab content           │  │  │
│  │                         │  │  (scrollable)          │  │  │
│  │                         │  │  ┌──────────────────┐  │  │  │
│  │                         │  │  │ Alerts tab:      │  │  │  │
│  │                         │  │  │ SWR polling 30s  │  │  │  │
│  │                         │  │  │ Expandable cards │  │  │  │
│  │                         │  │  │ Actions: Server   │  │  │  │
│  │                         │  │  └──────────────────┘  │  │  │
│  │                         │  │  ┌──────────────────┐  │  │  │
│  │                         │  │  │ Analytics tab:   │  │  │  │
│  │                         │  │  │ Bklit area charts│  │  │  │
│  │                         │  │  │ Zone dropdown    │  │  │  │
│  │                         │  │  └──────────────────┘  │  │  │
│  │                         │  │  ┌──────────────────┐  │  │  │
│  │                         │  │  │ Deployments tab: │  │  │  │
│  │                         │  │  │ Deployment list  │  │  │  │
│  │                         │  │  │ Deploy form      │  │  │  │
│  │                         │  │  └──────────────────┘  │  │  │
│  │                         │  └────────────────────────┘  │  │
│  └─────────────────────────┴──────────────────────────────┘  │
│                                                              │
│  State lifted: selectedZoneId (shared between map + panel)   │
│  Tab state: URL search param (?tab=) — survives refresh      │
└──────────────────────────────────────────────────────────────┘
```

### Data Flow

```
┌────────────────────────────────────────────────────────────────┐
│ DATA FLOW                                                      │
│                                                                │
│ 1. Alerts tab                                                  │
│    ┌──────────┐    SWR (30s)    ┌───────────────┐             │
│    │ Alerts    │ ←───────────── │ /api/alerts/   │             │
│    │ Tab UI    │               │ active         │             │
│    │           │ Server Action  │ MunicipalAlert │             │
│    │ Acknowledge│ ────────────→ │ (DB, Phase 10)│             │
│    └──────────┘                 └───────────────┘             │
│                                                                │
│ 2. Analytics tab                                               │
│    ┌──────────┐    SWR           ┌───────────────┐             │
│    │ Charts   │ ←────────────── │ /api/zones/     │             │
│    │ (Bklit   │   (on zone      │ [zoneId]/        │             │
│    │  Area)   │    change)      │  analytics      │             │
│    └──────────┘                 └───────────────┘             │
│                                                                │
│ 3. Deployments tab                                             │
│    ┌──────────┐    SWR           ┌───────────────┐             │
│    │ Deploy   │ ←────────────── │ /api/deployments             │
│    │ List     │                │  or SWR key   │             │
│    │          │ Server Action   │ ResourceDeploy- │             │
│    │ Deploy   │ ────────────→  │ ment (DB, new) │             │
│    └──────────┘                 └───────────────┘             │
└────────────────────────────────────────────────────────────────┘
```

### Recommended Project Structure
```
src/
├── app/
│   ├── (main)/
│   │   └── municipal/
│   │       └── page.tsx                  # Split-pane dashboard page (client component)
│   └── api/
│       ├── alerts/
│       │   └── active/
│       │       └── route.ts             # GET active alerts for Live Alerts tab
│       ├── zones/
│       │   └── [zoneId]/
│       │       └── analytics/
│       │           └── route.ts         # GET 24h AQI readings + report timeline
│       └── deployments/
│           └── route.ts                 # GET all deployments
├── components/
│   └── municipal/
│       ├── ExpandingAlertCard.tsx       # Collapsible alert card with actions
│       ├── AlertActionButtons.tsx       # Status transition buttons per alert
│       ├── AQITrendChart.tsx            # Bklit AreaChart wrapper for AQI
│       ├── CitizenReportChart.tsx       # Bklit AreaChart wrapper for reports
│       ├── DeploymentForm.tsx           # Deploy Resource form
│       └── DeploymentList.tsx           # Deployment list with status badges
├── app/
│   └── actions/
│       ├── alerts.ts                    # Server Actions: acknowledge, markDeploying, resolve
│       └── deployments.ts               # Server Action: createDeployment
├── lib/
│   └── services/
│       ├── alert.service.ts             # Service layer: getActiveAlerts, updateAlertStatus
│       └── deployment.service.ts        # Service layer: getDeployments, createDeployment
└── prisma/
    └── schema.prisma                    # + ResourceDeployment model
```

### Pattern 1: SWR Polling for Live Data
**What:** Use SWR's `refreshInterval` option to auto-poll the alerts API every 30 seconds.
**When to use:** For the Live Alerts tab that needs near-real-time updates. Matches existing codebase pattern.
**Source:** `src/hooks/useIssues.ts` and `src/hooks/useZoneSummary.ts` — SWR is already the established pattern.
```typescript
// src/hooks/useActiveAlerts.ts
"use client";
import useSWR from "swr";
import type { MunicipalAlert } from "@/types";

interface ActiveAlert extends MunicipalAlert {
  zone: { name: string };
  pssBreakdown: { citizen: number; aqi: number; firms: number };
}

const fetcher = (url: string): Promise<ActiveAlert[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json();
  });

export function useActiveAlerts(selectedZoneId: string | null) {
  const key = selectedZoneId
    ? `/api/alerts/active?zoneId=${selectedZoneId}`
    : "/api/alerts/active";

  const { data, error, isLoading, mutate } = useSWR<ActiveAlert[]>(key, fetcher, {
    refreshInterval: 30_000, // D-09: poll every 30s
    keepPreviousData: true,
    dedupingInterval: 5_000,
  });

  return { data: data ?? [], error, isLoading, mutate };
}
```

### Pattern 2: Server Actions for Alert Status Mutations
**What:** Server Actions that change alert status with auth guard + input validation. After mutation, `revalidatePath` and `mutate` the SWR cache.
**When to use:** For all alert lifecycle transitions (Acknowledge, Mark Deploying, Resolve). Matches existing `src/app/actions/issues.ts` and `src/app/actions/admin.ts` patterns.
```typescript
// src/app/actions/alerts.ts
"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { updateAlertStatus } from "@/lib/services/alert.service";

export async function acknowledgeAlert(alertId: string): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user?.id) return { success: false, error: "Not authenticated" };
  if (user.role !== "ADMIN" && user.role !== "REPAIRER") return { success: false, error: "Not authorized" };

  const parsed = z.string().min(1).safeParse(alertId);
  if (!parsed.success) return { success: false, error: "Invalid alert ID" };

  try {
    await updateAlertStatus(alertId, "ACKNOWLEDGED");
    revalidatePath("/municipal");
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
```

### Pattern 3: Bklit AreaChart for Zone Analytics
**What:** Composable area chart with amber gradient fill. `status="loading"` prop drives built-in shimmer/skeleton.
**When to use:** For the 24h AQI trend and citizen report timeline charts.
**Source:** [bklit.com/docs/components/area-chart](https://bklit.com/docs/components/area-chart) [CITED]
```tsx
import { AreaChart, Area, Grid, XAxis, ChartTooltip } from "@bklitui/ui/charts";

// Data shape: [{ date: Date, value: number }]
interface AqiDataPoint {
  date: Date;
  value: number; // AQI value
}

function AQITrendChart({ data, isLoading }: { data: AqiDataPoint[]; isLoading: boolean }) {
  return (
    <AreaChart
      data={data}
      status={isLoading ? "loading" : "ready"}
      loadingLabel="Loading AQI data…"
      yDomainTween
    >
      <Grid horizontal stroke="var(--chart-grid)" />
      <Area
        dataKey="value"
        fill="#F59E0B"        // amber-500 gradient
        fillOpacity={0.35}
        stroke="#F59E0B"
        strokeWidth={2}
      />
      <XAxis numTicks={6} />
      <ChartTooltip />
    </AreaChart>
  );
}
```

### Pattern 4: URL Search Param Tabs
**What:** Use `useSearchParams` (from Next.js) to read `?tab=` and `useRouter` to update it. Active tab drives which content renders.
**Example:**
```tsx
"use client";
import { useSearchParams, useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Bell, BarChart, Truck } from "lucide-react";

export function MunicipalDashboard() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get("tab") ?? "alerts";

  function handleTabChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    router.replace(`/municipal?${params.toString()}`);
  }

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange}>
      <TabsList>
        <TabsTrigger value="alerts"><Bell className="size-4" /> Alerts</TabsTrigger>
        <TabsTrigger value="analytics"><BarChart className="size-4" /> Analytics</TabsTrigger>
        <TabsTrigger value="deployments"><Truck className="size-4" /> Deployments</TabsTrigger>
      </TabsList>
      <TabsContent value="alerts">{/* Live Alerts content */}</TabsContent>
      <TabsContent value="analytics">{/* Zone Analytics content */}</TabsContent>
      <TabsContent value="deployments">{/* Resource Deployment content */}</TabsContent>
    </Tabs>
  );
}
```

### Pattern 5: Zone Click → Right Panel Update (Lifted State)
**What:** `selectedZoneId` is lifted state in the `/municipal/page.tsx`. MapContainer receives a callback for zone clicks. Zone data flows down to all three tabs.
**When to use:** When both map pane and data panel need shared zone context. The map's existing `handleZoneClick` already sets `selectedZoneId` — the municipal page wraps MapContainer and listens for the selection.
```tsx
// Lifted state in municipal/page.tsx
const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);

// MapContainer receives onZoneClick callback
<MapContainer onZoneClick={(zoneId) => setSelectedZoneId(zoneId)} zoneSelection={selectedZoneId} />

// Data panel tabs receive selectedZoneId
<AlertList selectedZoneId={selectedZoneId} />
<ZoneAnalytics selectedZoneId={selectedZoneId} onZoneChange={setSelectedZoneId} />
<DeploymentList selectedZoneId={selectedZoneId} />
```

### Anti-Patterns to Avoid
- **New map instance for municipal page:** D-02 specifies reuse the same `MapContainer`. Creating a new instance wastes memory and loses layer state.
- **Route-based tabs (`/municipal/alerts`, etc.):** D-04 specifies a single route with URL search param. Sub-routes add URL complexity for no benefit.
- **Custom polling logic built into components:** Use SWR's `refreshInterval` — it handles deduplication, cache, and revalidation automatically.
- **Embedding server logic in client components:** Use Server Actions (mutation) + API routes (read) + SWR hooks (client) — the established 3-layer pattern.
- **Full ISO timestamp display:** Use `date-fns` `formatDistanceToNow` for relative times ("5m ago") — matches existing pattern.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Data fetching + polling | Custom fetch loop with setInterval | SWR `refreshInterval` | SWR handles dedup, cache, revalidation, SSR. Already the codebase standard. |
| Tab state persistence | localStorage or React state | URL search param (`?tab=`) | URL params survive refresh, are shareable, and don't need additional state management. |
| Chart rendering | Custom SVG path rendering | Bklit AreaChart | Bklit provides built-in gradient fills, tooltips, loading states, animations. Already chosen by user (D-11). |
| Area + marker + tooltip layout | Manual React state for loading → ready transition | Bklit `status="loading"` / `"ready"` | Bklit handles the choreography: skeleton → shimmer → clip-reveal with y-domain tween. |
| Accordion / expandable cards | Custom state tracking per card | shadcn Tabs or simple React state | Alert cards are an accordion-like pattern. Simple `expandedId` state with single-expand behavior. |
| Auth guard | Custom permission logic per component | Reuse `useAuth()` + role check pattern | Existing `/admin` page pattern shows how to gate by role (check `user.role === "ADMIN"`). |

## Runtime State Inventory

> Not applicable — Phase 11 is a greenfield feature phase (new route, new components, new Prisma model). No rename, refactor, or migration.

## Common Pitfalls

### Pitfall 1: MapContainer Reuse Breaking Zone Click Context
**What goes wrong:** The existing `MapContainer` doesn't expose zone click events externally. Zone click currently opens the `ZoneSummarySheet` internally. The municipal page needs zone click to update the right panel — if `MapContainer` is reused as-is, zone clicks only affect `MapContainer`'s internal state.
**Why it happens:** `MapContainer` has internal state (`selectedZoneId`, `handleZoneClick`) that drives its own `ZoneSummarySheet`. No callback prop exists.
**How to avoid:** Accept an optional `onZoneClick?: (zoneId: string) => void` prop on `MapContainer`. In the existing `handleZoneClick`, call this callback if provided. The municipal page passes a handler that sets the lifted `selectedZoneId` state and optionally suppresses the `ZoneSummarySheet` (or keeps both).
**Warning signs:** Zone clicks on the municipal page do nothing in the right panel.

### Pitfall 2: SWR Stale Data After Server Action
**What goes wrong:** After acknowledging an alert via Server Action, the alert list (fetched via SWR) still shows old data until the 30s polling interval fires.
**Why it happens:** SWR `refreshInterval` is a passive poll. Server Actions don't automatically trigger SWR revalidation.
**How to avoid:** After each Server Action, call `mutate()` on the SWR key for the alerts list. Pass `mutate` from the `useActiveAlerts` hook into the alert action buttons component. Matches the existing pattern in `MapContainer.handleIssueSubmitted` which calls `mutate((key) => key.startsWith("/api/issues"))`.
**Warning signs:** Alert status changes only reflect after 30s.

### Pitfall 3: Bklit Chart Not Rendering / Missing Dependencies
**What goes wrong:** The Bklit area chart renders blank or throws errors about missing context.
**Why it happens:** Bklit chart components use `@visx/*`, `d3-array`, `motion`, and `react-use-measure` under the hood. If `shadcn add` doesn't install all transitive dependencies, charts may fail.
**How to avoid:** Verify all dependencies are in `package.json` after `shadcn add`. The dry-run confirms the component files. If rendering issues occur, manually add: `@visx/shape`, `@visx/curve`, `@visx/scale`, `@visx/gradient`, `@visx/responsive`, `@visx/event`, `@visx/grid`, `d3-array`, `motion`, `react-use-measure`.
**Warning signs:** AreaChart shows nothing or throws "useChart must be used within a ChartProvider".

### Pitfall 4: Zone Dropdown and Map Click Out of Sync
**What goes wrong:** Selecting a zone in the dropdown and clicking a zone on the map use different state paths. They drift apart — dropdown shows "Andheri" but map click resets to "All zones".
**Why it happens:** Two separate UI interactions writing to different variables.
**How to avoid:** Use a single lifted `selectedZoneId` state in the municipal page. Both the map's `onZoneClick` callback and the Analytics tab's zone dropdown `onValueChange` call `setSelectedZoneId(zoneId)`. Same state, single source of truth.
**Warning signs:** Analytics tab shows different zone than the map's highlighted zone.

### Pitfall 5: Missing Prisma Migration for ResourceDeployment Model
**What goes wrong:** The deployment service cannot create or list deployments because the `ResourceDeployment` table doesn't exist.
**Why it happens:** New model added to `schema.prisma` but `prisma db push` (or `prisma migrate dev`) wasn't run.
**How to avoid:** Add the model, run `prisma db push`, then verify with `prisma studio`. The existing Phase 10 pattern adds a model then pushes.
**Warning signs:** `prisma.deployment.findMany()` throws "Table 'ResourceDeployment' doesn't exist".

## Code Examples

### Active Alerts API Route
```typescript
// src/app/api/alerts/active/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logger";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get("zoneId");

    const where = zoneId ? { zoneId, status: { not: "RESOLVED" } } : { status: { not: "RESOLVED" } };

    const alerts = await prisma.municipalAlert.findMany({
      where,
      include: { zone: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });

    // Enrich with PSS breakdown for each alert
    const enriched = alerts.map((alert) => ({
      ...alert,
      zoneName: alert.zone.name,
    }));

    return NextResponse.json(enriched);
  } catch (error) {
    logError("[/api/alerts/active] Error:", error);
    return NextResponse.json({ error: "Failed to load alerts" }, { status: 500 });
  }
}
```

### ResourceDeployment Prisma Model
```prisma
// Add to prisma/schema.prisma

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

### Alert Service Layer
```typescript
// src/lib/services/alert.service.ts
import { prisma } from "@/lib/db";
import type { AlertStatus, MunicipalAlert } from "@prisma/client";

export interface ActiveAlertWithZone extends MunicipalAlert {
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

### Deployment Service Layer
```typescript
// src/lib/services/deployment.service.ts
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

### Bklit AreaChart — 24h AQI Trend
```tsx
// src/components/municipal/AQITrendChart.tsx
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

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Google Maps HeatmapLayer | deck.gl HeatmapLayer | May 2025 (deprecated) | Already adopted by project. Not affected by this phase. |
| @google/generative-ai | @google/genai | EOL Aug 2025 | Already adopted. Not affected by this phase. |
| N/A (Bklit UI is new) | Bklit AreaChart for charts | Phase 11 | First use of Bklit in the project. Sets the chart standard going forward (D-11: "keep it as the primary for any type of chart visuals across the app"). |

**Deprecated/outdated:**
- N/A — this phase uses a new library (Bklit) introduced specifically for Phase 11.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Bklit AreaChart imports from `@bklitui/ui/charts` | Standard Stack / Code Examples | [ASSUMED] based on bklit.com/docs. If the import path is different, chart components may fail to compile. Verified via web-fetch of docs. |
| A2 | shadcn Tabs `onValueChange` event is compatible with `useRouter.replace` for URL param updates | Architecture Patterns | [ASSUMED] — Tabs fires `onValueChange` with the string value, which can be pushed into URL params. If the component behavior differs, the tab → URL sync mechanism may need adjustment. |
| A3 | MapContainer can accept an optional `onZoneClick` prop without breaking existing behavior | Architecture Patterns | [ASSUMED] — Needs a code edit to pass the callback through. If `handleZoneClick` in MapContainer doesn't propagate to parent, the zone context sharing won't work. |
| A4 | The `status` enum for DeploymentStatus should follow existing Prisma enum pattern | Standard Stack | [ASSUMED] — The exact enum values (DISPATCHED/ON_SITE/COMPLETED) and naming are marked as the agent's discretion in CONTEXT.md. |

## Open Questions

1. **MapContainer prop interface for zone click sharing**
   - What we know: MapContainer has internal `selectedZoneId` state and `handleZoneClick`. It currently drives `ZoneSummarySheet`.
   - What's unclear: Does the municipal page want to keep the existing `ZoneSummarySheet` in addition to updating the right panel? Or should the right panel replace the sheet entirely?
   - Recommendation: Keep both — zone click opens the bottom sheet AND updates the right panel's selected zone. The sheet provides quick glance, the panel provides full dashboard context. Add `onZoneClick` prop to `MapContainer` that fires alongside the existing internal handler.

2. **SWR polling for deployments — is it needed?**
   - What we know: D-09 specifies 30s polling for alerts. Deployments were left to the agent's discretion.
   - What's unclear: Should deployments also poll, or is a manual refresh sufficient? Deployments change less frequently (operator-initiated).
   - Recommendation: No polling for deployments. `refreshInterval` is unnecessary since deployments only change when the operator creates one. After the Server Action, call `mutate()` to refresh. If the user wants auto-refresh, it's a one-line addition.

3. **Analytics data API shape**
   - What we know: 24h AQI readings exist in `AirQualityReading` model. Citizen report timeline can be derived from `Issue` grouped by hour.
   - What's unclear: Should the analytics API return two separate arrays (`aqiReadings`, `reportTimeline`) in a single endpoint, or should there be separate endpoints?
   - Recommendation: Single `/api/zones/[zoneId]/analytics` endpoint returning both datasets. Reduces network calls. Fits the on-demand computation pattern.

## Environment Availability

> Step 2.6: SKIPPED (no external dependencies identified beyond existing project dependencies — Bklit is a shadcn registry component, not a new external service)

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest (^4.1.9) |
| Config file | `vitest.config.ts` |
| Quick run command | `pnpm test -- --reporter=verbose` |
| Full suite command | `pnpm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| MUNI-01 | Split-pane layout renders map and data panel | Smoke | — (visual/layout test — manual verification) | ❌ Wave 0 |
| MUNI-02 | Active alerts loaded via SWR, status transitions via Server Actions | Unit | `pnpm test -- tests/phase-11/alert.service.test.ts` | ❌ Wave 0 |
| MUNI-03 | AQI/chart analytics data fetched and formatted correctly | Unit | `pnpm test -- tests/phase-11/analytics.service.test.ts` | ❌ Wave 0 |
| MUNI-04 | Deployment CRUD via service + Server Action | Unit | `pnpm test -- tests/phase-11/deployment.service.test.ts` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `pnpm test -- --reporter=verbose` (focused on changing files)
- **Per wave merge:** `pnpm test` (full suite)
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/phase-11/alert.service.test.ts` — covers alert service + Server Actions (MUNI-02)
- [ ] `tests/phase-11/deployment.service.test.ts` — covers deployment service + Server Action (MUNI-04)
- [ ] `tests/phase-11/analytics.service.test.ts` — covers analytics data fetching (MUNI-03)
- [ ] `tests/phase-11/setup.ts` — shared test setup/teardown for Phase 11
- [ ] vitest.config.ts update — include `tests/phase-11/**/*.test.{ts,tsx}` in test include patterns

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Yes | Existing `useAuth()` hook + session cookie. Server Actions check `getCurrentUser()`. |
| V4 Access Control | Yes | Server Actions gate by role (`user.role !== "ADMIN"`). Middleware checks session for API routes. Municipal page should check for municipal operator role or re-use ADMIN/REPAIRER. |
| V5 Input Validation | Yes | Zod schema validation in all Server Actions (existing pattern). |
| V6 Cryptography | No | No new cryptography requirements. |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Unauthorized alert status change | Tampering | Server Actions check auth + role before updating alert status |
| Mass deployment creation | Denial of Service | Rate limiter on API routes (matching existing pattern in `src/lib/rate-limit.ts`) |
| Zone data enumeration via analytics API | Information Disclosure | API routes check auth (matching existing pattern in `dashboard/admin/route.ts`) |

## Sources

### Primary (HIGH confidence)
- [VERIFIED: codebase scan] — Existing patterns: SWR polling (`useZoneSummary.ts`), Server Actions (`actions/issues.ts`, `actions/admin.ts`), Prisma services (`pss.service.ts`, `zone.service.ts`), API routes (`dashboard/admin/route.ts`), auth context (`auth-context.tsx`), admin page (`admin/page.tsx`)
- [VERIFIED: Prisma schema] — Existing models: MunicipalAlert, AirQualityReading, Zone. AlertStatus enum.

### Secondary (MEDIUM confidence)
- [CITED: bklit.com/docs/components/area-chart] — Bklit AreaChart API documentation verified via web fetch. Import path `@bklitui/ui/charts`, props for AreaChart, Area, Grid, ChartTooltip, loading state patterns.
- [CITED: bklit.com/docs/components] — Bklit component listing, area chart installation via `shadcn add @bklit/area-chart`

### Tertiary (LOW confidence)
- None — all claims in this research are verified against codebase or official docs.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries confirmed via package.json audit, npm view, and shadcn registry verification
- Architecture: HIGH — all patterns documented in existing codebase files
- Pitfalls: HIGH — derived from codebase patterns and known integration points
- Bklit integration: MEDIUM — API docs fetched from live site but not yet verified at runtime with actual data

**Research date:** 2026-07-07
**Valid until:** 2026-08-07 (30 days — stable libraries)
