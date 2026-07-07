# Phase 11: Municipal Operations Dashboard - Context

**Gathered:** 2026-07-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the desktop-first split-pane dashboard for municipal operators on a new `/municipal` route. The dashboard features a 60/40 layout (map left, data panel right) with three tabbed views: Live Alerts management, Zone Analytics charts, and Resource Deployment tracking.

**Requirements:** MUNI-01 (desktop split-pane layout), MUNI-02 (Live Alerts tab), MUNI-03 (Zone Analytics tab), MUNI-04 (Resource Deployment tab)

</domain>

<decisions>
## Implementation Decisions

### Layout & Routing
- **D-01:** New `/municipal` route — separate from existing `/admin` admin page. Clean boundary between general platform admin and municipal operations.
- **D-02:** Reuse the same main map instance (MapContainer), pinned to the left 60% pane. Not a new map instance. Zone interactions (click) update the right data panel.
- **D-03:** CSS grid layout — 60% map (sticky/fixed) / 40% data panel (scrollable). Stacks vertically on screens < 1024px (map on top, panel below).

### Tab System
- **D-04:** Client-side tabs with URL search param (`?tab=alerts|analytics|deployments`). Single route `/municipal`. Tabs persist across refresh via URL param.
- **D-05:** Underline tab style with icons (Bell, BarChart, Truck) — using shadcn Tabs component. Amber underline accent matching the app's visual identity.
- **D-06:** Zone click on the map sets the context for the data panel — tabs update to show that zone's data. If no zone is selected, show an aggregate "all zones" view.

### Live Alerts
- **D-07:** Alerts displayed as a vertical list of **compact expandable cards**. Card shows: zone name, PSS value, time since triggered, status badge. Expanded view shows: signal breakdown (AQI, FIRMS, citizen reports), action history, buttons for available actions.
- **D-08:** Alert lifecycle statuses (from Phase 10): `Triggered → Acknowledged → Deploying → Resolved`. Each card has action buttons matching the current status.
- **D-09:** **SWR polling every 30 seconds** for live alert updates. Uses `refreshInterval` option on the existing SWR pattern.
- **D-10:** **Server Actions** for alert status changes (`acknowledgeAlert`, `markDeploying`, `resolveAlert`). Matches existing Server Action pattern in the codebase.

### Zone Analytics
- **D-11:** Chart library: **Bklit UI** (`https://bklit.com/docs/components`). Primary library for all chart visuals. Use their Area Chart component.
- **D-12:** **24h AQI trend** rendered as an area chart with gradient fill. Color transitions match AQI standard colors (green→yellow→orange→red) over the 24h period.
- **D-13:** **Citizen report timeline** rendered as a separate area chart showing cumulative reports per hour over the past 24h.
- **D-14:** **Zone dropdown selector** at the top of the Zone Analytics tab. Operator picks a zone. Map click also sets the selected zone. Default: "All zones" aggregate.

### Resource Deployment
- **D-15:** Deployments are **alert-linked** — created by dispatching resources to address a specific MunicipalAlert.
- **D-16:** **Minimal ResourceDeployment model** needed: `resourceType` (string), `status` (enum: DISPATCHED/ON_SITE/COMPLETED), `notes` (optional text), `alertId` FK to MunicipalAlert, `dispatchedAt`, `completedAt` timestamps.
- **D-17:** Deployment tab shows a **list of past/active deployments** with status badges. "Deploy Resource" button opens a form: linked alert selector, resource type input, notes.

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

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & Phase Context
- `.planning/REQUIREMENTS.md` §MUNI-01 through MUNI-04 — Full requirement definitions for the municipal dashboard
- `.planning/ROADMAP.md` §Phase 11 — Goal, requirements, dependencies (Phase 10)
- `.planning/phases/10-pollution-severity-score-triggers/10-CONTEXT.md` — MunicipalAlert model, PSS formula, alert lifecycle, cooldown rules. Phase 10 creates alerts; Phase 11 manages them.

### Prior Context (relevant decisions)
- `.planning/phases/09-fused-map-visualization/09-CONTEXT.md` — Zone summary bottom sheet, AQI zone fills, FIRMS markers, layer toggles (map elements that interact with the municipal dashboard)
- `.planning/phases/08-data-pipeline-sensor-integration/08-CONTEXT.md` — Zone center+radius model, data pipeline architecture

