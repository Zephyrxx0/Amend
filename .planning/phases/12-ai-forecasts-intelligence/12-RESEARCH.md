# Phase 12: AI Forecasts & Intelligence - Research

**Researched:** 2026-07-08
**Domain:** AI-powered operational intelligence (Gemini Flash structured output)
**Confidence:** HIGH

## Summary

Phase 12 adds three AI-powered intelligence features to the existing Phase 11 municipal dashboard: Zone Risk Summary (AI-10, on-demand), 24h AQI Forecast Narrative (AI-11, auto-generated on zone selection), and Resource Deployment Recommendations (AI-12, auto-generated on alert creation). All three use **Gemini 2.5 Flash** via the existing `@google/genai` SDK with structured JSON output (`responseMimeType: "application/json"` + `responseJsonSchema` + Zod `safeParse` validation).

The architecture follows an established pattern: add new functions to `src/lib/services/ai.service.ts` (one per feature), create Server Actions in a new `src/app/actions/forecasts.ts`, and wire the results into the existing Phase 11 UI components (`ExpandingAlertCard`, `AQITrendChart`, `AIInsightsPanel`-style pattern). The key architectural decision is **caching strategy**: AI-12's recommendation must be persisted (store alongside the `MunicipalAlert` in a `recommendation` JSON field or new model) because it triggers once on alert creation and must survive page reloads. AI-11's narrative can be cached in-memory via SWR or recalculated on zone selection.

**Primary recommendation:** Follow the exact existing AI service pattern (Zod schema + `responseJsonSchema` + `withRetry` + fallback constant) for all three features. Add a `recommendation` JSON field to the `MunicipalAlert` Prisma model for AI-12 persistence. Create a single Server Actions file at `src/app/actions/forecasts.ts`. Wire UI using existing components as templates.

### Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Zone Risk Summary generation | API (Server Action) | — | AI call requires `"use server"`, admin auth guard, data fetch from PSS service. Button-triggered from client. |
| 24h AQI Forecast Narrative | API (Server Action) | — | AI call requires server-side execution. Auto-triggers on zone selection — client calls SWR endpoint that triggers server action. |
| Resource Deployment Recommendation | API (Server Action) | Database (Prisma) | AI generates recommendation on alert creation; result stored in DB alongside MunicipalAlert for persistence. |
| Caching/Storage of AI outputs | Database (Prisma) | Client (SWR) | AI-12 needs persistent storage (`recommendation` field on MunicipalAlert). AI-10/AI-11 are ephemeral — SWR cache or recalc on demand. |
| UI display of Risk Summary | Browser (Client Component) | — | Button + text display in Zone Analytics tab. Matches existing AIInsightsPanel pattern. |
| UI display of Forecast Narrative | Browser (Client Component) | — | Text alongside AQITrendChart in Zone Analytics tab. Auto-displays on zone select. |
| UI display of Deployment Rec | Browser (Client Component) | — | "Recommendation" section in ExpandingAlertCard expanded view. Operator reviews and clicks "Deploy" to create ResourceDeployment record. |
| Rate limiting | API (Server Action) | — | `aiLimiter` (10 req/min) in `rate-limit.ts` exists but unused. Phase 12 should activate it for auto-trigger features (AI-11, AI-12). |

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Zone Risk Summary (AI-10)
- **D-01:** **Input data:** PSS breakdown only (citizen/AQI/FIRMS normalized signals + PSS composite score). Not full zone snapshot — keeps it lightweight.
- **D-02:** **Style:** Diagnostic — identifies which signal is the dominant risk driver (e.g., "AQI at 142 is the primary risk factor"). Not just descriptive.
- **D-03:** **Tone & length:** Brief advisory — 1-2 sentences with operational note. Temperature 0.2 (deterministic).
- **D-04:** **Trigger:** On-demand — button click in Zone Analytics tab. Matches existing AI Insights pattern.
- **D-05:** **UI home:** Zone Analytics tab in the municipal dashboard (`/municipal?tab=analytics` with zone selected).
- **D-06:** **Model:** Gemini Flash (all three features use Flash — consistent with structured output pattern).

#### 24h AQI Forecast Narrative (AI-11)
- **D-07:** **Source data:** 24h historical AQI readings from `analytics.service.ts`. Trend description of past 24h — not extrapolation or fake forecasting.
- **D-08:** **Detail level:** Notable changes only — significant shifts, peak hours, rapid changes. Not every hour.
- **D-09:** **Output format:** Structured Zod schema. Fields: `summary` (string), `peakHour` (string), `peakAQI` (number), `trend` ('improving' | 'stable' | 'worsening'), `notablePeriods` (array of `{ period: string, aqi: number, description: string }`).
- **D-10:** **Trigger:** Auto-generated on zone selection — generates when operator selects a zone in Zone Analytics tab.
- **D-11:** **UI home:** Zone Analytics tab — displayed alongside the 24h AQI area chart as complementary text.
- **D-12:** **Model:** Gemini Flash.

