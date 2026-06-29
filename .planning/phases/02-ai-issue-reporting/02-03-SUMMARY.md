---
plan: 02-03
phase: 02-ai-issue-reporting
status: complete
completed: 2026-06-29
---

# Plan 02-03: Issue Service + Nearby API + Server Action — Summary

## What was built

- **`src/lib/services/issue.service.ts`** extended with `createIssue()` and `findNearbyIssues()`
  - `createIssue()`: resolves category name → ID, maps severity string → Int (Low=1, Medium=2, High=3), creates issue with `status: "REPORTED"`, returns `IssueWithCategory`
  - `findNearbyIssues()`: bounding box pre-filter → Haversine distance filter → same-category sort (D-16), limit 20
- **`src/app/api/issues/nearby/route.ts`**: GET endpoint parsing `lat`, `lng`, `radius` (default 100), `categoryId` params; 400 on invalid coords, 500 on error
- **`src/app/actions/issues.ts`**: `createIssue` Server Action wrapping service; `revalidatePath("/")` on success; returns `{ success, issue?, error? }`

## Self-Check: PASSED

- `tsc --noEmit` exits 0
- `createIssue` in issue.service.ts: ✓
- `findNearbyIssues` in issue.service.ts: ✓
- `haversineDistance` import from `@/lib/geo`: ✓
- `status: "REPORTED"` for new issues: ✓
- Server Action file has `"use server"` at top: ✓
- `revalidatePath("/")` in Server Action: ✓
