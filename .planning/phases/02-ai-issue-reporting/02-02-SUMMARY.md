---
plan: 02-02
phase: 02-ai-issue-reporting
status: complete
completed: 2026-06-29
---

# Plan 02-02: AI + Storage Services — Summary

## What was built

- **`src/lib/services/ai.service.ts`**: `categorizePhoto()` calls Gemini 2.5 Flash with `responseJsonSchema` (6-category + 3-severity + description), `AIResultSchema` Zod validation with `safeParse`, `FALLBACK_RESULT` for silent degradation (D-08), `withRetry()` exponential backoff (AI-03), markdown fence stripping (Pitfall #1)
- **`src/lib/services/storage.service.ts`**: `uploadPhoto()` converts base64 → Buffer → Supabase `issue-photos` bucket, returns public URL. `getSignedUploadUrl()` for direct client upload pattern.
- **`src/types/index.ts`**: Added `Issue.severity: number`, `SeverityLevel`, `CreateIssueInput`, `NearbyIssue` (extends IssueWithCategory + distance)

## Self-Check: PASSED

- `tsc --noEmit` exits 0
- `categorizePhoto` exports: ✓ (ai.service.ts)
- `AIResultSchema`, `FALLBACK_RESULT`, `SeverityLevel` exports: ✓
- `uploadPhoto`, `getSignedUploadUrl` exports: ✓
- `CreateIssueInput`, `NearbyIssue` in types/index.ts: ✓
- Both services marked `"use server"` (T-02-04/T-02-07)

## Key files created

- `src/lib/services/ai.service.ts`
- `src/lib/services/storage.service.ts`
- `src/types/index.ts` (updated)
