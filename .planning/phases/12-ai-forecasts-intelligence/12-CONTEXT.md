# Phase 12: AI Forecasts & Intelligence - Context

**Gathered:** 2026-07-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Integrate Gemini Flash for three AI-powered operational intelligence features on the municipal dashboard: Zone Risk Summary (AI-10), 24h AQI Forecast Narrative (AI-11), and Resource Deployment Recommendations (AI-12). These build on the existing AI service pattern (Gemini SDK, Zod validation, `withRetry`, fallback constants) and feed into the Phase 11 municipal dashboard UI.

**Requirements:** AI-10 (Zone Risk Summary), AI-11 (24h AQI Forecast Narrative), AI-12 (Resource Deployment Recommendations)

</domain>

<decisions>
## Implementation Decisions

### Zone Risk Summary (AI-10)
- **D-01:** **Input data:** PSS breakdown only (citizen/AQI/FIRMS normalized signals + PSS composite score). Not full zone snapshot — keeps it lightweight.
- **D-02:** **Style:** Diagnostic — identifies which signal is the dominant risk driver (e.g., "AQI at 142 is the primary risk factor"). Not just descriptive.
- **D-03:** **Tone & length:** Brief advisory — 1-2 sentences with operational note. Temperature 0.2 (deterministic).
- **D-04:** **Trigger:** On-demand — button click in Zone Analytics tab. Matches existing AI Insights pattern.
- **D-05:** **UI home:** Zone Analytics tab in the municipal dashboard (`/municipal?tab=analytics` with zone selected).
- **D-06:** **Model:** Gemini Flash (all three features use Flash — consistent with structured output pattern).

### 24h AQI Forecast Narrative (AI-11)
- **D-07:** **Source data:** 24h historical AQI readings from `analytics.service.ts`. Trend description of past 24h — not extrapolation or fake forecasting.
- **D-08:** **Detail level:** Notable changes only — significant shifts, peak hours, rapid changes. Not every hour.
- **D-09:** **Output format:** Structured Zod schema. Fields: `summary` (string), `peakHour` (string), `peakAQI` (number), `trend` ('improving' | 'stable' | 'worsening'), `notablePeriods` (array of `{ period: string, aqi: number, description: string }`).
- **D-10:** **Trigger:** Auto-generated on zone selection — generates when operator selects a zone in Zone Analytics tab.
- **D-11:** **UI home:** Zone Analytics tab — displayed alongside the 24h AQI area chart as complementary text.
- **D-12:** **Model:** Gemini Flash.

### Resource Deployment Recommendations (AI-12)
- **D-13:** **Suggestion model:** Suggest only — AI returns recommendations as data for the UI. Operator reviews and clicks "Deploy" to create a ResourceDeployment record. No auto-creation.
- **D-14:** **Input context:** Alert details (zone, PSS, elevated signals) + zone snapshot (current AQI, FIRMS hotspots, open issues). Broad awareness.
- **D-15:** **Count:** Single best recommendation per alert. One resource type, not a ranked list.
- **D-16:** **Output format:** Structured Zod schema. Fields: `resourceType` (string), `rationale` (string), `estimatedPriority` ('high' | 'medium'). Machine-readable for auto-filling DeploymentForm.
- **D-17:** **Trigger:** Auto on alert creation — generates once when a MunicipalAlert is created (PSS > 65 triggered). Result cached/stored alongside the alert.
- **D-18:** **UI home:** Live Alerts tab — shown on the expanded alert card as a "Recommendation" section.
- **D-19:** **Model:** Gemini Flash.

### The Agent's Discretion
- Exact Zod schema field names and types for all three outputs
- System prompt wording and example outputs
- UI layout of the recommendation section within the alert card
- UI layout of risk summary / narrative display in Zone Analytics tab
- Temperature settings for Flash model calls (default: 0.2 for deterministic)
- How auto-generated narratives/recommendations are cached or stored (in-memory in hook state vs stored in DB)
- Rate limiter integration (10 req/min aiLimiter exists but unused — agent decides if/when to apply)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & Phase Context
- `.planning/REQUIREMENTS.md` §AI-10, AI-11, AI-12 — Full requirement definitions for AI Forecasts features
- `.planning/ROADMAP.md` §Phase 12 — Goal, requirements (AI-10 through AI-12), dependencies (Phase 11)
- `.planning/phases/11-municipal-operations-dashboard/11-CONTEXT.md` — Municipal dashboard tab system, alert cards, Deployment model, Zone Analytics patterns (Phase 12 builds on these)

### Prior Context (relevant decisions)
- `.planning/phases/10-pollution-severity-score-triggers/10-CONTEXT.md` — PSS formula (50/25/25 citizen-weighted), signal thresholds, alert lifecycle, cooldown rules (PSS breakdown feeds Zone Risk Summary)
- `.planning/phases/09-fused-map-visualization/09-CONTEXT.md` — Zone summary bottom sheet, AQI zone fills, zone click interaction pattern
- `.planning/phases/08-data-pipeline-sensor-integration/08-CONTEXT.md` — Zone center+radius model, data pipeline architecture, stale-data patterns
- `.planning/phases/05-dashboards-ai-features/05-CONTEXT.md` — AI Insights pattern (on-demand, button-triggered, Zod structured output, fallback constants) — the template for AI-10

### Existing AI Service (MUST READ before implementing)
- `src/lib/services/ai.service.ts` — All existing AI functions (categorize, compare, letter, insights). Pattern for new functions: `"use server"` + `@google/genai` + Zod `safeParse` + `withRetry` + fallback constants
- `src/app/actions/insights.ts` — Server Action pattern for AI calls (auth guard, data fetch, AI call, return)
- `src/lib/rate-limit.ts` — `aiLimiter` (10 req/min) exists but unused

