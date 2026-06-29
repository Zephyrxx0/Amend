---
plan: 01-02
phase: 01-foundation-map-core
status: complete
completed: 2026-06-29
---

# Plan 01-02: Database Foundation — Summary

## What was built

- **`prisma/schema.prisma`** — 6 models (User, Account, Session, VerificationToken, Category, Issue) with Role + IssueStatus enums. OVERDUE is computed per ADR-0001 (not a stored status). Float lat/lng (no PostGIS). Indexes on categoryId, status, createdAt.
- **`src/lib/db.ts`** — PrismaClient singleton via `globalThis` pattern; prevents hot-reload connection leaks in Next.js dev
- **`src/types/index.ts`** — Issue, Category, WeightedPoint, IssueWithCategory interfaces; re-exports Prisma enums
- **`src/types/next-auth.d.ts`** — NextAuth module augmentation: `session.user.role: Role`, JWT with `uid` + `role`
- **`src/lib/constants.ts`** — CATEGORIES (6), STATUS_PIN_COLORS (REPORTED/VERIFIED/IN_PROGRESS/RESOLVED/OVERDUE), MUMBAI_CENTER (19.076, 72.877)
- **`src/lib/geo.ts`** — `haversineDistance` Haversine formula (meters)
- **`src/app/layout.tsx`** — Root layout: Inter variable font (`--font-inter`), SessionProvider wrapper, `bg-stone-50 text-stone-950` per D-16

## Self-Check: PASSED

- `pnpm prisma validate` passes (with real env vars)
- `pnpm tsc --noEmit` exits 0 — all Prisma types resolve after `prisma generate`
- Prisma client generated successfully with `prisma generate`

## Blocking item

`prisma db push` pending — requires real `DATABASE_URL` and `DIRECT_URL` in `.env.local`. Fill `.env.local` with real Supabase credentials and run:
```
npx prisma db push
npx prisma generate
```

## Key files created

- `prisma/schema.prisma`
- `src/lib/db.ts`
- `src/lib/constants.ts`
- `src/lib/geo.ts`
- `src/types/index.ts`
- `src/types/next-auth.d.ts`
- `src/app/layout.tsx` (rewritten)
