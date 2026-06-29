---
phase: 04-sla-gamification
status: human_needed
verified: 2026-06-29
---

# Phase 04: SLA + Gamification — Verification

## Phase Goal

Add time pressure via SLA breach detection and engagement via XP, badges, and leaderboard.

## Must-Have Verification

| # | Req | Criterion | Status | Evidence |
|---|-----|-----------|--------|---------|
| 1 | SLA-01 | slaDeadline set on issue creation from SLA_CONFIG | ✓ Code | createIssue uses computeSlaDeadline(severityNum) |
| 2 | SLA-02 | Overdue issues appear red on map + hotter heatmap | ✓ Code | IssuePins.isOverdue(), OverdueBadge, heatmap +1.0 overdueWeight |
| 3 | SLA-03 | SLA resets on reopen to NOW() + SLA_CONFIG | ✓ Code | reopenIssue computes new slaDeadline in $transaction |
| 4 | GAME-01 | XP awarded: report=+10, upvote=+5, verifiedBonus=+20, resolve=+30 | ✓ Code | gamification.service awardXPInTx in all service calls |
| 5 | GAME-02 | XP written to XPHistory atomically with each action | ✓ Code | awardXPInTx inside $transaction everywhere |
| 6 | GAME-03 | Badge awarded on threshold (Road Watcher/Water Guardian/Community Hero/City Fixer) | ✓ Code | checkAndAwardBadgesInTx checks all 4 thresholds |
| 7 | GAME-04 | Leaderboard shows top 20 sorted by XP, period filter works | ✓ Code | GET /api/leaderboard + LeaderboardTable |
| 8 | GAME-05 | Zone filter on leaderboard | ✓ Code | getLeaderboard(period, zone) + UI Select dropdown |

## Automated

- `tsc --noEmit`: ✓ PASSED
- All 4 SUMMARY.md files: ✓ PRESENT

## Human Verification Required

1. **UserMenu XP**: Sign in → click avatar → verify "N XP" in amber below role chip; verify badge icons when earned
2. **"View Leaderboard"**: Click in dropdown → navigates to /leaderboard
3. **SLA overdue**: Find/create issue with past slaDeadline → pin is red → info window shows red border + "Overdue by N days" badge
4. **SLA countdown**: Issue with <24h left → amber "N hours left"; >24h → stone "N days left"
5. **XP earning**: Report issue → check /api/user/me for xp increase; upvote → +5 XP; 3rd upvote → reporter gets +20; resolve → +30
6. **Badge earning**: After 5 reports → "Road Watcher" appears; after 10 upvotes → "Water Guardian"
7. **Leaderboard**: /leaderboard shows ranked table; tabs toggle weekly/all-time; zone filter narrows results; top 3 amber circles; current user row highlighted
8. **DB push**: `prisma db push` creates XPHistory/Badge/UserBadge tables and User.xp/Issue.zone columns
