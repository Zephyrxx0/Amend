# Phase 8 Research: Data Pipeline & Sensor Integration

## 1. Current State & Codebase Analogies
- **Database:** Prisma with PostgreSQL on Supabase.
- **Zone Data:** The current schema defines `zone String?` on the `Issue` model (a string representing Mumbai neighborhoods). However, there is no separate `Zone` table in the database.
- **Background Jobs:** Next.js API routes triggered via Vercel Cron is the standard approach for Vercel deployments.

## 2. Requirements & Context
- **Google AQI:** Fetch real-time AQI per zone, cache for 30m.
- **NASA FIRMS:** Fetch fire/hotspot detections every 3h.
- **Storage:** Use PostgreSQL via Prisma (no Redis).
- **Zone Mapping:** Predefined center-points with a radius (matching Haversine SQL pattern).
- **Error Handling:** Stale data with a "last updated" timestamp.
- **Rate Limiting:** Exponential backoff.

## 3. Findings & Required Additions
To implement Phase 8 properly, we need to:
1. **Schema Additions:**
   - Create a `Zone` model in Prisma with `id`, `name` (unique string), `lat`, `lng`, `radius` (for the predefined center-points and mapping).
   - Create models for caching external data:
     - `AirQualityReading` (linked to `Zone`, with AQI, timestamp).
     - `FireHotspot` (linked to `Zone` or standalone with lat/lng, timestamp).
2. **Data Pipeline:**
   - Set up API routes (e.g. `/api/cron/fetch-aqi` and `/api/cron/fetch-firms`).
   - Secure the cron endpoints using Vercel's `CRON_SECRET`.
   - Use `node-fetch` or native `fetch` with an exponential backoff wrapper.
3. **Data Service:**
   - Create `src/lib/services/sensor.service.ts` to manage the fetching, storing, and stale-fallback logic.

## 4. Risks & Considerations
- **Prisma Schema Push:** Modifying the schema means we MUST include a schema push step.
- **Vercel Cron configuration:** Needs a `vercel.json` file in the root to define the schedule.
