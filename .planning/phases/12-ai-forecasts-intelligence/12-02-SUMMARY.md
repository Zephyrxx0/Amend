---
plan: 12-02
status: complete
---

## What was built

Implemented the Server Actions layer that connects the UI to the AI service functions. Created three secure, authenticated Server Actions to handle on-demand Zone Risk Summaries, automated Forecast Narratives with rate limiting, and lazy-generation/caching for Deployment Recommendations. Updated the alert service to expose cached recommendations.

## Key files

### Created
- `src/app/actions/forecasts.ts` — Contains the 3 Server Actions (`generateZoneRiskSummaryAction`, `generateForecastNarrativeAction`, `generateDeploymentRecommendationAction`).

### Modified
- `src/lib/services/alert.service.ts` — Updated `getActiveAlerts` to explicitly select `recommendation` and `recommendationGeneratedAt` for the UI to consume.

## Technical details

- **Auth Guard:** All 3 functions enforce `getCurrentUser()` and `role === "ADMIN"` checks before doing any work, matching the D-04/D-10/D-17 specs.
- **Rate Limiting (AI-11):** Integrated `aiLimiter.check("forecast-narrative")` to gracefully degrade to a fallback narrative if the rate limit is exceeded, preventing UI crashes.
- **Lazy Caching (AI-12):** The deployment recommendation action checks the DB for an existing recommendation generated within the last 1 hour. If fresh, it returns the cached version instead of hitting Gemini again.
- **Type Safety:** Resolved all TypeScript errors related to `sensor.aqi` property mismatch and Prisma's `Prisma.DbNull` for JSON fields.

## Deviations

- Instead of relying on implicit Prisma `include` resolution for `recommendation` in the alert query, I explicitly converted the `include` block into a `select` block to map out all required fields (`id`, `zoneId`, `pssAtTrigger`, `status`, `createdAt`, `resolvedAt`, `recommendation`, `recommendationGeneratedAt`, `zone`).

## Self-Check

- [x] All tasks executed
- [x] Each task committed
- [x] No modifications to shared orchestrator artifacts
- [x] SUMMARY.md created

## Self-Check: PASSED
