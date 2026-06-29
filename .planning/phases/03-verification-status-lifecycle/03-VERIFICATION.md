---
phase: 03-verification-status-lifecycle
status: human_needed
verified: 2026-06-29
---

# Phase 03: Verification + Status Lifecycle — Verification

## Phase Goal

Community verification chain with geofencing and full claim/resolve lifecycle with AI photo verification.

## Must-Have Verification

| # | Req | Criterion | Status | Evidence |
|---|-----|-----------|--------|---------|
| 1 | VERF-01 | User can upvote a nearby issue | ✓ Code | upvoteIssue() + upvoteAction + InfoWindowActions |
| 2 | VERF-02 | Upvote requires <500m (server Haversine) | ✓ Code | verification.service.ts haversineDistance guard |
| 3 | VERF-03 | GPS accuracy >500m triggers mini-map correction | ✓ Code | AccuracyMiniMap + IssuePins accuracy check |
| 4 | VERF-04 | 3rd upvote auto-transitions to VERIFIED | ✓ Code | $transaction with count + status update + StatusHistory |
| 5 | VERF-05 | Admin verify bypasses upvote requirement | ✓ Code | adminVerify() + adminVerifyAction + InfoWindowActions "Verify" button |
| 6 | STAT-01 | State machine: valid transitions only | ✓ Code | VALID_TRANSITIONS + canTransition() |
| 7 | STAT-02 | Only REPAIRER/ADMIN can claim VERIFIED | ✓ Code | guardClaim() role check |
| 8 | STAT-03 | Only one repairer claims (race guard) | ✓ Code | $transaction + claimedById check |
| 9 | STAT-04 | Unclaim reverts to VERIFIED | ✓ Code | unclaimIssue() clears claimedById/claimedAt |
| 10 | STAT-05 | Resolve requires photo + AI compare | ✓ Code | ResolveSheet 2-step + resolveIssue + comparePhotos |
| 11 | STAT-06 | Reopen RESOLVED → VERIFIED (ADR-0002) | ✓ Code | reopenIssue() + guardReopen |
| 12 | STAT-07 | StatusHistory recorded for every transition | ✓ Code | recordStatusHistory() in all mutations |
| 13 | AI-06 | AI compares before/after photos | ✓ Code | comparePhotos() in ResolveSheet Step 1 |

## Automated

- `tsc --noEmit`: ✓ PASSED
- All 5 SUMMARY.md files: ✓ PRESENT

## Human Verification Required

Run the 13-step checklist in Plan 03-05 Task 4:
1. Sign in as citizen + upvote nearby pin (VERF-01)
2. Override GPS to Delhi → verify proximity error (VERF-02)
3. Override accuracy to 1000m → mini-map correction (VERF-03)
4. 3 accounts upvote same issue → auto-VERIFIED badge (VERF-04)
5. Admin tap REPORTED → "Verify" button (VERF-05)
6. Repairer tap VERIFIED → "Claim this issue" (STAT-02)
7. Second repairer claim → toast "Already claimed" (STAT-03)
8. Unclaim → "Release" → VERIFIED (STAT-04)
9. Resolve → 2-step sheet → AI badge → "Confirm resolve" (STAT-05 + AI-06)
10. Reporter reopen RESOLVED → VERIFIED (STAT-06)
11. Check StatusHistory in Prisma Studio (STAT-07)
12. Sonner toasts for all guard errors
13. Mobile viewport ≥44px touch targets

**Prerequisites**: `prisma db push` with real credentials + seed data