### Existing Data Services & Models
- `src/lib/services/pss.service.ts` — `computePss(zoneId)` returns PSS + breakdown (feeds D-01 risk summary input)
- `src/lib/services/analytics.service.ts` — `getZoneAnalytics(zoneId)` returns 24h AQI readings + report timeline (feeds D-07 narrative source data)
- `src/lib/services/deployment.service.ts` — `getDeployments()`, `createDeployment()` (consumed by D-13 suggestion pattern)
- `src/lib/services/alert.service.ts` — `getActiveAlerts()`, `updateAlertStatus()` (alert data feeds D-14)
- `src/lib/services/sensor.service.ts` — `getLatestSensorData(zoneId)` (zone snapshot data for D-14)
- `src/lib/services/zone.service.ts` — `getZoneSummary(zoneId)` (zone context)
- `prisma/schema.prisma` — Zone, MunicipalAlert, ResourceDeployment models (all relevant to recommendations)

### Existing UI Patterns (Phase 11)
- `src/app/(main)/municipal/page.tsx` — Municipal dashboard shell, tab system (Phase 12 adds AI content)
- `src/components/municipal/ExpandingAlertCard.tsx` — Alert card with expand/collapse (Deploy Recs go here per D-18)
- `src/components/municipal/AQITrendChart.tsx` — 24h AQI chart (Narrative goes alongside per D-11)
- `src/components/dashboard/AIInsightsPanel.tsx` — Existing AI Insights UI pattern (template for Risk Summary UI per D-05)
- `src/types/index.ts` — All existing types including PssBreakdown, ActiveAlert, DeploymentWithAlert, ZoneAnalyticsResponse

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **AI service** (`src/lib/services/ai.service.ts:1-326`) — Full pattern for adding new AI functions. Copy the `generateInsights()` structure: define Zod schema + system prompt constant + fallback + function with `ai.models.generateContent()`. Add new functions here.
- **Insights Server Action** (`src/app/actions/insights.ts`) — Pattern for AI Server Actions: admin auth guard, build snapshot, call AI, return typed result. New actions for risk summary follow same pattern.
- **PSS service** (`src/lib/services/pss.service.ts:1-119`) — `computePss(zoneId)` already returns PSS + breakdown per signal. Direct feed for risk summary input.
- **Analytics service** (`src/lib/services/analytics.service.ts:1-49`) — `getZoneAnalytics(zoneId)` returns 24h AQI readings bucketed by hour. Direct feed for forecast narrative.
- **Alert service** (`src/lib/services/alert.service.ts`) — `getActiveAlerts()` returns active alerts with zone data. Powers deployment recommendations.
- **Deployment model** (`prisma/schema.prisma:261-274`) — ResourceDeployment with resourceType, status, notes. Ready for AI suggestions.
- **ExpandingAlertCard** (`src/components/municipal/ExpandingAlertCard.tsx`) — Expandable alert card. Add recommendation section to expanded view (D-18).
- **AQITrendChart** (`src/components/municipal/AQITrendChart.tsx`) — Bklit area chart with gradient. Narrative text goes alongside (D-11).

### Established Patterns
- **AI function pattern** — Zod schema + system prompt + `withRetry` + fallback constant + `stripCodeFences()`. All new Phase 12 functions follow this.
- **On-demand AI pattern** — Button click → loading state → Server Action → result display. Risk Summary (D-04) matches.
- **Auto-generation** — New pattern introduced in this phase for Forecast Narrative and Deploy Recs. Not previously used — agent discretion on caching approach.
- **Server Actions for mutations** — Existing pattern in `src/app/actions/`. Insights use Server Actions for reads too.
- **Zod schema for AI output** — Each AI function defines a Zod schema for `responseJsonSchema` + `safeParse` validation.
- **Structured output via `responseMimeType: "application/json"` + `responseJsonSchema`** — Existing pattern from categorize/insights.

### Integration Points
- **ai.service.ts** — Add 3 new functions: `generateZoneRiskSummary(zoneId)`, `generateForecastNarrative(zoneId)`, `generateDeploymentRecommendation(alertId)`.
- **New action files** — `src/app/actions/forecasts.ts` or add to existing patterns.
- **Zone Analytics tab** — Add risk summary button + display area and forecast narrative display area alongside AQI chart.
- **Alert card** — Add auto-generated recommendation section to expanded view.
- **Rate limiter** — `aiLimiter` (10 req/min) in `src/lib/rate-limit.ts`. Currently unused — Phase 12 may activate it for the 2 auto-triggers.

</code_context>

<specifics>
## Specific Ideas

- Zone Risk Summary should feel like an AI analyst interpreting the PSS score — "PSS 72 — elevated. AQI at 142 is the primary driver (Unhealthy for Sensitive Groups). Consider monitoring schools in this zone."
- Forecast Narrative should read like a weather brief — concise, factual, highlighting the important changes in the 24h AQI profile.
- Deployment Recommendation should be one actionable suggestion the operator can act on with one click — "Dispatch fire truck to Bandra — 3 hotspots detected with high brightness within 1km of residential areas."
- All three use Flash model — keeps costs low and latency fast. The tasks (short text, structured output) don't need Pro's reasoning depth.
- Existing AI pattern already uses Gemini 2.5 Flash (`gemini-2.5-flash`) via the `@google/genai` SDK. No model changes needed.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 12-AI Forecasts & Intelligence*
*Context gathered: 2026-07-07*
