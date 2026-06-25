# State: Amend

## Project Reference

See: .planning/PROJECT.md (updated 2026-06-25)

**Core value:** The living city heatmap — every report heats the map, every resolution cools it.
**Current focus:** Phase 1 — Foundation + Map Core

## Current Phase

**Phase:** 1 — Foundation + Map Core
**Status:** Not Started
**Goal:** Set up auth, database schema, and render the living heatmap.

## Progress

| Phase | Status | Started | Completed |
|-------|--------|---------|-----------|
| 1. Foundation + Map Core | Not Started | — | — |
| 2. AI + Issue Reporting | Not Started | — | — |
| 3. Verification + Status Lifecycle | Not Started | — | — |
| 4. SLA + Gamification | Not Started | — | — |
| 5. Dashboards + AI Features | Not Started | — | — |
| 6. Polish + Deploy | Not Started | — | — |

## Decisions Log

| Date | Decision | Context |
|------|----------|---------|
| 2026-06-25 | Use deck.gl HeatmapLayer (not native Google Maps heatmap) | Native heatmap deprecated May 2025, removal May 2026 |
| 2026-06-25 | Store lat/lng as separate Float columns (no PostGIS) | Prisma lacks native PostGIS support; Haversine in raw SQL sufficient |
| 2026-06-25 | Use @google/genai (not @google/generative-ai) | Old SDK EOLs Aug 2025; new unified SDK |

## Blockers

None.

## Notes

- Hackathon timeline: ~5 days. Day 5 is polish only.
- Pre-seed demo data to avoid depending on live Gemini API during demo.
- Test deck.gl heatmap on real Android devices early.

---
*Last updated: 2026-06-25 after initialization*