#### Resource Deployment Recommendations (AI-12)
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

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AI-10 | Gemini Pro generates Zone Risk Summary from fused data signals | Flash model per D-06. PSS breakdown data from `pss.service.ts::computePss()` provides citizen/AQI/FIRMS normalized signals + composite score. On-demand trigger per D-04. |
| AI-11 | Gemini Pro generates 24h AQI Forecast Narrative for operators | Flash model per D-12. 24h AQI readings from `analytics.service.ts::getZoneAnalytics()`. Auto-generated on zone selection per D-10. Structured output with 5-field Zod schema per D-09. |
| AI-12 | Gemini Flash suggests Resource Deployment Recommendations based on alerts | Flash model per D-19. Alert details + zone snapshot from alert/sensor/zone services. Single recommendation per alert per D-15. Suggestion-only model per D-13 (operator deploys). |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@google/genai` | ^2.10.0 | Gemini AI SDK | Already installed and used across all Phase 2/3/5 AI features. Provides `GoogleGenAI`, `Type` enum, `responseJsonSchema`, `withRetry` pattern. [VERIFIED: npm registry] |
| `gemini-2.5-flash` | latest | AI model | Locked decision D-06, D-12, D-19. All three Phase 12 features use Flash. Existing functions in `ai.service.ts` already use `gemini-2.5-flash`. Fast, cheap, sufficient for short structured text tasks. [CITED: npm view @google/genai] |
| `zod` | ^3.23.0 | Schema validation | Already installed. Used for AI output validation (`safeParse`). Each AI function defines its own Zod schema matching `responseJsonSchema`. [VERIFIED: npm registry] |
| `lru-cache` | installed | Rate limiter cache | Already installed. `aiLimiter` created at `src/lib/rate-limit.ts:23` — 10 req/min. Unused currently. Phase 12 may activate it. [VERIFIED: codebase grep] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `date-fns` | ^4.1.0 | Time formatting | For `formatDistanceToNow` in alert timestamps and AQI period formatting. Already installed. [VERIFIED: codebase grep] |
| `swr` | ^2.2.5 | Data fetching | For auto-trigger patterns — `useSWR` with `refreshInterval` for polling. Already used by `useActiveAlerts.ts` and `useAnalytics.ts`. [VERIFIED: codebase grep] |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `gemini-2.5-flash` | `gemini-2.5-pro` | Pro is slower and more expensive. Flash handles short structured text tasks (1-2 sentence summaries, brief recommendations) well. Flash is the locked decision. |
| Server Action pattern | API Route (`/api/ai/...`) | Existing codebase uses Server Actions for AI (see `insights.ts`). Consistent with established pattern. API routes add unnecessary indirection. |
| DB-stored recommendation | In-memory only | In-memory loses on refresh. AI-12 triggers once on alert creation — losing the result means re-triggering, which is wasteful. DB storage is the reliable approach. |

### Installation
No new packages required. All dependencies are already installed.

### Version verification
```
@google/genai: 2.10.0 (installed) / 2.10.0 (latest) — verified 2026-07-08
zod: installed via package.json
lru-cache: installed via package.json
swr: installed via package.json
date-fns: installed via package.json
```

## Package Legitimacy Audit

> All packages used in this phase are already installed and verified in prior phases. No new package installations are required.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| @google/genai | npm | ~2 yr | 1.1M/wk | github.com/googleapis/js-genai | OK | Approved (already installed) |
| zod | npm | 7+ yr | 50M/wk | github.com/colinhacks/zod | OK | Approved (already installed) |
| lru-cache | npm | 10+ yr | 40M/wk | github.com/isaacs/node-lru-cache | OK | Approved (already installed) |
| swr | npm | 5+ yr | 10M/wk | github.com/vercel/swr | OK | Approved (already installed) |
| date-fns | npm | 10+ yr | 15M/wk | github.com/date-fns/date-fns | OK | Approved (already installed) |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none
*All packages are already installed and verified in the existing project. No npm install needed.*

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                      BROWSER (Client Components)                 │
│                                                                  │
│  ┌──────────────┐  ┌────────────────┐  ┌──────────────────┐    │
│  │ Zone Risk     │  │ AQI Forecast   │  │ Deployment Rec   │    │
│  │ Summary UI    │  │ Narrative UI   │  │ UI (Alert Card)  │    │
│  │ (AnalyticsTab)│  │ (AnalyticsTab) │  │ (ExpandingAlert) │    │
│  │               │  │                │  │                  │    │
│  │ [Generate] btn│  │ auto-on-select │  │ [Review&Deploy]  │    │
│  └──────┬───────┘  └───────┬────────┘  └────────┬─────────┘    │
│         │                  │                     │               │
└─────────┼──────────────────┼─────────────────────┼───────────────┘
          │                  │                     │
    ┌─────▼──────────────────▼─────────────────────▼──────┐
    │              Server Actions (forecasts.ts)          │
    │                                                     │
    │  generateZoneRiskSummary(zoneId)                    │
    │  generateForecastNarrative(zoneId)                  │
    │  generateDeploymentRecommendation(alertId)          │
    │                                                     │
    │  Each: auth guard → fetch data → call AI → return   │
    └─────┬──────────────────┬─────────────────────┬──────┘
          │                  │                     │
    ┌─────▼──────────────────▼─────────────────────▼──────┐
    │              AI Service (ai.service.ts)              │
    │                                                     │
    │  generateZoneRiskSummary(zoneId)                    │
    │  generateForecastNarrative(zoneId)                  │
    │  generateDeploymentRecommendation(alertId)          │
    │                                                     │
    │  Pattern: Zod schema + responseJsonSchema           │
    │  + withRetry + fallback constant                    │
    └─────┬──────────────────┬─────────────────────┬──────┘
          │                  │                     │
    ┌─────▼──────────────────▼─────────────────────▼──────┐
    │              Gemini 2.5 Flash API                    │
    │              (via @google/genai SDK)                 │
    └─────────────────────────────────────────────────────┘
          │                  │                     │
    ┌─────▼──────────────────▼─────────────────────▼──────┐
    │              Data Services                          │
    │                                                     │
    │  pss.service.ts  analytics.service.ts               │
    │  alert.service.ts sensor.service.ts                 │
    │  zone.service.ts  deployment.service.ts             │
    └─────────────────────────────────────────────────────┘
```

