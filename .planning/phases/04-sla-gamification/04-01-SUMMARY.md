---
plan: 04-01
phase: 04-sla-gamification
status: complete
completed: 2026-06-29
---

# Plan 04-01: Schema Foundation — Summary

## What was built

- **`prisma/schema.prisma`**: `XPHistory` (userId, amount, source, issueId?, @@index([userId,createdAt]), @@index([issueId])), `Badge` (name @unique, pool, threshold, icon), `UserBadge` (@@unique([userId,badgeId])), `User.xp Int @default(0)`, `Issue.zone String?`
- **`src/lib/constants.ts`**: `SLA_CONFIG {1:96,2:72,3:48}`, `computeSlaDeadline(severity,createdAt?)`, `BADGE_DEFINITIONS` (4 badges: Road Watcher/Water Guardian/Community Hero/City Fixer), `MUMBAI_ZONES` (8 neighborhoods)
- **`src/types/index.ts`**: `XPHistoryEntry`, `BadgeDef`, `UserBadgeEntry`, `LeaderboardEntry`, `Issue.zone` added

## Self-Check: PASSED

- `prisma validate` exits 0: ✓
- `tsc --noEmit` exits 0: ✓

## Blocking: `prisma db push`

Requires real DATABASE_URL/DIRECT_URL in `.env.local`:
```bash
npx prisma db push
npx prisma generate
```
