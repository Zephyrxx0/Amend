---
phase: 02-ai-issue-reporting
status: human_needed
verified: 2026-06-29
---

# Phase 02: AI + Issue Reporting — Verification

## Phase Goal

Enable zero-friction issue reporting — snap a photo, AI handles categorization, pin appears on map.

## Must-Have Verification

| # | Requirement | Criterion | Status | Evidence |
|---|-------------|-----------|--------|---------|
| 1 | REPT-01/02 | User can upload/capture photo, compressed <500KB | ✓ Code | PhotoStep: browser-image-compression 0.5MB/1920px |
| 2 | AI-01/02 | Gemini Flash categorizes photo → structured JSON with category/severity/description | ✓ Code | ai.service.ts: responseJsonSchema, Zod safeParse |
| 3 | AI-03 | Rate-limited AI requests retry with exponential backoff | ✓ Code | withRetry() 2^attempt * 1000 + jitter, max 3 retries |
| 4 | REPT-03/04 | AI failure is silent — FALLBACK_RESULT with empty defaults | ✓ Code | FALLBACK_RESULT returned on any error/validation failure |
| 5 | REPT-05 | 3-step bottom sheet: Photo → Review → Confirm with progress dots | ✓ Code | ReportFlow.tsx state machine + ProgressDots |
| 6 | REPT-06 | Photos stored in Supabase Storage, public URL returned | ✓ Code | storage.service.ts: issue-photos bucket + getPublicUrl |
| 7 | REPT-07 | Nearby issues within 100m queryable, sorted same-category first | ✓ Code | findNearbyIssues() bounding box + Haversine + sort |
| 8 | INFR-03 | Gemini API key server-only (never client-exposed) | ✓ Code | "use server" on ai.service.ts + env.ts server block |

## Automated Check Results

- `tsc --noEmit`: ✓ PASSED (0 errors)
- All 5 SUMMARY.md files: ✓ PRESENT
- All key artifact files: ✓ PRESENT on disk

## Human Verification Required

These items require a running environment:

### 1. Required credentials in `.env.local`

```
GEMINI_API_KEY=<from https://aistudio.google.com/apikey>
```
Also needs Phase 1 credentials (DATABASE_URL, AUTH_*, NEXT_PUBLIC_GOOGLE_MAPS_API_KEY).

### 2. Supabase bucket

Create bucket named `issue-photos` with "Public bucket: ON" in Supabase Dashboard → Storage.

### 3. End-to-end report flow (REPT-01 through REPT-07)

1. `pnpm dev` → map loads with amber FAB at bottom-right
2. Sign in with Google → avatar appears
3. Tap "Report issue" → bottom sheet slides up with Progress Dots
4. **Photo step:** take/select photo → "Optimizing..." → photo preview + "Next"
5. **Review step:** scanning overlay sweeps photo → skeleton placeholders → AI result fills in category/severity/description → "Skip AI & fill manually" appears after 2s
6. **Confirm step:** nearby issues list loads → "Submit report" → success → sheet closes → map pans to new pin → pin appears on map

### 4. Test runner

```bash
pnpm test  # should exit 0 (no test files yet, but vitest is configured)
```
