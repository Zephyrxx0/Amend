# Phase 7: Fix missing config, broken auth, and security issues - Context

**Gathered:** 2026-06-30
**Status:** Ready for planning

## Phase Boundary

Fix all missing/broken configuration, broken authentication, and security issues identified in the audit. The app must pass a clean production build with all env vars validated at startup, auth fully functional, middleware protecting API routes, security headers present, rate limiting in place, and input validation enforced.

## Implementation Decisions

### Config Strategy
- **D-01:** Fail-fast at startup — validate all env vars via `@t3-oss/env-nextjs` before server starts. Missing required vars crash the process immediately.
- **D-02:** All env vars are required (reversing previous optional changes): DATABASE_URL, DIRECT_URL, GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY, FIREBASE_SERVICE_ACCOUNT_KEY, RESEND_API_KEY, and all NEXT_PUBLIC_* vars.
- **D-03:** DIRECT_URL fixed with real Supabase direct connection string (port 5432, pooler bypass for migrations/push).
- **D-04:** FIREBASE_SERVICE_ACCOUNT_KEY set with real base64-encoded Firebase service account JSON. Generate/download from Firebase Console → Project Settings → Service Accounts.
- **D-05:** `RESEND_API_KEY` and `NEXT_PUBLIC_APP_URL` added to env validation schema (not currently validated).

### Auth Fix
- **D-06:** Keep Firebase auth. Use real service account key (D-04). Do NOT switch to NextAuth — stay on current Firebase + custom session cookie path.
- **D-07:** Middleware gates all `/api/*` routes. Remove the `pathname.startsWith("/api/")` whitelist in middleware. Only allow: `/api/auth/session` (POST/DELETE), `/api/heatmap` (GET), `/api/issues/nearby` (GET) without session. All others require valid session cookie.
- **D-08:** Server actions (`createIssue`, `updateIssueStatus`, etc.) must verify session inline. Extract user ID from session cookie via `getCurrentUser()`. Reject arbitrary `reporterId` from client input — use server-side identity only.
- **D-09:** Session cookie `secure` flag: always `true` (remove `NODE_ENV === "production"` conditional).
- **D-10:** Validate Firebase project ID when verifying tokens — check `decoded.aud === process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID`.
- **D-11:** Add `sameSite: "strict"` to session cookie for CSRF protection.

### DB Setup
- **D-12:** Use `prisma db push` to create all tables on Supabase (no migration files needed).
- **D-13:** Run full seed script: `pnpm prisma db seed` — populates categories + demo data for citizen, repairer, admin flows.
- **D-14:** `prisma db push` must use DIRECT_URL (port 5432), not the pooler URL. The pooler (port 6543) is for Prisma Client queries only.

### Security Hardening
- **D-15:** Add all security headers via `next.config.ts` `headers()`:
  - `Content-Security-Policy` (default-src 'self'; script-src 'self' 'unsafe-eval' maps.googleapis.com; style-src 'self' 'unsafe-inline' fonts.googleapis.com; img-src 'self' data: https:; connect-src 'self' https://*.supabase.co https://*.googleapis.com; font-src 'self' fonts.gstatic.com)
  - `Strict-Transport-Security` (max-age=31536000; includeSubDomains)
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(self), geolocation=(self), microphone=()`
- **D-16:** Add rate limiting on API routes. Use a simple in-memory rate limiter (or Vercel KV if available). Protect: `/api/heatmap` (60/min), `/api/issues` (30/min), AI endpoints (10/min), auth endpoints (20/min).
- **D-17:** Add server-side input validation:
  - File uploads: max 20MB base64 payload
  - `lat`/`lng` query params: validate bounds (-90 to 90, -180 to 180)
  - All user text inputs: sanitize (no HTML injection)
- **D-18:** Remove `eslint.ignoreDuringBuilds: true` from both `next.config.mjs` and `next.config.ts`. Fix all actual lint errors in the codebase (unused vars, missing deps).
- **D-19:** Handle `gfg-labs-0038ec9ca01b.json` — either add to .gitignore (if not already) or delete from disk. The base64-encoded version for env already suffices.
- **D-20:** `console.error` logging: sanitize error messages in production — log error type only, not full stack traces with connection strings.

## the agent's Discretion
- Choice of rate limiting library (in-memory Map vs Vercel KV vs lru-cache)
- Exact lint error fixes (unused vars, missing hook deps)
- How to structure middleware auth whitelist (config array vs inline checks)
- Exact CSP policy values (may need tuning for Google Maps/deck.gl)

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Auth & Sessions
- `src/lib/firebase-admin.ts` — Lazy-init Firebase Admin SDK (getAdminAuth pattern)
- `src/lib/auth-context.tsx` — Client-side auth context (AuthProvider, useAuth)
- `src/lib/services/auth.service.ts` — getCurrentUser, requireRole helpers
- `src/app/api/auth/session/route.ts` — POST creates session cookie, DELETE destroys it
- `src/app/api/user/sync/route.ts` — Syncs Firebase user to Prisma DB

### Config & Env
- `src/lib/env.ts` — t3-env validation schema (all vars to become required)
- `.env.example` — Reference for all expected environment variables
- `next.config.ts`, `next.config.mjs` — Remove eslint.ignoreDuringBuilds, add security headers

### Middleware & Routes
- `src/middleware.ts` — Currently whitelists /api/* — needs auth gating
- `src/app/actions/` — Server actions (createIssue, etc.) need inline auth
- `src/app/api/` — All API routes (10 total), several currently unprotected

### Database
- `prisma/schema.prisma` — Complete Prisma schema (all models, relations, enums)
- `prisma/seed.ts` — Seed script (categories + demo data)

### Prior Context
- `.planning/phases/06-polish-deploy/06-CONTEXT.md` — Deployment config, build readiness decisions

## Existing Code Insights

### Reusable Assets
- `getAdminAuth()` (`src/lib/firebase-admin.ts:26`) — Already lazy-initialized, ready for middleware/server action auth checks
- `getCurrentUser()` (`src/lib/services/auth.service.ts:25`) — Reads session cookie, verifies with Firebase, returns Prisma user. Use in middleware.
- `requireRole()` (`src/lib/services/auth.service.ts:29`) — Gate for role-based routes
- `getFirebaseAuth()` (`src/lib/firebase.ts:18`) — Already lazy-initialized client SDK

### Established Patterns
- t3-env validation pattern: `src/lib/env.ts` imported by `next.config.ts` at build time
- API route error handling: try/catch with `NextResponse.json({ error })`
- Auth flow: Firebase client SDK → ID token → POST /api/auth/session → session cookie → Prisma user lookup
- Server action pattern: `"use server"` directive, Zod validation, Prisma mutation

### Integration Points
- Middleware hooks into every request — auth check happens BEFORE route handler
- Server actions import `getCurrentUser()` for identity — no client-provided user ID
- `prisma db push` requires DIRECT_URL (env var D-03) for schema sync
- Vercel env vars must be synced for both `amend` and `amend-z6yd` projects

## Deferred Ideas

None — discussion stayed within phase scope.

---

*Phase: 07-fix-missing-config-broken-auth-and-security-issues*
*Context gathered: 2026-06-30*
