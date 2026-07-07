# Phase 12: AI Forecasts & Intelligence - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-07
**Phase:** 12-AI Forecasts & Intelligence
**Areas discussed:** Risk Summary data scope, Forecast Narrative source, Deploy Recs: suggest vs auto-create, UI placement, Trigger: on-demand vs automatic, Deploy Recs output format

---

## Risk Summary data scope

| Option | Description | Selected |
|--------|-------------|----------|
| PSS breakdown only | Pass PSS value + 3-signal breakdown. Lightweight. | ✓ |
| Full zone snapshot | PSS + alerts + deployments + 24h AQI + open issues. Richer but more tokens. | |
| You decide | Let agent pick. | |

**User's choice:** PSS breakdown only
**Notes:** Diagnostic style — highlight which signal is driving the score. Brief advisory tone (1-2 sentences with operational note). On-demand trigger (button click).

---

## Forecast Narrative source

| Option | Description | Selected |
|--------|-------------|----------|
| Trend description of past 24h | Factual description of what happened. | ✓ |
| Extrapolation + advisory | Past trend + forward-looking extrapolation. | |

**User's choice:** Trend description of past 24h
**Notes:** Notable changes only (spikes, drops, peaks). Structured Zod output (summary, peakHour, peakAQI, trend, notablePeriods). Auto-trigger on zone selection.

---

## Deploy Recs: suggest vs auto-create

| Option | Description | Selected |
|--------|-------------|----------|
| Suggest only | AI returns recommendations, operator decides to deploy. | ✓ |
| Auto-create with undo | AI creates ResourceDeployment records automatically. | |

**User's choice:** Suggest only
**Notes:** Input = alert details + zone snapshot. Single best recommendation per alert. Auto on alert creation.

---

## UI placement

| Feature | Location | Selected |
|---------|----------|----------|
| Zone Risk Summary | Zone Analytics tab (municipal dashboard) | ✓ |
| Forecast Narrative | Zone Analytics tab — alongside AQI chart | ✓ |
| Deploy Recs | Live Alerts tab — expanded alert card | ✓ |

---

## Trigger: on-demand vs automatic

| Option | Description | Selected |
|--------|-------------|----------|
| All on-demand | All three require button click. | |
| Mixed | Risk Summary on-demand, Forecast + Deploy Recs auto. | ✓ |
| All auto-generated | All three auto-trigger. | |

**User's choice:** Mixed
**Notes:** Forecast Narrative triggers on zone selection. Deploy Recs triggers on alert creation (one-time per alert).

---

## Deploy Recs output format

| Option | Description | Selected |
|--------|-------------|----------|
| Structured (Zod schema) | resourceType, rationale, estimatedPriority | ✓ |
| Free text only | Plain text paragraph. | |

**User's choice:** Structured Zod schema
**Notes:** All three features use Gemini Flash (not Pro). Can auto-fill DeploymentForm for quick operator action.

---

## Model Selection

| Feature | Selected Model |
|---------|---------------|
| Zone Risk Summary (AI-10) | Gemini Flash |
| 24h Forecast Narrative (AI-11) | Gemini Flash |
| Deployment Recommendations (AI-12) | Gemini Flash |

---

## Deferred Ideas

None.