### Existing Code
- `prisma/schema.prisma` — MunicipalAlert model with AlertStatus enum, Zone model with alerts relation. No ResourceDeployment model yet.
- `src/types/index.ts` — PssResult, PssBreakdown, AlertStatus types. No deployment types yet.
- `src/lib/services/pss.service.ts` — `computePss(zoneId)`, `checkAndTriggerAlert(zoneId)`. Alerts already created by Phase 10.
- `src/lib/services/dashboard.service.ts` — `getAdminStats`, `getCivicHealthScore`, `getRepairerQueue` patterns.
- `src/lib/services/sensor.service.ts` — `getLatestSensorData(zoneId)` for AQI + FIRMS data.
- `src/lib/services/zone.service.ts` — `getZoneSummary(zoneId)` pattern for zone-scoped data.
- `src/components/map/MapContainer.tsx` — Main map component to be reused in left pane (D-02).
- `src/components/map/ZoneSummarySheet.tsx` — Existing zone detail bottom sheet (zone click pattern).
- `src/app/(main)/admin/page.tsx` — Existing admin page (separate from `/municipal`).
- `src/lib/constants.ts` — `MUMBAI_ZONES` array, `MUMBAI_CENTER`.

### Chart Library
- `https://bklit.com/docs/components` — Bklit UI chart library (D-11). Area Chart for AQI/report trends.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **MapContainer** (`src/components/map/MapContainer.tsx`) — Full Google Maps + deck.gl implementation. Reused in left pane (D-02). Layer toggles (Sensor/Satellite/Citizen) already exist.
- **ZoneSummarySheet** (`src/components/map/ZoneSummarySheet.tsx`) — Zone click → bottom sheet pattern. Zone click context can be reused for the right panel update (D-06).
- **PSS service** (`src/lib/services/pss.service.ts`) — `computePss(zoneId)` exists. Dashboard reads PSS values per zone.
- **Sensor service** (`src/lib/services/sensor.service.ts`) — `getLatestSensorData(zoneId)` returns AQI + FIRMS data. Feed for Zone Analytics charts.
- **AlertStatus enum** (`prisma/schema.prisma`) — `TRIGGERED`, `ACKNOWLEDGED`, `DEPLOYING`, `RESOLVED`. Already committed from Phase 10.
- **MunicipalAlert model** (`prisma/schema.prisma`) — `zoneId`, `pssAtTrigger`, `status`, `createdAt`, `resolvedAt`. Data source for Live Alerts tab.
- **shadcn Tabs** — already installed. For the tab system (D-05).
- **shadcn Sheet/Bottom sheet** — already installed. Could be used for deployment form.
- **Existing Server Action pattern** — `src/app/actions/` directory. New alert/deployment actions follow same pattern.

### Established Patterns
- **SWR for reads** — All list/table data fetched via SWR hooks. Alert list follows same pattern with `refreshInterval: 30000` (D-09).
- **Server Actions for mutations** — Status changes, issue creation use Server Actions. Alert status changes match (D-10).
- **On-demand computation** — PSS and Civic Health Score computed on read. Zone Analytics follows same pattern (fetch latest AQI readings on tab load).
- **Prisma enums for status** — `IssueStatus`, `AlertStatus`. New `DeploymentStatus` follows same pattern.
- **Role-based route gating** — `/admin` guards by ADMIN role. `/municipal` (municipal operator) needs similar guard.

### Integration Points
- **New route** — `src/app/(main)/municipal/page.tsx`. Parallel route if needed.
- **MapContainer** — Zone click handler needs to communicate selected zone to the right panel (D-06). May need a shared context or lifted state.
- **New API route** — `/api/alerts/active` to list active alerts (deferred from Phase 10 D-17).
- **New API route** — `/api/alerts/[id]/status` or use Server Actions directly (D-10).
- **New API route** — `/api/zones/[zoneId]/analytics` for 24h AQI readings + report timeline data.
- **Prisma schema** — Add `ResourceDeployment` model with `alertId` FK (D-16).
- **New Server Actions** — `src/app/actions/alerts.ts` and `src/app/actions/deployments.ts`.

</code_context>

<specifics>
## Specific Ideas

- The municipal dashboard should feel like a command center — glanceable status, clear next actions, zone context always visible.
- Zone Analytics charts should feel like "neighborhood health vitals" — glanceable trends, not deep analysis.
- Live Alerts is the main operational tab — zone context + alert list + quick actions should be the primary workflow.
- Bklit UI as chart library — keep it as the primary for any type of chart visuals across the app going forward.

</specifics>

<deferred>
## Deferred Ideas

- **Alert notifications (Web Push, email)** — Phase 13 handles notification delivery for new alerts. Phase 11 stores and displays them only.
- **PSS visualization on map zone tinting** — Could enhance zone AQI fills to show PSS color. Not in current scope.
- **Deployment-to-repairer workflow** — Currently deployments are abstract "resource type" strings. Linking to specific repairer users is a future enhancement.

</deferred>

---

*Phase: 11-Municipal Operations Dashboard*
*Context gathered: 2026-07-07*
