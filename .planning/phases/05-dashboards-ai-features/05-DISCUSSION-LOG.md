# Phase 5: Dashboards + AI Features - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-29
**Phase:** 5-Dashboards + AI Features
**Areas discussed:** Dashboard architecture & navigation, Complaint letter generation flow, AI Insights panel design, Email notification strategy

---

## Dashboard Architecture & Navigation

| Option | Description | Selected |
|--------|-------------|----------|
| Separate routes (/repairer, /admin) | Separate routes in (main) layout group, accessed via role-aware links in UserMenu | ✓ |
| Single route (/dashboard, role-adaptive) | One route rendering different content based on session role | |

| Option | Description | Selected |
|--------|-------------|----------|
| Standalone pages (no map) | Dashboards are standalone pages (like /leaderboard). No map background. | ✓ |
| Overlay sheets on the map | Dashboards render as sheets/panels over the map | |
| Hybrid — sheet for repairer, page for admin | Repairer as sheet, admin as standalone page | |

| Option | Description | Selected |
|--------|-------------|----------|
| Role-aware link in UserMenu | Dynamic menu item — repairers see "Repair Queue", admins see "Admin Dashboard" | ✓ |
| Dedicated dashboard button (like FAB) | Prominent fixed button only for repairers and admins | |

| Option | Description | Selected |
|--------|-------------|----------|
| Full page (like leaderboard) | Full page with table/list, sort controls, action buttons | ✓ |
| Compact panel/sidebar | Compact panel with short sorted list and quick actions | |

---

## Complaint Letter Generation Flow

| Option | Description | Selected |
|--------|-------------|----------|
| From the map info window | "Generate complaint letter" button in issue info window, available to reporter | ✓ |
| From the dashboard (repairer/admin) | Dedicated section in dashboard for power users | |

| Option | Description | Selected |
|--------|-------------|----------|
| Bottom sheet (reuses Phase 2 pattern) | Sheet slides up → AI generates → preview + copy/download | ✓ |
| Inline expansion | Inline generation expanding the info window or dashboard area | |

| Option | Description | Selected |
|--------|-------------|----------|
| Copy text + download as .txt | Clipboard copy + .txt file download. Hackathon-scope. | ✓ |
| Copy text + download as PDF | Uses @react-pdf/renderer for polished PDF output | |
| Copy text only | Simplest — clipboard only | |

| Option | Description | Selected |
|--------|-------------|----------|
| Issue data only (category, severity, location, date) | Minimal data for fast generation | ✓ |
| Issue data + status/verification context | Richer data with upvotes, SLA status, history | |

---

## AI Insights Panel Design

| Option | Description | Selected |
|--------|-------------|----------|
| On-demand (click to generate) | Admin clicks to run analysis. Lower API cost, user controls timing. | ✓ |
| Auto-generated on page load | Insights auto-generate when dashboard loads | |

| Option | Description | Selected |
|--------|-------------|----------|
| Current snapshot (open issues, overdue, by zone/category) | Straightforward aggregation, predictable prompt | ✓ |
| Snapshot + trends (rising zones, recurring patterns) | Richer but needs more data plumbing | |

| Option | Description | Selected |
|--------|-------------|----------|
| Structured cards with AI summaries | Cards: "Top Risk Zones", "Recurring Issues", "Response Time" with AI blurbs | ✓ |
| Narrative briefing (freeform text) | Paragraph/bullet list of overall civic health | |

| Option | Description | Selected |
|--------|-------------|----------|
| City-wide only | Simpler prompt, macro view | ✓ |
| Zone-filterable | Granular per-zone insights | |

---

## Email Notification Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Every status change | All transitions trigger email to reporter | ✓ |
| Verified + Resolved only | Key transitions only, less noise | |
| Verified + Resolved + Reopened | Reporter knows when issue is reopened | |

| Option | Description | Selected |
|--------|-------------|----------|
| Reporter + repairer (for Resolved) | Reporter gets all, repairer gets Resolved confirmation | ✓ |
| Reporter only | Personal status updates for the filer only | |

| Option | Description | Selected |
|--------|-------------|----------|
| react-email HTML templates (polished) | Amber-branded HTML emails via Resend | ✓ |
| Plain text (simple) | Text-only emails, faster to implement | |

| Option | Description | Selected |
|--------|-------------|----------|
| Synchronous (in Server Action) | Email sends within the status change action | ✓ |
| Async (fire-and-forget) | Status change completes immediately, email in background | |

---

## the agent's Discretion

- Admin dashboard layout — shadcn components, section organization
- Civic Health Score formula — 0-100 computation from open issues/overdue/resolution velocity
- Complaint letter prompt engineering — Gemini Pro system instruction, letter format, tone
- AI Insights prompt engineering — summary object shape, analysis instructions
- Email template design — layout, amber accent, per-status content structure
- Repairer dashboard sort/filter controls — additional filters beyond overdue-first
- Middleware route protection for /repairer and /admin
- UserMenu role update behavior after admin promotion

## Deferred Ideas

None — discussion stayed within phase scope.
