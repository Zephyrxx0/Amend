---
plan: 04-04
phase: 04-sla-gamification
status: complete
completed: 2026-06-29
---

# Plan 04-04: Phase 4 UI — Summary

## What was built

- **shadcn `table` + `tabs`** installed
- **`src/components/gamification/BadgeIcon.tsx`**: maps icon name → lucide icon (Eye/Droplets/Heart/Wrench), `text-amber-600`, `title` tooltip
- **`src/components/map/OverdueBadge.tsx`**: red pill "Overdue by N days" (Clock icon, bg-red-50 border-red-200), amber countdown <24h, stone countdown before deadline
- **`src/components/gamification/LeaderboardTable.tsx`**: amber rank circles for top 3, stone for 4+; Avatar+name, XP right-aligned, BadgeIcons inline; 20 skeleton rows loading, error + retry, empty state
- **`src/app/(main)/leaderboard/page.tsx`**: Tabs (This Week/All Time) + Select (All Zones + MUMBAI_ZONES), SWR fetch, current user row highlighted amber-50/amber-400
- **`src/components/UserMenu.tsx`**: SWR `/api/user/me`, XP display (`text-amber-600 font-medium` when >0, `text-stone-500` when 0), BadgeIcon row, "View Leaderboard" menu item
- **`src/components/map/IssuePins.tsx`**: `OverdueBadge` in InfoWindow, `border-l-2 border-red-500` when overdue

## Self-Check: PASSED

- `tsc --noEmit` exits 0
- All new component files created: ✓
- shadcn table + tabs installed: ✓

## Human verification pending (Task 4 checkpoint)

1. UserMenu shows XP + badge icons for signed-in user
2. InfoWindow shows overdue badge/countdown with red-left-border
3. /leaderboard page: filter tabs, zone dropdown, ranked table with correct colors
