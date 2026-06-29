---
plan: 03-05
phase: 03-verification-status-lifecycle
status: complete
completed: 2026-06-29
---

# Plan 03-05: Phase 3 UI — Summary

## What was built

- **`src/components/map/InfoWindowActions.tsx`** — role-aware button matrix for all 5 statuses × 4 roles: unauthenticated ("Sign in to verify"), REPORTED (Upvote/Upvoted✓/proximity error/admin Verify), VERIFIED (Claim → inline confirmation), IN_PROGRESS (Resolve + Unclaim → inline destructive), RESOLVED (Reopen → inline destructive). Sonner toasts on all guard errors.
- **`src/components/map/AccuracyMiniMap.tsx`** — compact Google Map with draggable `AdvancedMarker` pin for GPS accuracy correction (VERF-03). `gestureHandling="none"`, onDragEnd captures corrected position.
- **`src/components/map/ResolveSheet.tsx`** — 2-step Sheet: Step 0 (photo capture + `browser-image-compression`), Step 1 (side-by-side Before/After + `comparePhotos` AI badge + "Confirm resolve"). Always enabled (D-09 advisory). `uploadResolutionPhoto` + `resolveAction` on submit. Discard dialog.
- **`src/components/map/IssuePins.tsx`** — refactored: uses `useGeolocation()`, computes proximity when issue selected, shows `AccuracyMiniMap` when accuracy >500m, renders `InfoWindowActions` with `_userProximity`, upvote count display (including "3/3 ✓ · Verified!" for VERIFIED)
- **`src/hooks/useIssues.ts`** — updated to return `IssueWithUpvotes[]`; added `useIssueMutations()` with `optimisticUpvote` + `rollbackOnError: true`
- **`src/components/map/MapContainer.tsx`** — `ResolveSheet` state management, `handleResolveOpen` callback chain, `handleResolved` mutates SWR cache

## Self-Check: PASSED

- `tsc --noEmit` exits 0
- `InfoWindowActions` export: ✓
- `AccuracyMiniMap` export: ✓
- `ResolveSheet` export: ✓
- `useIssueMutations` export: ✓
- ResolveSheet in MapContainer: ✓

## Human verification pending (Task 4 checkpoint)

Requires real credentials + real data. 13-step checklist in Plan 03-05 Task 4.
