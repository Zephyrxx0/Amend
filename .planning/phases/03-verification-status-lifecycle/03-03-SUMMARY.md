---
plan: 03-03
phase: 03-verification-status-lifecycle
status: complete
completed: 2026-06-29
---

# Plan 03-03: Status Service + Server Actions — Summary

## What was built

- **`src/lib/services/status.service.ts`**:
  - `VALID_TRANSITIONS` map + `canTransition()` — covers all 5 valid paths (including unclaim VERIFIED and reopen VERIFIED per ADR-0002)
  - `guardClaim/Resolve/Unclaim/Reopen` — role + status + ownership checks returning `GuardError | null`
  - `claimIssue()` — `$transaction`: update→IN_PROGRESS + claimedById/claimedAt + StatusHistory
  - `resolveIssue()` — fetches before/after photos, calls `comparePhotos` (advisory, non-blocking), `$transaction`: update→RESOLVED + StatusHistory with `aiResult` metadata
  - `unclaimIssue()` — `$transaction`: clears claimedById/claimedAt, reverts→VERIFIED
  - `reopenIssue()` — `$transaction`: clears all claim/resolve fields, reverts→VERIFIED per ADR-0002
  - `adminVerify()` — `$transaction`: REPORTED→VERIFIED with `trigger: "admin_verification"` metadata
- **`src/app/actions/status.ts`**: `claimAction`, `resolveAction` (PHOTO_REQUIRED guard), `unclaimAction`, `reopenAction`, `adminVerifyAction` (ADMIN role check) — all with auth + revalidatePath

## Self-Check: PASSED

- `tsc --noEmit` exits 0
- `canTransition` covers 5 valid transitions: ✓
- All guards return `null` on success (no error): ✓
- `$transaction` in all mutations: ✓
- StatusHistory created for every transition: ✓
- `"use server"` in status.ts: ✓
- 5 exported actions: ✓