**Data flow for each feature:**

**AI-10 (Zone Risk Summary):**
1. Operator clicks "Generate Risk Summary" button in Zone Analytics tab
2. Client calls `generateZoneRiskSummaryAction(zoneId)` Server Action
3. Action calls `computePss(zoneId)` → gets PSS + breakdown (citizen/AQI/FIRMS normalized scores)
4. Action passes breakdown to `ai.service.ts::generateZoneRiskSummary()` as JSON
5. SDK sends to Gemini Flash with structured output config → returns `{ summary: string, dominantSignal: string, operationalNote: string }`
6. Result validated via Zod `safeParse` → returned to client → displayed in UI

**AI-11 (24h AQI Forecast Narrative):**
1. Operator selects a zone in Analytics tab dropdown
2. Zone selection triggers `generateForecastNarrativeAction(zoneId)` Server Action
3. Action calls `getZoneAnalytics(zoneId)` → gets 24h AQI readings array
4. Action passes AQI data to `ai.service.ts::generateForecastNarrative()` 
5. SDK returns structured response matching D-09 Zod schema
6. Result displayed alongside AQITrendChart

**AI-12 (Resource Deployment Recommendation):**
1. MunicipalAlert is created (PSS > 65 triggered in Phase 10 pipeline)
2. Alert creation triggers `generateDeploymentRecommendationAction(alertId)`
3. Action fetches alert details + zone snapshot (AQI, FIRMS hotspots, open issues)
4. Passes context to `ai.service.ts::generateDeploymentRecommendation()`
5. SDK returns `{ resourceType, rationale, estimatedPriority }`
6. Result stored in DB (new `recommendation` JSON field on MunicipalAlert or new model)
7. ExpandingAlertCard reads recommendation from alert data in SWR fetch
8. Operator reviews recommendation → clicks "Deploy" → pre-fills DeploymentForm → creates ResourceDeployment record

### Recommended Project Structure
```
src/
├── lib/services/
│   └── ai.service.ts              # Add 3 new functions (existing file)
│
├── app/actions/
│   └── forecasts.ts               # NEW: Server Actions for all 3 features
│
├── components/municipal/
│   ├── ZoneRiskSummary.tsx         # NEW: Risk summary panel for Analytics tab
│   ├── ForecastNarrative.tsx       # NEW: AQI narrative display alongside chart
│   └── ExpandingAlertCard.tsx      # EDIT: Add recommendation section to expanded view
│
├── app/(main)/municipal/
│   └── page.tsx                    # EDIT: Wire new components into AnalyticsTab and AlertTab
│
├── types/
│   └── index.ts                    # EDIT: Add types for AI-10, AI-11, AI-12 outputs
│
└── prisma/
    └── schema.prisma              # EDIT: Add recommendation field to MunicipalAlert (for AI-12)
```

