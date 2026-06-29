---
plan: 04-02
phase: 04-sla-gamification
status: complete
completed: 2026-06-29
---

# Plan 04-02: Gamification Service + Service Integrations — Summary

## What was built

- **`src/lib/services/gamification.service.ts`**: `awardXPInTx` (in-tx: user.xp increment + XPHistory.create), `awardXP` (standalone wrapper), `checkAndAwardBadgesInTx` (checks 4 badge thresholds: reportCount≥5, upvoteCount≥10, xp≥50, resolveCount≥3), `getLeaderboard` (all-time Prisma / weekly `$queryRaw` with zone JOIN), `getUserProfile`, `seedBadges`, `ensureBadgesSeeded`
- **`src/lib/services/issue.service.ts`**: `createIssue` wrapped in `$transaction` + `computeSlaDeadline(severityNum)` + `awardXPInTx(+10, "REPORT")` + badge check
- **`src/lib/services/heatmap.service.ts`**: `slaDeadline` in select, `overdueWeight +1.0` when `now > slaDeadline && status !== RESOLVED` (D-04)
- **`src/lib/services/verification.service.ts`**: `upvoteIssue` awards `+5 XP (UPVOTE)` to upvoter + `+20 XP (VERIFIED_BONUS)` to reporter inside same `$transaction`
- **`src/lib/services/status.service.ts`**: `resolveIssue` `+30 XP (RESOLVE)` + badge check; `reopenIssue` resets `slaDeadline = NOW() + SLA_CONFIG[severity]` (D-03); `adminVerify` `+20 XP (VERIFIED_BONUS)` to reporter

## Self-Check: PASSED

- `tsc --noEmit` exits 0
- All XP writes are inside same `$transaction` as triggering action: ✓
