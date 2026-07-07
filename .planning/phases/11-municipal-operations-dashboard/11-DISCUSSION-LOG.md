# Phase 11: Municipal Operations Dashboard - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-07
**Phase:** 11-Municipal Operations Dashboard
**Areas discussed:** Layout & routing, Tab system, Live Alerts, Zone Analytics, Resource Deployment

---

## Layout & Routing

| Option | Description | Selected |
|--------|-------------|----------|
| New route: /municipal | Separate route from /admin — clean boundary | ✓ |
| Sub-route: /admin/municipal | Nest under existing admin route | |
| Replace the admin page | Replace /admin with new dashboard | |

| Option | Description | Selected |
|--------|-------------|----------|
| New map instance | Fresh MapContainer with municipal controls | |
| Reuse main map | Same map instance pinned to left pane | ✓ |
| Static zone-view map | Simplified map with only zone circles | |

| Option | Description | Selected |
|--------|-------------|----------|
| CSS grid with sticky map | Full-viewport grid, 60/40 split | ✓ |
| Resizable splitter | Draggable divider between panes | |
| Side sheet overlay | Map full screen, panel slides from right | |

**User's choice:** New /municipal route, reuse main map instance, CSS grid sticky split

---

## Tab System

| Option | Description | Selected |
|--------|-------------|----------|
| Client-side tabs | React state + URL search param (?tab=) | ✓ |
| Route-based sub-routes | /municipal/alerts, /municipal/analytics, etc. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Underline tabs | shadcn Tabs with icons, amber underline | ✓ |
| Pills/chips | Rounded pills matching FilterChips | |
| Sidebar-style | Vertical list on left edge | |

| Option | Description | Selected |
|--------|-------------|----------|
| Click zone → update panel | Map zone click sets panel context | ✓ |
| Separate zone input | Manual zone selector independent of map | |

**User's choice:** Client-side tabs with URL params, underline style with icons, zone click updates panel

---

## Live Alerts

| Option | Description | Selected |
|--------|-------------|----------|
| Card list with action buttons | Cards with status + action buttons | ✓ |
| Kanban board columns | Drag alerts between status columns | |

| Option | Description | Selected |
|--------|-------------|----------|
| SWR polling every 30s | Auto-refresh via refreshInterval | ✓ |
| Manual refresh only | Pull-to-refresh or button | |
| WebSocket push | Instant push, new infrastructure | |

| Option | Description | Selected |
|--------|-------------|----------|
| Server Actions | Direct mutation, SWR mutate() | ✓ |
| API route PATCH | RESTful /api/alerts/[id] | |
| Both | API route + Server Action wrapper | |

| Option | Description | Selected |
|--------|-------------|----------|
| Compact card, expandable | Zone, PSS, time, status. Expand for details | ✓ |
| Full detail always | All info visible without expand | |

**User's choice:** Compact expandable cards, SWR polling 30s, Server Actions for status

---

## Zone Analytics

| Option | Description | Selected |
|--------|-------------|----------|
| Bklit UI | bklit.com chart library — primary for all charts | ✓ |
| recharts | shadcn/ui-aligned SVG charts | |
| Nivo / visx | More feature-rich, heavier bundle | |
| Custom SVG | Full control, no deps | |

| Option | Description | Selected |
|--------|-------------|----------|
| Area for AQI, area for reports | Two separate area charts | ✓ |
| Bar for AQI, bar for reports | Bar charts for both | |
| Composed chart | AQI area + report line overlay | |

| Option | Description | Selected |
|--------|-------------|----------|
| Zone dropdown at top | Selector + map click sets zone | ✓ |
| Map click only | No dropdown, must click map | |
| Show all, pick to focus | Sparklines then expand | |

**User's choice:** Bklit UI charts, area charts for AQI and reports, dropdown selector

---

## Resource Deployment

| Option | Description | Selected |
|--------|-------------|----------|
| Alert-linked deployments | Deployment tied to MunicipalAlert | ✓ |
| Free-form deployment log | Independent of alerts | |
| Both | Optional alert linking | |

| Option | Description | Selected |
|--------|-------------|----------|
| Minimal model | resourceType, status, notes, alertId FK | ✓ |
| Full model | crew size, equipment, contact, ETA | |

| Option | Description | Selected |
|--------|-------------|----------|
| Deployment list + form | Tab shows list, "Deploy" opens form | ✓ |
| Inline per-alert | Deploy action in Live Alerts tab | |

**User's choice:** Alert-linked deployments, minimal model, deployment list + create form

---

## The Agent's Discretion

- CSS grid exact implementation details
- shadcn Tabs + URL param integration pattern
- Bklit UI chart styling to match amber theme
- Alert card expand/collapse animation and layout
- DeploymentStatus enum values
- Deployment form validation
- Zone dropdown component implementation
- Active alerts API route design

## Deferred Ideas

- Alert notifications (Web Push, email) — Phase 13
- PSS visualization on map zone tinting — future phase
- Deployment-to-repairer user linking — future enhancement