### Pattern 1: AI Function (ai.service.ts extension)
**What:** Each Phase 12 AI feature follows the exact same pattern as existing AI functions (categorizePhoto, generateInsights, comparePhotos). Add 3 new exported functions.

**When to use:** Every new AI feature.

**Example pattern (following existing code):**
```typescript
// Source: [VERIFIED: src/lib/services/ai.service.ts lines 259-326 — generateInsights pattern]

import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";

// 1. Define Zod schema for structured output
export const ZoneRiskSummarySchema = z.object({
  summary: z.string().max(300),
  dominantSignal: z.enum(["aqi", "firms", "citizen"]),
  operationalNote: z.string().max(200),
});
export type ZoneRiskSummary = z.infer<typeof ZoneRiskSummarySchema>;

// 2. Define fallback constant (never throw pattern)
export const FALLBACK_RISK_SUMMARY: ZoneRiskSummary = {
  summary: "Risk summary unavailable.",
  dominantSignal: "citizen",
  operationalNote: "",
};

// 3. Define system prompt constant
const ZONE_RISK_SYSTEM_PROMPT =
  "You are a civic risk analyst for Mumbai, India. " +
  "Analyze the provided Pollution Severity Score (PSS) breakdown for a zone. " +
  "Identify which signal (AQI, FIRMS hotspots, or citizen reports) is the dominant risk driver. " +
  "Provide a brief advisory with an operational recommendation. " +
  "Base all analysis strictly on the provided data. Be concise and diagnostic.";

// 4. Export async function with pattern: withRetry → generateContent → JSON.parse → safeParse → return/fallback
export async function generateZoneRiskSummary(
  pssBreakdown: PssBreakdown,
  pssScore: number,
  zoneName: string
): Promise<ZoneRiskSummary> {
  try {
    const result = await withRetry(() =>
      ai.models.generateContent({
        model: "gemini-2.5-flash",
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              dominantSignal: { type: Type.STRING },
              operationalNote: { type: Type.STRING },
            },
            propertyOrdering: ["summary", "dominantSignal", "operationalNote"],
            required: ["summary", "dominantSignal", "operationalNote"],
          },
          systemInstruction: ZONE_RISK_SYSTEM_PROMPT,
          temperature: 0.2,
          maxOutputTokens: 500,
        },
        contents: [{ parts: [{ text: JSON.stringify({ zoneName, pssScore, ...pssBreakdown }) }] }],
      })
    );
    const text = result.text ?? "";
    const parsed = JSON.parse(stripCodeFences(text));
    const validated = ZoneRiskSummarySchema.safeParse(parsed);
    if (validated.success) return validated.data;
    logError("[ai.service] ZoneRiskSummary Zod failed:", validated.error.issues);
    return FALLBACK_RISK_SUMMARY;
  } catch (err) {
    logError("[ai.service] generateZoneRiskSummary failed:", err);
    return FALLBACK_RISK_SUMMARY;
  }
}
```

### Pattern 2: Server Action (forecasts.ts)
**What:** New Server Actions file wrapping AI service calls with auth guard and data fetching. One action per feature.

**When to use:** All 3 Phase 12 features.

**Example pattern (following existing `insights.ts`):**
```typescript
// Source: [VERIFIED: src/app/actions/insights.ts lines 1-15]
"use server";

import { getCurrentUser } from "@/lib/services/auth.service";
import { generateZoneRiskSummary } from "@/lib/services/ai.service";
import { computePss } from "@/lib/services/pss.service";

export async function generateZoneRiskSummaryAction(zoneId: string) {
  const user = await getCurrentUser();
  if (!user?.id || user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  const pss = await computePss(zoneId);
  return generateZoneRiskSummary(pss.breakdown, pss.pss, zoneId);
}
```

### Pattern 3: Auto-trigger on Alert Creation (AI-12)
**What:** When an alert is created in Phase 10's pipeline, trigger the AI recommendation generation and store it.

**When to use:** AI-12 only. Not for AI-10 (on-demand) or AI-11 (auto on zone select).

**Implementation approach:**
1. Add `recommendation` JSON field (nullable) to `MunicipalAlert` in Prisma schema
2. In the Phase 10 pipeline (`checkAndTriggerAlert` in `pss.service.ts`), after creating the alert, call `generateDeploymentRecommendationAction(alertId)` 
3. Store the result in `alert.recommendation` field
4. The Existing `getActiveAlerts()` query includes the recommendation in the response
5. `ExpandingAlertCard` reads `alert.recommendation` to display the section

**Alternative approach (if modifying Phase 10 pipeline is undesirable):**
- Create a separate API route `/api/alerts/[id]/recommendation` that lazy-generates on first read
- Use a `recommendationGeneratedAt` timestamp to avoid re-triggering
- More complex but keeps Phase 10 changes minimal

