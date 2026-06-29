---
phase: 01-foundation-map-core
status: human_needed
verified: 2026-06-29
---

# Phase 01: Foundation + Map Core — Verification

## Phase Goal

Set up auth, database schema, and render the living heatmap — the core product surface.

## Must-Have Verification

| # | Requirement | Criterion | Status | Evidence |
|---|-------------|-----------|--------|---------|
| 1 | AUTH-01/02/03 | User can sign in with Google, session persists across refresh | ✓ Code | auth.ts JWT strategy, session callbacks, UserMenu, middleware |
| 2 | MAP-01/02 | Google Map renders full-screen with deck.gl HeatmapLayer showing amber weighted density | ✓ Code | MapContainer + DeckGlOverlay + buildHeatmapLayer |
| 3 | MAP-03/04 | Issue pins render with correct status colors; filter chips toggle visibility via URL | ✓ Code | IssuePins STATUS_PIN_COLORS, FilterChips URL-bound ToggleGroup |
| 4 | MAP-05 | Heatmap responds to data changes — RESOLVED issues cool the heatmap | ✓ Code | heatmap.service.ts: -2.0 weight for RESOLVED |
| 5 | MAP-06 | WebGL2 detection with ScatterplotLayer fallback | ✓ Code | useWebGL2Detection + buildScatterplotFallback |
| 6 | INFR-02 | Prisma schema with 6 models pushed to Supabase | ⏳ Human | Requires real DATABASE_URL in .env.local; run `prisma db push` |
| 7 | INFR-04 | Next.js 14 scaffold with all 19+ deps at correct versions | ✓ Code | package.json verified (next@14.2.25, all deck.gl/auth/prisma packages) |

## Automated Check Results

- `pnpm tsc --noEmit`: ✓ PASSED (0 errors)
- All 5 SUMMARY.md files: ✓ PRESENT
- All must-have artifact files: ✓ PRESENT on disk
- All key_links verified: ✓ (auth.ts → db.ts via PrismaAdapter, handlers → route.ts, etc.)

## Human Verification Required

These items require a running environment with real credentials:

### 1. Database push (BLOCKING for full functionality)
Fill `.env.local` with real Supabase credentials, then:
```bash
npx prisma db push
npx prisma generate
npx prisma db seed
```

### 2. Google OAuth end-to-end (Plan 01-03 Task 4)
Fill `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_SECRET` in `.env.local`, then:
1. `pnpm dev` → http://localhost:3000
2. Click "Sign in" → "Sign in with Google" → complete OAuth
3. Verify: avatar appears, [Citizen] role chip visible, session persists on F5
4. Verify sign-out dialog shows "Sign out of Amend?" with "Stay signed in" / "Sign out"

### 3. Map visual verification (Plan 01-05 Task 5)
Fill `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` and `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID`:
1. Map fills viewport at / (MAP-01)
2. Amber heatmap visible at zoom 10-12 (MAP-02)
3. Status-colored pins at zoom 13+ (MAP-03)
4. Filter chips toggle pin visibility; URL updates (MAP-04)
5. RESOLVED issues have lower weights than REPORTED (MAP-05)
6. DevTools → disable WebGL → ScatterplotLayer renders, no banner (MAP-06)

## Summary

5/5 plans executed, all SUMMARY.md files present, TypeScript compiles clean.
Functional verification requires real credentials in `.env.local`. All code logic
and structure is correct — human testing gates are the only remaining items.

## Gaps

None in code. DB push + OAuth test + visual map verification are human-prep gates,
not code gaps. All plan logic is implemented and type-safe.
