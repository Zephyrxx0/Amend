---
plan: 01-03
phase: 01-foundation-map-core
status: complete
completed: 2026-06-29
---

# Plan 01-03: Google OAuth / NextAuth v5 — Summary

## What was built

- **`src/lib/auth.ts`** — NextAuth v5 config: Google provider, PrismaAdapter (JWT strategy per D-08), `jwt` callback reads role+id from DB on first sign-in, `session` callback surfaces them, `events.createUser` sets CITIZEN role (D-06)
- **`src/app/api/auth/[...nextauth]/route.ts`** — NextAuth route handler exporting `GET` + `POST`
- **`src/auth.config.ts`** — Edge-safe config (no Prisma), permissive `authorized()` callback (Phase 1)
- **`src/middleware.ts`** — Edge middleware using `authConfig`, matches all non-API/asset routes
- **`src/lib/services/auth.service.ts`** — `getCurrentUser()` + `requireRole()` server helpers
- **`src/components/RoleChip.tsx`** — Badge with `bg-amber-100 text-amber-900`, shows Citizen/Repairer/Admin labels, no click handler (D-04)
- **`src/components/UserMenu.tsx`** — 3 states: loading (Skeleton), unauthenticated ("Sign in with Google" dropdown), authenticated (avatar + name + email + RoleChip + "Sign out" with confirmation dialog). All UI-SPEC copy strings exact.

## Self-Check: PASSED

- `pnpm tsc --noEmit` exits 0
- All auth exports typed correctly (handlers, auth, signIn, signOut)
- `session.user.role` typed as `Role` (CITIZEN | REPAIRER | ADMIN) from next-auth.d.ts augmentation
- UserMenu renders correct states per shadcn base-ui API (no Radix `asChild` pattern needed)

## Human verification pending

Task 4 (checkpoint) requires real `AUTH_GOOGLE_ID` + `AUTH_GOOGLE_SECRET` + `AUTH_SECRET` in `.env.local` for end-to-end OAuth flow verification. Fill `.env.local` and test:
1. `pnpm dev` → http://localhost:3000
2. Click "Sign in" → "Sign in with Google" → complete OAuth
3. Verify avatar appears in top-right with [Citizen] chip
4. F5 → still signed in
5. Sign out → confirmation dialog with "Sign out of Amend?" → "Stay signed in" / "Sign out"

## Key files created

- `src/lib/auth.ts`
- `src/auth.config.ts`
- `src/middleware.ts`
- `src/app/api/auth/[...nextauth]/route.ts`
- `src/lib/services/auth.service.ts`
- `src/components/RoleChip.tsx`
- `src/components/UserMenu.tsx`