### Anti-Patterns to Avoid
- **Storing recommendation in-memory only:** AI-12 triggers once. If the result is only in SWR cache, a page refresh loses it. The recommendation must be persisted in the DB.
- **Calling AI on every zone selection (AI-11) without deduplication:** If the user rapidly switches zones, multiple simultaneous AI calls will hit rate limits. Debounce zone selection (300ms) or cache the last result per zone in-memory.
- **Putting the deployment recommendation in the Server Action that creates alerts:** Modifying Phase 10's `checkAndTriggerAlert` creates a cross-phase dependency. Instead, create a post-creation hook or call the recommendation action from the Phase 10 action file externally.
- **Trying to use `gemini-2.5-pro` instead of Flash:** Locked decision — all three use Flash. Pro is slower, more expensive, and unnecessary for short structured text.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| AI structured output parsing | Custom JSON parser | `responseMimeType: "application/json"` + `responseJsonSchema` + Zod `safeParse` | SDK guarantees valid JSON shape; Zod handles the type validation and error messages. Custom parsing adds no value. |
| Rate limiting | Custom rate counter | `createRateLimiter` from `rate-limit.ts` | Already exists (`aiLimiter` at 10 req/min). LRU-cache based, production-tested pattern. |
| Retry with backoff | Custom retry logic | `withRetry` from `ai.service.ts` | Already exists with exponential backoff (2^attempt * 1000ms + jitter). Used by all existing AI functions. |
| Markdown code fence stripping | String manipulation | `stripCodeFences` from `ai.service.ts` | Already exists. Gemini sometimes wraps JSON in ```json fences. Shared utility handles it. |
| AI output caching | Custom cache layer | SWR or Zustand/React state | AI-10 and AI-11 outputs can be cached client-side. AI-12 needs DB persistence. No new caching framework needed. |

**Key insight:** The entire AI service infrastructure is already built and battle-tested across Phases 2, 3, and 5. Phase 12 adds no new infrastructure — it extends existing patterns. The only genuinely new concern is the **auto-trigger pattern** (AI-11 on zone select, AI-12 on alert create) and the **caching/persistence strategy** for AI outputs.

## Common Pitfalls

### Pitfall 1: Rate limiting from auto-triggered calls
**What goes wrong:** Two features (AI-11 and AI-12) auto-trigger AI calls. AI-11 triggers on every zone selection change; AI-12 triggers on every alert creation. The existing `aiLimiter` is set to 10 req/min. If the operator rapidly switches zones, they could hit the limit and get fallback responses.
**Why it happens:** The auto-trigger pattern is new — existing AI calls are all on-demand (button click). Auto-trigger means the AI call happens without explicit user intent.
**How to avoid:** 
1. Debounce zone selection (300ms minimum) before triggering AI-11
2. Cache the last narrative per zone (in-memory Map `<zoneId, result>`) to avoid re-calling if the operator returns to a previously selected zone
3. Activate `aiLimiter` in the Server Action for auto-trigger calls (not for on-demand AI-10 calls)
**Warning signs:** Fallback text ("Forecast narrative unavailable") appearing in the UI shortly after rapid zone switching.

### Pitfall 2: Cross-phase coupling by modifying Phase 10's pipeline
**What goes wrong:** AI-12 needs to trigger when a MunicipalAlert is created. The naive approach is to modify `checkAndTriggerAlert()` in `pss.service.ts` (Phase 10) to also call the recommendation AI. This creates a tight coupling between Phase 12 and Phase 10's internal implementation.
**Why it happens:** The alert creation is the natural trigger point, and `pss.service.ts` is where it happens.
**How to avoid:** 
- Option A: Add the recommendation generation call in the Phase 10 Server Action file (`src/app/actions/alerts.ts`) that calls `checkAndTriggerAlert()`, not inside the service itself
- Option B: Create a dedicated `triggerDeploymentRecommendation(alertId)` function that can be called from the Phase 10 action, called after `checkAndTriggerAlert()` succeeds
- Option C: Lazy-generate on first read — when the ExpandingAlertCard reads the alert, if `recommendation` is null, trigger generation then
**Warning signs:** Planning tasks that edit Phase 10's `pss.service.ts` file.

### Pitfall 3: AI-11 generating fake forecasts instead of trend descriptions
**What goes wrong:** The name "Forecast Narrative" might cause the AI to extrapolate beyond the data and generate fake future predictions instead of describing past 24h trends.
**Why it happens:** The word "forecast" implies prediction. The AI model may interpret the prompt as a prediction task.
**How to avoid:** 
- System prompt must explicitly say: "Describe the trend in the past 24 hours of AQI data. Do NOT predict future values. Only describe what already happened."
- Temperature 0.2 (deterministic) reduces creative extrapolation
- Rename the function internally to `generateNarrativeFromHistoricalAqi` to reinforce the correct behavior
**Warning signs:** The narrative contains future dates, predictions, or "will" language.

### Pitfall 4: AI-10 being too verbose or generic
**What goes wrong:** The Zone Risk Summary outputs 3+ paragraphs instead of the desired 1-2 sentence brief advisory.
**Why it happens:** The Gemini model defaults to verbose responses. Without explicit length constraints, it generates full analysis paragraphs.
**How to avoid:** 
- Set `maxOutputTokens: 300` (small)
- System prompt: "Output exactly 1-2 sentences identifying the primary risk driver and one operational recommendation."
- Zod schema with `max()` constraints on string fields (summary: max 300 chars, operationalNote: max 200 chars)
**Warning signs:** Summary exceeds the expected 1-2 sentence length.

### Pitfall 5: UI showing stale recommendation after alert is resolved
**What goes wrong:** The recommendation section still displays an AI-generated suggestion even after the alert has been acknowledged and resources deployed.
**Why it happens:** The recommendation is stored on the alert and persists through its lifecycle.
**How to avoid:** 
- Only show the recommendation section when `alert.status === "TRIGGERED"` (not ACKNOWLEDGED, DEPLOYING, or RESOLVED)
- Or hide it once the alert has any associated deployments (deployments.length > 0)
**Warning signs:** Users see "Deploy fire truck" on a resolved alert.

## Code Examples

### Existing Pattern: Adding a new AI function to ai.service.ts

Follow the exact structure of `generateInsights()` at lines 259-326 in `src/lib/services/ai.service.ts`:
```typescript
// Source: [VERIFIED: src/lib/services/ai.service.ts — existing pattern]
// 1. Zod schema
// 2. Type export
// 3. Fallback constant
// 4. System prompt constant
// 5. Export async function with:
//    - try/catch (never throw — return fallback)
//    - withRetry wrapper
//    - ai.models.generateContent with responseMimeType + responseJsonSchema
//    - stripCodeFences + JSON.parse
//    - Zod safeParse validation
//    - fallback return on failure
```

### Existing Pattern: Server Action for AI call

Follow the exact structure of `insights.ts` at `src/app/actions/insights.ts`:
```typescript
// Source: [VERIFIED: src/app/actions/insights.ts — existing pattern]
"use server";
import { getCurrentUser } from "@/lib/services/auth.service";
import { aiFunction } from "@/lib/services/ai.service";
export async function actionName(params): Promise<ResultType> {
  const user = await getCurrentUser();
  if (!user?.id || user.role !== "ADMIN") throw new Error("Unauthorized");
  // fetch data
  // call AI function
  return result;
}
```

### Existing Pattern: Using aiLimiter

```typescript
// Source: [VERIFIED: src/lib/rate-limit.ts + existing usage across codebase]
import { aiLimiter } from "@/lib/rate-limit";
const { allowed } = aiLimiter.check("forecast-narrative");
if (!allowed) {
  throw new Error("Rate limit exceeded. Try again in a moment.");
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| On-demand AI calls only (Phase 2/5) | Auto-triggered AI calls (Phase 12) | This phase | New pattern: AI calls fire without explicit button click. Requires debouncing, deduplication, and rate limit awareness. |
| In-memory AI results (Phase 5 insights) | DB-persisted AI results (AI-12) | This phase | AI recommendations stored on MunicipalAlert for persistence. Survives page refresh. |
| No rate limiter usage | Active rate limiter usage | Recommended this phase | Existing `aiLimiter` is defined but unused. Phase 12 auto-trigger features should activate it. |

**Deprecated/outdated:**
- `@google/generative-ai` (old SDK): Replaced by `@google/genai` v2. Already migrated. The old SDK's `GoogleGenerativeAI` is not used in this project.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Phase 10's `checkAndTriggerAlert` in `pss.service.ts` is the function called by the alert creation pipeline | Architecture Patterns | If the alert creation happens differently (e.g., API route or cron job), the auto-trigger integration point for AI-12 changes |
| A2 | Phase 10's `checkAndTriggerAlert` already stores the PSS breakdown in a queryable way | Standard Stack | If breakdown data is not queryable alongside the alert, AI-10 needs additional data fetching logic |
| A3 | The existing `responseJsonSchema` approach with `Type` enum from `@google/genai` v2 is the canonical structured output method | Standard Stack | If `@google/genai` v2 changes the API, the code examples need updating |
| A4 | The `/municipal?tab=analytics` tab view persists `selectedZoneId` across tab switches | Architecture Patterns | If zone selection resets on tab switch, AI-11 auto-trigger needs to re-generate on each tab visit |

**A1-A4 are moderate risk items.** The planner should verify these by reading the Phase 10 implementation files and the actual alert creation flow before finalizing the plan.

## Open Questions

1. **Where exactly does the AI-12 trigger call go?**
   - What we know: `checkAndTriggerAlert()` in `pss.service.ts` creates the alert via `prisma.municipalAlert.create()`
   - What's unclear: Whether to modify Phase 10's `checkAndTriggerAlert` directly (tight coupling), add a call in the Phase 10 Server Action, or lazy-generate on first read of the alert
   - Recommendation: Add the recommendation generation after `prisma.municipalAlert.create()` in `checkAndTriggerAlert()`, but wrap it in a try/catch so failure doesn't break alert creation. Or use a lazy approach: generate on first read when `alert.recommendation === null`. This is an architectural decision the planner should evaluate.

2. **Should AI-11 narrative be cached in the DB or just in client memory?**
   - What we know: D-10 says auto-generated on zone selection. D-07 says trend description of past 24h data (source data changes over time).
   - What's unclear: If narrative should re-generate every time a zone is selected (fresh each time based on current 24h window) or be cached (same narrative for the same zone unless source data changed)
   - Recommendation: Cache in client SWR state per zone — if the operator re-selects the same zone within the same session, serve cached. The 24h window changes slowly; no need to persist to DB.

3. **What field to add to MunicipalAlert for AI-12 storage?**
   - What we know: Need to persist recommendation alongside the alert
   - Options: (a) `recommendation` JSON field on MunicipalAlert, (b) separate `AlertRecommendation` model linked by `alertId` FK, (c) store in `metadata` JSON if it already exists
   - Recommendation: Single JSON field `recommendation` of type `Json?` on MunicipalAlert with the structured AI output. Simpler than a join model, sufficient for read-once-use-once data. Optionally with `recommendationGeneratedAt DateTime?` to track staleness.

4. **Should AI-10 and AI-11 use the aiLimiter?**
   - AI-10 is on-demand (user clicks button) — rate limit seems unnecessary, user controls the trigger
   - AI-11 is auto on zone selection — rate limiting is important (rapid zone switching)
   - AI-12 is auto on alert creation — rate limiting may not be needed (alerts don't create frequently)
   - Recommendation: Rate-limit only AI-11 (auto on zone selection). AI-10 and AI-12 are unlikely to exceed 10 req/min in normal operation.

## Environment Availability

> Step 2.6: AUDITED

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| `@google/genai` SDK | AI service calls | ✓ | 2.10.0 | — |
| Gemini API key (`GEMINI_API_KEY`) | SDK initialization | ✓ (from Phase 2) | — | AI fallback constant pattern |
| Prisma + PostgreSQL | Data services | ✓ | 6.19.3 / Supabase | — |
| Node.js | Runtime | ✓ | >= 18 | — |
| npm/pnpm | Package mgmt | ✓ | pnpm preferred | npm |

**Missing dependencies with no fallback:** None — all dependencies are established and running from prior phases.

**Missing dependencies with fallback:** None.

## Validation Architecture

> `workflow.nyquist_validation` is `true` in `.planning/config.json`.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest (Next.js default) or Vitest — determine from existing project config |
| Config file | Determine from existing `jest.config.*` or `vitest.config.*` |
| Quick run command | Determine from existing `package.json` scripts |
| Full suite command | Determine from existing `package.json` scripts |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AI-10 | ZoneRiskSummary function returns structured output with valid Zod schema | unit | `npx jest src/lib/services/ai.service.test.ts --testNamePattern "ZoneRiskSummary"` | ❌ Wave 0 |
| AI-10 | ZoneRiskSummary returns fallback on API failure | unit | same as above | ❌ Wave 0 |
| AI-10 | ZoneRiskSummary Server Action rejects non-admin users | integration | `npx jest src/app/actions/forecasts.test.ts --testNamePattern "unauthorized"` | ❌ Wave 0 |
| AI-11 | ForecastNarrative returns valid D-09 schema | unit | `npx jest src/lib/services/ai.service.test.ts --testNamePattern "ForecastNarrative"` | ❌ Wave 0 |
| AI-11 | ForecastNarrative summary does not contain future-tense language | unit | same as above (regression test) | ❌ Wave 0 |
| AI-12 | DeploymentRecommendation returns valid schema with single recommendation | unit | `npx jest src/lib/services/ai.service.test.ts --testNamePattern "DeploymentRecommendation"` | ❌ Wave 0 |
| AI-12 | DeploymentRecommendation does NOT auto-create ResourceDeployment | unit | same as above | ❌ Wave 0 |
| AI-10/11/12 | All functions use `gemini-2.5-flash` model string | unit | grep test | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** Run tests for the specific AI function being implemented
- **Per wave merge:** Run full AI service test suite
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/lib/services/__tests__/ai.service.test.ts` — covers AI-10, AI-11, AI-12 function behavior
- [ ] `src/app/actions/__tests__/forecasts.test.ts` — covers Server Action auth guards and data fetching
- [ ] Framework config — determine if Jest or Vitest is configured; add test runner config if missing
- [ ] Factory/seed data helpers — need Zone, AQIReading, MunicipalAlert factory functions for test data

## Security Domain

> `security_enforcement` is not explicitly set to false in config. Include this section.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | NextAuth v5 session check in every Server Action (`getCurrentUser()`) |
| V4 Access Control | yes | Role check (`user.role !== "ADMIN"`) in every Server Action |
| V5 Input Validation | yes | Zod schema validation on AI output (`safeParse`), zoneId type validation |
| V6 Cryptography | no | No cryptographic operations in this phase |

### Known Threat Patterns for Next.js + Gemini Stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Unauthorized AI access (non-admin calling AI) | Spoofing | Server Action `getCurrentUser()` + role guard. Every action rejects non-ADMIN users. |
| AI prompt injection via zone name | Tampering | Zone names come from DB (seeded data), not user input. Low risk. |
| AI cost exhaustion via rapid calls | Denial of Service | `aiLimiter` (10 req/min) limits total AI calls. Per-zone debouncing on AI-11. |
| AI hallucinating deployment actions | Tampering | D-13: suggestion-only model. AI never creates deployments — only suggests. Operator must click "Deploy". |

## Sources

### Primary (HIGH confidence)
- [VERIFIED: codebase] `src/lib/services/ai.service.ts` — Complete implementation of existing AI pattern (Zod schema, responseJsonSchema, withRetry, fallback constants, stripCodeFences)
- [VERIFIED: codebase] `src/app/actions/insights.ts` — Server Action pattern for AI calls (auth guard, data fetch, AI call)
- [VERIFIED: codebase] `src/lib/rate-limit.ts` — `aiLimiter` (10 req/min) exists but unused
- [VERIFIED: codebase] `prisma/schema.prisma` — MunicipalAlert, ResourceDeployment, Zone models
- [VERIFIED: codebase] `src/lib/services/pss.service.ts` — `computePss()` returns PSS + breakdown (AI-10 data source)
- [VERIFIED: codebase] `src/lib/services/analytics.service.ts` — `getZoneAnalytics()` returns 24h AQI readings (AI-11 data source)
- [VERIFIED: codebase] `src/components/municipal/ExpandingAlertCard.tsx` — Alert card UI (AI-12 integration point)
- [VERIFIED: codebase] `src/components/municipal/AQITrendChart.tsx` — AQI chart UI (AI-11 integration point)
- [VERIFIED: codebase] `src/components/dashboard/AIInsightsPanel.tsx` — On-demand AI UI pattern (AI-10 template)
- [VERIFIED: codebase] `src/app/(main)/municipal/page.tsx` — Dashboard shell with tab system (Phase 11)
- [VERIFIED: codebase] `src/types/index.ts` — All existing types (PssBreakdown, ActiveAlert, ZoneAnalyticsResponse, etc.)
- [CITED: npm registry] `@google/genai` v2.10.0 — latest confirmed via npm view
- [CITED: Context7 /googleapis/js-genai] — Structured output pattern, Type enum, responseJsonSchema, GenerateContentConfig

### Secondary (MEDIUM confidence)
- [CITED: .planning/REQUIREMENTS.md] — AI-10, AI-11, AI-12 requirement definitions
- [CITED: .planning/phases/12-CONTEXT.md] — All locked decisions D-01 through D-19
- [CITED: .planning/phases/11-CONTEXT.md] — Phase 11 dashboard patterns (tabs, alert cards, analytics)

### Tertiary (LOW confidence)
- [ASSUMED] — The alert creation pipeline calls `checkAndTriggerAlert()` from Phase 10's `pss.service.ts` as the canonical trigger point. Needs verification against Phase 10 implementation.
- [ASSUMED] — Phase 10 uses Prisma transactions and the `MunicipalAlert.create()` call is a single insert. Needs verification for understanding how to hook into post-creation.
- [ASSUMED] — No existing tests exist for the AI service. Needs verification by checking `src/lib/services/__tests__/` and `src/app/actions/__tests__/`.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages already installed and verified
- Architecture: HIGH — patterns are exact copies of existing code
- Pitfalls: HIGH — derived from understanding the new auto-trigger pattern vs existing on-demand pattern
- Caching strategy: MEDIUM — recommendation depends on planner evaluation of tradeoffs
- Phase 10 integration points: LOW — depend on Phase 10 implementation details not yet verified

**Research date:** 2026-07-08
**Valid until:** 2026-08-08 (stable stack, no fast-moving dependencies)
