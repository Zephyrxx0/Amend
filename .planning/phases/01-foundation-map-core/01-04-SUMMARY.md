---
plan: 01-04
phase: 01-foundation-map-core
status: complete
completed: 2026-06-29
---

# Plan 01-04: Data Layer & Seed — Summary

## What was built

- **`src/lib/services/heatmap.service.ts`** — `computeWeightedPoints()`: queries all issues, computes non-linear weight (base=1.0 + ageFactor 0→2.0 over 30d + overdue boost -2.0 resolved cooling, clamped [0.1, 5.0]). Returns `WeightedPoint[]` with `[lng, lat]` order for deck.gl.
- **`src/lib/services/issue.service.ts`** — `listIssues(categories?)`: Prisma `findMany` with optional category slug filter (D-17: no filter = all issues)
- **`src/app/api/heatmap/route.ts`** — GET endpoint returning `WeightedPoint[]` JSON
- **`src/app/api/issues/route.ts`** — GET endpoint with `?cats=` param parsing, splitting on comma
- **`src/hooks/useHeatmapData.ts`** — SWR hook: `refreshInterval: 30000`, `keepPreviousData: true`, `dedupingInterval: 5000`
- **`src/hooks/useIssues.ts`** — SWR hook reading `?cats=` from `useSearchParams()`. Requires Suspense boundary in parent.
- **`prisma/seed.ts`** — Idempotent seed: 6 categories, 9 users (5 CITIZEN/3 REPAIRER/1 ADMIN), ~40 issues across 8 Mumbai neighborhoods (Bandra, Andheri, Powai, Colaba, Dadar, Juhu, Worli, Vile Parle). Status mix: ~50/25/10/15 (REPORTED/VERIFIED/IN_PROGRESS/RESOLVED). Photos uploaded to Supabase Storage `seed-photos` bucket; falls back to picsum.photos placeholders if no local files.
- **`package.json`** — `prisma.seed` config pointing to `tsx prisma/seed.ts`

## Self-Check: PASSED

- `pnpm tsc --noEmit` exits 0 — all services, routes, and hooks type-check
- Services are server-only (no 'use client', no browser APIs)
- Hooks have 'use client' directive
- Weight formula clamped to [0.1, 5.0] — no negative weights or overflow

## Pending (requires real DB)

Run after `prisma db push` succeeds:
```
npx prisma db seed
```
Then verify: `GET /api/heatmap` returns non-empty `WeightedPoint[]`

## Key files created

- `src/lib/services/heatmap.service.ts`
- `src/lib/services/issue.service.ts`
- `src/app/api/heatmap/route.ts`
- `src/app/api/issues/route.ts`
- `src/hooks/useHeatmapData.ts`
- `src/hooks/useIssues.ts`
- `prisma/seed.ts`
