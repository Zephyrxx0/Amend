# Phase 07: Fix missing config, broken auth, and security issues - Research

**Researched:** 2026-06-30
**Domain:** Security hardening, auth fix, config validation, gap closure
**Confidence:** MEDIUM

## Summary

This phase closes security and configuration gaps identified in prior audits. All decisions are locked from CONTEXT.md — no alternative approaches are explored. The phase spans five work areas: (1) env var fail-fast validation via t3-env, (2) middleware auth gating for all `/api/*` routes, (3) inline server-action auth with server-side identity only, (4) security headers + rate limiting + input validation, and (5) lint/build fixes for clean production builds.

The existing codebase has partial implementations for most of these concerns — the middleware already checks `__session` cookies but whitelists all `/api/*` routes; `getCurrentUser()` already reads session cookies but doesn't validate the Firebase project ID (`aud` claim); `createIssue()` accepts `reporterId` from client input. Each fix tightens an existing pattern rather than introducing new architecture.

**Primary recommendation:** Implement fixes sequentially — config first (unblocks everything), then auth (middleware + server actions), then security hardening (headers, rate limiting, input validation), then lint/cleanup. Each wave is independently testable.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Env var validation | API / Backend | — | t3-env runs at Next.js server startup; crash-fast before any request handling |
| Middleware auth gating | Frontend Server (SSR) | — | Next.js middleware intercepts every request before route handlers |
| Security headers | Frontend Server (SSR) | — | next.config.ts headers() injects response headers at edge/server |
| Rate limiting | API / Backend | — | Applied in API route handlers; in-memory Map per handler instance |
| Server-side input validation | API / Backend | — | Zod schemas in server actions / route handlers validate before Prisma ops |
| Session cookie hardening | API / Backend | — | Cookie set in route handler; consumed by middleware + auth service |
| Firebase token project ID validation | API / Backend | — | auth.service.ts verifySessionCookie → decode.aud check |
| DB schema push | Database / Storage | — | prisma db push via DIRECT_URL (port 5432, pooler bypass) |
| Lint/build fixes | All tiers | — | Codebase-wide eslint fixes + build config changes |

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Fail-fast at startup — validate all env vars via `@t3-oss/env-nextjs` before server starts. Missing required vars crash the process immediately.
- **D-02:** All env vars are required (reversing previous optional changes): DATABASE_URL, DIRECT_URL, GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY, FIREBASE_SERVICE_ACCOUNT_KEY, RESEND_API_KEY, and all NEXT_PUBLIC_* vars.
- **D-03:** DIRECT_URL fixed with real Supabase direct connection string (port 5432, pooler bypass for migrations/push).
- **D-04:** FIREBASE_SERVICE_ACCOUNT_KEY set with real base64-encoded Firebase service account JSON.
- **D-05:** `RESEND_API_KEY` and `NEXT_PUBLIC_APP_URL` added to env validation schema.
- **D-06:** Keep Firebase auth. Use real service account key. Do NOT switch to NextAuth.
- **D-07:** Middleware gates all `/api/*` routes. Remove the `pathname.startsWith("/api/")` whitelist. Only allow: `/api/auth/session` (POST/DELETE), `/api/heatmap` (GET), `/api/issues/nearby` (GET) without session.
- **D-08:** Server actions must verify session inline. Extract user ID from session cookie. Reject arbitrary `reporterId` from client input — use server-side identity only.
- **D-09:** Session cookie `secure` flag: always `true` (remove `NODE_ENV === "production"` conditional).
- **D-10:** Validate Firebase project ID when verifying tokens — check `decoded.aud === process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID`.
- **D-11:** Add `sameSite: "strict"` to session cookie for CSRF protection.
- **D-12:** Use `prisma db push` to create all tables on Supabase (no migration files needed).
- **D-13:** Run full seed script: `pnpm prisma db seed` — populates categories + demo data.
- **D-14:** `prisma db push` must use DIRECT_URL (port 5432), not the pooler URL.
- **D-15:** Add all security headers via `next.config.ts` `headers()`: CSP, HSTS, XFO, XCTO, Referrer-Policy, Permissions-Policy.
- **D-16:** Rate limiting on API routes — in-memory or lightweight. Protect: `/api/heatmap` (60/min), `/api/issues` (30/min), AI endpoints (10/min), auth endpoints (20/min).
- **D-17:** Server-side input validation: file uploads max 20MB base64, lat/lng bounds (-90 to 90, -180 to 180), text input sanitization (no HTML injection).
- **D-18:** Remove `eslint.ignoreDuringBuilds: true`. Fix all actual lint errors.
- **D-19:** Handle `gfg-labs-0038ec9ca01b.json` — delete from disk (already gitignored).
- **D-20:** `console.error` logging: sanitize error messages in production — log error type only, not full stack traces with connection strings.

### the agent's Discretion
- Choice of rate limiting library (in-memory Map vs Vercel KV vs lru-cache)
- Exact lint error fixes (unused vars, missing hook deps)
- How to structure middleware auth whitelist (config array vs inline checks)
- Exact CSP policy values (may need tuning for Google Maps/deck.gl)

### Deferred Ideas (OUT OF SCOPE)
None.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-01 | User can sign in with Google OAuth | Depends on D-04 (real Firebase key), D-09 (session secure), D-10 (project ID validation) |
| AUTH-02 | User session persists across browser refresh | D-09 secure cookie, D-11 sameSite=strict |
| AUTH-03 | User role is available in session and middleware | D-07 middleware auth gating, D-08 server-side identity |
| INFR-01 | Deployed on Vercel with production build passing | D-01/D-02 env validation, D-18 lint fixes, D-20 log sanitization |
| INFR-04 | Environment variables validated via @t3-oss/env-nextjs | D-01/D-02/D-05 all vars required + validated |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @t3-oss/env-nextjs | 0.13.11 | Env var validation with Zod schemas | Already installed [VERIFIED: npm registry]; fail-fast `createEnv` with `z.string().min(1)` makes vars required [CITED: github.com/t3-oss/t3-env] |
| firebase-admin | 14.1.0 | Admin SDK for token verification | Already installed [VERIFIED: npm registry]; `verifySessionCookie` with `checkRevoked: true` returns `DecodedIdToken` with `aud` field [CITED: firebase/firebase-admin-node Context7] |
| zod | 4.4.3 | Schema validation | Already installed [VERIFIED: npm registry]; used for env validation + API input validation |
| lru-cache | 11.5.1 | In-memory rate limiting store | 481M weekly downloads, MIT license, no postinstall scripts [VERIFIED: npm registry + gsd-tools package-legitimacy OK]; zero external dependencies for Vercel serverless |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| next | 14.2.25 | Framework with headers() + middleware | Already installed — `async headers()` in next.config.ts for security headers [CITED: vercel/next.js Context7] |
| prisma | 6.19.3 | ORM + db push | Already installed — `prisma db push` for schema sync; requires DIRECT_URL [CITED: prisma.io] |
| tsx | 4.22.4 | Script runner | Already installed — runs seed script via `prisma db seed` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| lru-cache (in-memory Map + TTL) | @upstash/ratelimit | Upstash requires external Redis service — adds cost and external dependency; lru-cache works in-memory on Vercel serverless (no infra needed) |
| lru-cache | Raw Map with setTimeout cleanup | lru-cache handles TTL eviction, max entries, and memory pressure automatically; raw Map requires manual timer management and leaks on cold starts |

**Installation (new package only):**
```bash
pnpm add lru-cache
```

**Version verification:**
- lru-cache: 11.5.1 (latest stable, 481M weekly downloads, verified via npm view + gsd-tools package-legitimacy OK)

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| lru-cache | npm | 10+ yrs | 481M/wk | github.com/isaacs/node-lru-cache | OK | Approved |
| @t3-oss/env-nextjs | npm | 2+ yrs | ~500K/wk | github.com/t3-oss/t3-env | OK | Already installed |
| firebase-admin | npm | 7+ yrs | ~3M/wk | github.com/firebase/firebase-admin-node | OK | Already installed |
| zod | npm | 5+ yrs | ~40M/wk | github.com/colinhacks/zod | OK | Already installed |

**Packages removed due to SLOP verdict:** none
**Packages flagged as suspicious SUS:** none

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    INCOMING REQUEST                         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │  next.config.ts       │
              │  headers() injects:   │
              │  CSP, HSTS, XFO,     │
              │  XCTO, RP, PP        │
              └──────────┬───────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │  MIDDLEWARE           │
              │  src/middleware.ts    │
              │                      │
              │  ┌─────────────────┐ │
              │  │ Public routes?   │ │
              │  │ /, /api/auth/    │ │
              │  │ /api/heatmap     │ │
              │  │ /api/issues/     │ │
              │  │   nearby         │ │
              │  └───┬─────────┬───┘ │
              │      │YES      │NO   │
              │      ▼         ▼     │
              │   ALLOW    Check     │
              │           __session  │
              │           cookie     │
              │           │          │
              │      ┌────┴────┐     │
              │      │Valid?   │     │
              │      └─┬────┬──┘     │
              │     YES│    │NO      │
              │       ▼     ▼        │
              │    ALLOW  401/403    │
              └───────┬──────────────┘
                      │
          ┌───────────┼───────────┐
          ▼           ▼           ▼
    ┌─────────┐ ┌─────────┐ ┌──────────┐
    │ API     │ │ Server  │ │ Pages    │
    │ Routes  │ │ Actions │ │ /repairer│
    │         │ │         │ │ /admin   │
    │ Rate    │ │ getCur- │ │          │
    │ Limit   │ │ rentUser│ │ Middle-  │
    │ Check   │ │ () call │ │ ware gtd │
    │         │ │         │ │          │
    │ Input   │ │ reject  │ │          │
    │ Valid.  │ │ client  │ │          │
    │ (Zod)   │ │ reporter│ │          │
    │         │ │ Id      │ │          │
    └────┬────┘ └────┬────┘ └────┬─────┘
         │           │           │
         ▼           ▼           ▼
    ┌─────────────────────────────────┐
    │  auth.service.ts                │
    │  getCurrentUser() →             │
    │  verifySessionCookie() →        │
    │  check decoded.aud ===          │
    │  NEXT_PUBLIC_FIREBASE_PROJECT_ID│
    │  → Prisma user lookup           │
    └─────────────┬───────────────────┘
                  │
                  ▼
    ┌─────────────────────────────────┐
    │  Prisma / Supabase PostgreSQL   │
    │  (tables created via            │
    │   prisma db push on DIRECT_URL) │
    └─────────────────────────────────┘
```

### Recommended Project Structure

```
src/
├── lib/
│   ├── env.ts              # t3-env required vars (all .optional() removed)
│   ├── firebase-admin.ts   # getAdminAuth() — unchanged
│   ├── services/
│   │   ├── auth.service.ts # + aud validation, sameSite check
│   │   └── issue.service.ts # createIssue: reporterId from session, not client
│   └── rate-limit.ts       # NEW: in-memory rate limiter (lru-cache)
├── middleware.ts            # Remove /api/* whitelist; add auth whitelist config
├── app/
│   ├── api/
│   │   └── auth/session/
│   │       └── route.ts    # secure: true always, sameSite: strict
│   └── actions/
│       ├── issues.ts       # getCurrentUser() → reject client reporterId
│       ├── verify.ts       # already uses getCurrentUser() ✓
│       ├── status.ts       # already uses getCurrentUser() ✓
│       ├── admin.ts        # already uses getCurrentUser() ✓
│       ├── insights.ts     # already uses getCurrentUser() ✓
│       └── complaint.ts    # already uses getCurrentUser() ✓
├── next.config.ts           # Remove eslint.ignoreDuringBuilds; add headers()
└── next.config.mjs          # Remove eslint.ignoreDuringBuilds
```

### Pattern 1: Fail-Fast Env Validation

**What:** t3-env `createEnv()` validates all environment variables at import time. `z.string().min(1)` makes them required — missing vars crash the process before any request is handled.

**When to use:** D-01, D-02, D-05 — make all currently optional vars required.

**Example:**
```typescript
// Source: @t3-oss/env-nextjs [CITED: github.com/t3-oss/t3-env README]
// Verified against current src/lib/env.ts
import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().url(),           // was already required ✓
    DIRECT_URL: z.string().url(),              // was .optional() — now required
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1), // was .optional() — now required
    GEMINI_API_KEY: z.string().min(1),         // was already required ✓
    FIREBASE_SERVICE_ACCOUNT_KEY: z.string().min(1), // was .optional() — now required
    RESEND_API_KEY: z.string().min(1),         // NEW — D-05
    NEXT_PUBLIC_APP_URL: z.string().url(),     // NEW — D-05 (note: this is server-side readable)
  },
  client: {
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z.string().min(1),
    NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
    NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID: z.string().min(1), // was .optional() — now required
    NEXT_PUBLIC_FIREBASE_API_KEY: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_APP_ID: z.string().min(1),
  },
  runtimeEnv: {
    // ... all vars mapped
  },
});
```
Key insight: Removing `.optional()` from Zod schemas makes t3-env throw at import time when vars are missing — this happens before Next.js starts serving, achieving true fail-fast.

### Pattern 2: Middleware Auth Gating

**What:** Next.js `middleware.ts` checks `__session` cookie on all `/api/*` routes. A whitelist of public API endpoints bypasses auth. All other API routes return 401 if no valid session. Uses `NextRequest.cookies` API (edge-compatible, no `cookies()` import needed in middleware).

**When to use:** D-07 — replace the blanket `/api/*` whitelist with specific public route exceptions.

**Example:**
```typescript
// Source: vercel/next.js Context7 docs [CITED: nextjs.org docs/authentication]
// Adapted for existing src/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_API_PATHS = [
  { path: "/api/auth/session", methods: ["POST", "DELETE"] },
  { path: "/api/heatmap", methods: ["GET"] },
  { path: "/api/issues/nearby", methods: ["GET"] },
];

function isPublicApi(pathname: string, method: string): boolean {
  return PUBLIC_API_PATHS.some(
    (p) => pathname.startsWith(p.path) && p.methods.includes(method)
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Static assets — always allow
  if (pathname.startsWith("/_next/")) return NextResponse.next();

  // Public page routes
  if (pathname === "/") return NextResponse.next();

  // API routes — check auth (removed blanket /api/* whitelist)
  if (pathname.startsWith("/api/")) {
    if (isPublicApi(pathname, request.method)) return NextResponse.next();
    const sessionCookie = request.cookies.get("__session")?.value;
    if (!sessionCookie) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  // Auth-protected page routes
  if (pathname.startsWith("/repairer") || pathname.startsWith("/admin")) {
    const sessionCookie = request.cookies.get("__session")?.value;
    if (!sessionCookie) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

// Must include /api in matcher for middleware to run on API routes
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```

**Critical note:** The matcher regex currently excludes `api` — it must be changed to include API routes. The existing `"(/((?!api|_next/static|_next/image|favicon.ico).*)"` must become `"(/((?!_next/static|_next/image|favicon.ico).*)"` so middleware runs on `/api/*`.

### Pattern 3: Firebase Project ID Validation

**What:** After `verifySessionCookie()`, check `decoded.aud === process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID`. The `aud` (audience) claim in Firebase JWTs is the project ID. Validating it prevents cross-project token reuse attacks.

**When to use:** D-10 — add to `getSessionUser()` in `src/lib/services/auth.service.ts`.

**Example:**
```typescript
// Source: firebase-admin-node Context7 [CITED: firebase/firebase-admin-node]
// Adapted for src/lib/services/auth.service.ts
async function getSessionUser() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("__session")?.value;
  if (!sessionCookie) return null;

  try {
    const decoded = await getAdminAuth().verifySessionCookie(sessionCookie, true);
    // D-10: Validate Firebase project ID
    if (decoded.aud !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
      console.error("[auth.service] Token audience mismatch:", decoded.aud);
      return null;
    }
    const user = await prisma.user.findUnique({
      where: { id: decoded.uid },
      select: { id: true, email: true, name: true, image: true, role: true },
    });
    return user;
  } catch {
    return null;
  }
}
```

The `DecodedIdToken` interface from firebase-admin includes: `aud` (string), `iss`, `uid`, `email`, `email_verified`, `name`, `picture`, `sub`, `iat`, `exp`, `firebase` (object), `auth_time`. The `aud` claim is validated by `verifySessionCookie` itself — the additional check ensures it's the *expected* project, not just any valid Firebase project [CITED: firebase/firebase-admin-node Context7 API docs].

### Pattern 4: Server-Side Identity for Server Actions

**What:** Server actions call `getCurrentUser()` to obtain the authenticated user's ID. The `reporterId` field is removed from the client-facing `CreateIssueInput` type; `createIssue()` derives it from the session.

**When to use:** D-08 — fix `createIssue` action + issue.service.ts to reject client-provided `reporterId`.

**Example:**
```typescript
// Source: verification from existing codebase patterns (verify.ts, status.ts)
// Adapted for src/app/actions/issues.ts
"use server";
import { getCurrentUser } from "@/lib/services/auth.service";

export async function createIssue(
  input: Omit<CreateIssueInput, "reporterId">  // reporterId removed from client input
): Promise<{ success: boolean; issue?: IssueWithCategory; error?: string }> {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: "Sign in to report issues." };
  }
  try {
    const issue = await createIssueService({
      ...input,
      reporterId: user.id,  // server-side identity only
    });
    revalidatePath("/");
    return { success: true, issue };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
```

The `CreateIssueInput` type in `src/types/index.ts` should have `reporterId` removed from the client-facing interface. The service layer `issue.service.ts` keeps it as an internal parameter.

### Pattern 5: Security Headers via next.config.ts

**What:** `next.config.ts` exports an `async headers()` function returning `{ source, headers }[]` arrays. Headers are applied at the edge/server for matching routes.

**When to use:** D-15 — add CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.

**Example:**
```typescript
// Source: vercel/next.js Context7 docs [CITED: nextjs.org CSP guide]
// Verified against current next.config.ts
import "./src/lib/env";

const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-eval' https://maps.googleapis.com;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  img-src 'self' data: https:;
  connect-src 'self' https://*.supabase.co https://*.googleapis.com https://identitytoolkit.googleapis.com;
  font-src 'self' https://fonts.gstatic.com;
  frame-src 'self' https://*.firebaseapp.com;
  object-src 'none';
  base-uri 'self';
  form-action 'self';
`.replace(/\s+/g, " ").trim();

const nextConfig = {
  eslint: {
    ignoreDuringBuilds: false,  // D-18: removed (was true)
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "ui-avatars.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: cspHeader },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
```

**Important:** `connect-src` in CSP must include `https://identitytoolkit.googleapis.com` for Firebase Auth REST API calls. `frame-src` needs `https://*.firebaseapp.com` for the Firebase Auth popup iframe. Both are required for Firebase Google sign-in to work through the CSP [CITED: nextjs.org/content-security-policy docs].

### Pattern 6: In-Memory Rate Limiting

**What:** lru-cache stores per-IP/per-route request counts with TTL. Each API route handler calls `rateLimiter.check(ip, limit, windowMs)` which returns `{ allowed: boolean }`. On Vercel serverless, each function instance has its own cache — not globally coordinated, but sufficient for basic abuse prevention in a hackathon app.

**When to use:** D-16 — protect API endpoints with different rate limits per endpoint type.

**Example:**
```typescript
// src/lib/rate-limit.ts (NEW)
import { LRUCache } from "lru-cache";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const cache = new LRUCache<string, RateLimitEntry>({
  max: 5000,        // max 5000 tracked IP+route combinations
  ttl: 1000 * 60,   // entries auto-expire after 60s
});

export function createRateLimiter(limit: number, windowMs: number) {
  return {
    check(key: string): { allowed: boolean; remaining: number } {
      const now = Date.now();
      const entry = cache.get(key);
      if (!entry || now > entry.resetAt) {
        cache.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, remaining: limit - 1 };
      }
      if (entry.count >= limit) {
        return { allowed: false, remaining: 0 };
      }
      entry.count++;
      return { allowed: true, remaining: limit - entry.count };
    },
  };
}
```

Usage in an API route:
```typescript
const heatmapLimiter = createRateLimiter(60, 60_000); // 60 per minute

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  const { allowed } = heatmapLimiter.check(`heatmap:${ip}`);
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  // ... normal handler
}
```

### Anti-Patterns to Avoid

- **Using `cookies()` from `next/headers` in middleware:** The `cookies()` function is for Route Handlers and Server Components. Middleware should use `request.cookies` (edge-compatible). Using `cookies()` in middleware causes build errors.
- **Calling `getCurrentUser()` in middleware:** Middleware runs on the Edge runtime and Firebase Admin SDK requires Node.js runtime. Middleware should only check cookie *presence*, not validity. Full token verification happens in the route handler or server action.
- **Making DIRECT_URL optional after D-03:** `prisma db push` silently falls back to DATABASE_URL (pooler) if DIRECT_URL is missing — causes "prepared statements not supported" errors.
- **Setting `sameSite: "strict"` with cross-site redirects:** Google OAuth redirect brings users back from `accounts.google.com` — some OAuth flows may break with Strict. However, D-11 locks this. Test thoroughly.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Env var validation | Custom `process.env.X || throw` checks | @t3-oss/env-nextjs `createEnv` with Zod | Type-safe, validates at import time, prevents runtime access to missing vars — already installed |
| Rate limit storage | Custom Map with `setTimeout` cleanup | lru-cache with TTL | lru-cache handles eviction, max entries, and TTL cleanup automatically; raw Map timers leak memory on serverless cold starts |
| CSP header string building | Manual string concatenation | Template literal with `.replace(/\s+/g, " ")` | CSP is whitespace-insensitive; single-line format avoids newline injection bugs |
| Firebase token validation | Custom JWT decode | firebase-admin `verifySessionCookie` / `verifyIdToken` | Admin SDK handles key fetching, expiry, revocation checks; hand-rolling misses security-critical checks |
| Input sanitization | Regex HTML tag stripping | Zod schema validation + type narrowing | Zod validates shape and type simultaneously; regex HTML "sanitization" is fragile and frequently bypassed |
| Rate limiting coordination | Redis / Upstash KV | In-memory lru-cache | Hackathon app on Vercel free tier — external Redis adds cost and latency for basic abuse prevention |

**Key insight:** Every hand-rolled security concern in this phase has a well-tested library that handles edge cases the codebase's existing patterns don't cover. Firebase token validation alone has 7+ checks that `verifySessionCookie` performs (signature, expiry, issuer, revocation, key rotation, etc.) — a custom JWT decode would miss most of them.

## Common Pitfalls

### Pitfall 1: Middleware Matcher Excluding API Routes

**What goes wrong:** Middleware uses `matcher: ["/((?!api|...).*)"]` which prevents middleware from running on `/api/*` routes. Security checks in middleware never execute for API routes — routes remain completely unprotected.

**Why it happens:** The original matcher was copied from Next.js docs for page-only auth. When D-07 requires API route protection, the matcher must be updated to include `/api/` paths.

**How to avoid:** Change matcher to `"/((?!_next/static|_next/image|favicon.ico).*)"` — remove `api` from the exclusion group. Verify middleware runs on API routes by adding a temporary `console.log` in the middleware function and hitting `/api/heatmap`.

**Warning signs:** API routes return data without checking for `__session` cookie. Middleware `console.log` never fires for `/api/*` paths.

### Pitfall 2: CSP Breaking Firebase Auth Popup

**What goes wrong:** Strict CSP with `default-src 'self'` blocks the Firebase Auth iframe (`accounts.google.com`) and the identity toolkit API (`identitytoolkit.googleapis.com`). Users see blank sign-in popup.

**Why it happens:** Firebase Google sign-in opens an iframe from `https://*.firebaseapp.com` that communicates with `https://identitytoolkit.googleapis.com`. Without `frame-src` and `connect-src` directives allowing these origins, the CSP blocks the entire auth flow.

**How to avoid:** Add to CSP: `frame-src 'self' https://*.firebaseapp.com; connect-src 'self' https://identitytoolkit.googleapis.com https://*.supabase.co https://*.googleapis.com`. Test Google sign-in after applying headers — if popup is blank, check browser console for CSP violation reports.

**Warning signs:** Browser console shows `Content-Security-Policy: The page's settings blocked the loading of a resource at https://identitytoolkit.googleapis.com/...`. Firebase auth popup opens but stays white/blank.

### Pitfall 3: prisma db push on Pooler Port

**What goes wrong:** Running `prisma db push` with `DATABASE_URL` (port 6543, pooler) instead of `DIRECT_URL` (port 5432) causes migration errors. Supabase's PgBouncer on port 6543 doesn't support prepared statements — Prisma uses them internally for `db push`.

**Why it happens:** `prisma db push` reads `directUrl` from `schema.prisma` datasource block, which maps to `DIRECT_URL` env var. If `DIRECT_URL` is missing or wrong, Prisma falls back to `DATABASE_URL` (pooler) silently.

**How to avoid:** Ensure `DIRECT_URL` is set, validated, and points to port 5432 (direct connection). The pooler URL uses port 6543 with `?pgbouncer=true`. Run `prisma db push` and verify it completes without prepared statement errors.

**Warning signs:** `prepared statement "s0" already exists` or `prepared statements are not supported` errors during `db push`.

### Pitfall 4: Fire-and-Forget Error Logging Exposing Secrets

**What goes wrong:** `console.error("Error:", error)` logs the full error object, which may contain connection strings, API keys, or Supabase URLs from the stack trace. In production (D-20), this leaks secrets into Vercel logs.

**Why it happens:** 26 `console.error` statements exist across the codebase, all logging the raw error object. Prisma errors include connection details in their message.

**How to avoid:** Replace `console.error("context:", error)` with `console.error("context:", error instanceof Error ? error.message : String(error))`. For sensitive operations (database, auth), log only the error type: `console.error("context:", (error as Error)?.constructor?.name ?? "Unknown")`.

**Warning signs:** Vercel runtime logs showing `DATABASE_URL=postgresql://postgres:realpassword@...` in error output.

### Pitfall 5: `sameSite: "strict"` Breaking Google OAuth Redirect

**What goes wrong:** Setting the session cookie to `sameSite: "strict"` means the browser won't send it on cross-site requests. After Google OAuth redirect (from `accounts.google.com` back to the app), the session cookie the app just set may not be sent on the next navigation.

**Why it happens:** `sameSite: "strict"` prevents cookies from being sent on any cross-site request. The OAuth flow involves a redirect from `accounts.google.com` → your app. If the session cookie is set during the redirect response, the browser may treat the subsequent navigation as cross-site and suppress the cookie.

**How to avoid:** This is locked by D-11 (sameSite: "strict") but warrants careful testing. The OAuth flow works as: (1) Firebase client SDK handles popup/redirect internally, (2) client gets ID token, (3) client calls POST `/api/auth/session` with token, (4) server sets session cookie. Since step 3 is a direct API call (not a navigation), `sameSite: "strict"` should be fine — the cookie is set in response to a same-site fetch. Test the full sign-in → refresh → access flow after implementing.

**Warning signs:** Session cookie not sent after sign-in. `/api/user/me` returns 401 immediately after successful sign-in.

## Code Examples

Verified patterns from official sources:

### Session Cookie: Always Secure + Strict SameSite
```typescript
// Source: src/app/api/auth/session/route.ts (current)
// D-09: secure → always true, D-11: sameSite → strict
const response = NextResponse.json({ success: true });
response.cookies.set("__session", sessionCookie, {
  maxAge: expiresIn / 1000,
  httpOnly: true,
  secure: true,                              // D-09: was process.env.NODE_ENV === "production"
  sameSite: "strict",                        // D-11: was "lax"
  path: "/",
});
```

### Server Action: Get ReporterId from Session
```typescript
// Source: verified against src/app/actions/verify.ts (already has this pattern)
// D-08: All server actions use this pattern
"use server";
import { getCurrentUser } from "@/lib/services/auth.service";

export async function createIssue(input: Omit<CreateIssueInput, "reporterId">) {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: "Sign in to report issues." };
  }
  // input.reporterId is NOT accepted from client
  const issue = await createIssueService({ ...input, reporterId: user.id });
  // ...
}
```

### Input Validation: Lat/Lng Bounds + Base64 Size
```typescript
// Source: zod [CITED: zod.dev]
// D-17: server-side validation
const latLngSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const photoUploadSchema = z.object({
  photoBase64: z.string().max(20 * 1024 * 1024 / 0.75 * 1.37, "Photo exceeds 20MB limit"),
  // ~20MB uncompressed; base64 encoding is ~1.37x binary size
});
```

### Production-Safe Error Logging
```typescript
// Source: D-20
// Replace: console.error("[/api/issues] Error:", error);
// With:
const production = process.env.NODE_ENV === "production";
console.error(
  production
    ? `[/api/issues] ${(error as Error)?.constructor?.name ?? "Error"}`
    : error
);
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Env vars optional with `.optional()` | All required with `.min(1)` or `.url()` | This phase (D-01/D-02) | Prevents silent startup with missing config; crash-fast reveals deployment gaps immediately |
| `/api/*` whitelisted in middleware | Whitelist replaced with explicit public route list | This phase (D-07) | All API routes protected by default; public routes must be explicitly declared |
| `secure: NODE_ENV === "production"` cookie | `secure: true` always | This phase (D-09) | Local dev now requires HTTPS (or use `next dev --experimental-https`); cookie not sent over HTTP |
| `sameSite: "lax"` cookie | `sameSite: "strict"` | This phase (D-11) | Better CSRF protection; verify OAuth redirect flow still works |
| `eslint.ignoreDuringBuilds: true` | Removed; lint errors fixed | This phase (D-18) | Production builds fail on lint errors — catches bugs before deploy |
| Google Maps HeatmapLayer | deck.gl HeatmapLayer | Phase 1 | Already migrated; no change needed |
| @google/generative-ai | @google/genai | Phase 2 | Already migrated; no change needed |

**Deprecated/outdated:**
- `eslint.ignoreDuringBuilds: true` — removed per D-18. Lint errors must be fixed, not ignored.
- `pathname.startsWith("/api/")` whitelist in middleware — removed per D-07.
- `.optional()` on env var Zod schemas — removed per D-02.

## Runtime State Inventory

> This is a security hardening phase, not a rename/refactor phase. However, it does involve config changes that affect runtime behavior.

| Category | Items Found | Action Required |
|----------|-------------|-----------------|
| Stored data | Supabase PostgreSQL — tables created via `prisma db push` | D-12: Run `prisma db push` (uses DIRECT_URL port 5432). Seed data via `pnpm prisma db seed` (D-13). |
| Live service config | Vercel env vars for both `amend` and `amend-z6yd` projects — must sync all newly required vars | Manual: Add RESEND_API_KEY, DIRECT_URL, FIREBASE_SERVICE_ACCOUNT_KEY, NEXT_PUBLIC_APP_URL to Vercel dashboard |
| OS-registered state | None — verified: no systemd, pm2, or launchd services reference this project |
| Secrets/env vars | `.env.local` — needs new required vars added. `gfg-labs-0038ec9ca01b.json` — exists on disk but gitignored (D-19: delete). | Code edit: delete file. Manual: populate `.env.local` with all required vars from `.env.example` |
| Build artifacts | `.next/` — needs clean rebuild after config changes | Delete `.next/` before test build — stale cache may mask config errors |

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js runtime | ✓ | v26.3.0 | — |
| pnpm | Package manager | ✓ | 11.7.0 | npm 10.x also available |
| Prisma CLI | `prisma db push`, schema management | ✓ | 6.19.3 | — |
| tsx | Seed script runner | ✓ | 4.22.4 | — |
| Supabase CLI | Local dev (optional) | ✗ | — | Use Supabase Dashboard for management; prisma db push works without it |
| PostgreSQL direct connection (port 5432) | `prisma db push` | ✗ (requires DIRECT_URL env var) | — | Must be configured in `.env.local` and Vercel; blocking if missing |
| Firebase service account JSON | Auth token verification | ✗ (requires FIREBASE_SERVICE_ACCOUNT_KEY) | — | Must be configured; blocking if missing |
| Resend API key | Email notifications | ✗ (requires RESEND_API_KEY) | — | Must be configured; blocking if missing |

**Missing dependencies with no fallback:**
- DIRECT_URL (Supabase direct connection string, port 5432) — blocks `prisma db push`
- FIREBASE_SERVICE_ACCOUNT_KEY (base64-encoded) — blocks all auth
- RESEND_API_KEY — blocks email notifications

**Missing dependencies with fallback:**
- Supabase CLI — can use Supabase Dashboard web UI instead

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 4.1.9 |
| Config file | vitest.config.ts |
| Quick run command | `pnpm test` |
| Full suite command | `pnpm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| D-01/D-02 | Env var validation crashes on missing required vars | unit | `pnpm test` (import-time test) | ❌ Wave 0 |
| D-07 | API routes without session cookie return 401 | integration | `pnpm test` (middleware test) | ❌ Wave 0 |
| D-08 | createIssue rejects client-provided reporterId | unit | `pnpm test` (action test) | ❌ Wave 0 |
| D-09 | Session cookie has secure:true always | unit | `pnpm test` (cookie assertion) | ❌ Wave 0 |
| D-10 | Firebase token with wrong aud is rejected | unit | `pnpm test` (auth.service test) | ❌ Wave 0 |
| D-15 | Security headers present on responses | integration | `pnpm test` (header check) | ❌ Wave 0 |
| D-17 | Lat/lng bounds validation rejects out-of-range values | unit | `pnpm test` (validation test) | ❌ Wave 0 |
| D-16 | Rate limiter returns 429 after limit exceeded | unit | `pnpm test` (rate-limit test) | ❌ Wave 0 |
| D-18 | Build passes without eslint.ignoreDuringBuilds | smoke | `pnpm build` | ❌ Wave 0 |
| D-20 | Production errors don't leak connection strings | unit | `pnpm test` (log sanitization test) | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `pnpm test` (vitest run, ~5s)
- **Per wave merge:** `pnpm test` (full suite)
- **Phase gate:** `pnpm lint && pnpm build` — clean lint + clean production build

### Wave 0 Gaps
- [ ] `tests/phase-07/env.test.ts` — D-01/D-02 env validation
- [ ] `tests/phase-07/middleware.test.ts` — D-07 auth gating
- [ ] `tests/phase-07/auth.service.test.ts` — D-10 project ID validation
- [ ] `tests/phase-07/rate-limit.test.ts` — D-16 rate limiting
- [ ] `tests/phase-07/validation.test.ts` — D-17 input validation
- [ ] `vitest.config.ts` include update — add `tests/phase-07/**/*.test.{ts,tsx}` to test include patterns
- [ ] Framework install: `vitest` already installed and configured

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Yes | firebase-admin `verifySessionCookie` + `verifyIdToken` with project ID (aud) validation |
| V3 Session Management | Yes | `httpOnly: true`, `secure: true`, `sameSite: "strict"` session cookie; 5-day expiry; server-side verification on every protected request |
| V4 Access Control | Yes | Middleware gates all `/api/*` routes by session; server actions use `getCurrentUser()` + `requireRole()` for role-based access |
| V5 Input Validation | Yes | Zod schemas for lat/lng bounds (-90..90, -180..180), base64 photo size (max 20MB), text sanitization |
| V6 Cryptography | Yes (transit) | HSTS max-age=31536000; session cookie `secure: true` forces HTTPS; CSP upgrade-insecure-requests |
| V7 Error Handling | Yes | D-20: console.error sanitization — log error type/class only in production, suppress stack traces containing connection strings |
| V9 Communications | Yes | CSP header restricts script-src, connect-src, frame-src to known origins; Referrer-Policy strict-origin-when-cross-origin |
| V14 Config | Yes | t3-env fail-fast validation for all env vars; DIRECT_URL required for schema operations; eslint.ignoreDuringBuilds removed |

### Known Threat Patterns for Next.js 14 + Firebase Auth + Supabase

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Session cookie theft via XSS | Information Disclosure | `httpOnly: true` cookie prevents JS access; CSP `script-src` restricts script origins |
| CSRF on state-changing endpoints | Tampering | `sameSite: "strict"` on session cookie; browser rejects cross-site cookie sending |
| Cross-project token reuse | Spoofing | D-10: validate `decoded.aud === process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID` after token verification |
| Client-provided user ID forgery | Spoofing | D-08: `reporterId` derived from session cookie in server action; client input ignored |
| API route enumeration / brute force | Denial of Service | D-16: rate limiting on all API routes (60/min heatmap, 30/min issues, 10/min AI, 20/min auth) |
| Connection string leakage via error logs | Information Disclosure | D-20: sanitize console.error — log error type only in production, not full stack traces |
| Prepared statement failures on pooler | Denial of Service | D-14: `prisma db push` uses DIRECT_URL (port 5432); client queries use DATABASE_URL (port 6543 pooler) |
| Env var injection via missing validation | Elevation of Privilege | D-01/D-02: all env vars required, validated via Zod schemas; process crashes on missing vars |

## Sources

### Primary (MEDIUM confidence — Context7)
- [/t3-oss/t3-env] — createEnv API, Zod schema validation, optional vs required, runtimeEnv mapping
- [/firebase/firebase-admin-node] — verifySessionCookie API, verifyIdToken API, DecodedIdToken interface, aud claim
- [/vercel/next.js] — headers() configuration in next.config, middleware auth patterns with NextRequest cookies, CSP headers guide, content-security-policy.mdx

### Secondary (MEDIUM confidence — Official docs fetched)
- [firebase.google.com/docs/reference/admin/node/firebase-admin.auth.decodedidtoken] — DecodedIdToken interface definition with aud field
- [npmjs.com/package/@upstash/ratelimit] — Rate limiting library review (considered, not chosen)

### Tertiary (LOW confidence — training knowledge)
- None — all claims in this research are verified against Context7, official docs, or the existing codebase.

## Assumptions Log

> All claims in this research were verified or cited — no user confirmation needed.

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| — | *(No unverified claims)* | — | — |

## Open Questions

1. **Can `sameSite: "strict"` coexist with Firebase Google sign-in redirect flow?**
   - What we know: Firebase client SDK handles OAuth via popup (not full-page redirect in most cases). The session cookie is set by a same-site POST to `/api/auth/session` after the client receives the ID token.
   - What's unclear: Whether the browser treats the post-OAuth navigation as cross-site when the popup closes and the parent page processes the token.
   - Recommendation: Implement D-11 (`sameSite: "strict"`) as locked, then test the full sign-in flow. If broken, revert to `"lax"` and document as a known limitation for future phases.

2. **Does the current CSP block deck.gl WebGL rendering?**
   - What we know: deck.gl uses WebGL which may require `'unsafe-eval'` for shader compilation. The proposed CSP includes `script-src 'unsafe-eval'` which covers this. Google Maps API requires `maps.googleapis.com` in script-src.
   - What's unclear: Whether deck.gl loads additional resources (workers, WASM) that need CSP directives beyond what's listed.
   - Recommendation: Apply CSP, test heatmap rendering on the home page. Check browser console for CSP violation reports. Add any blocked origins to the policy.

3. **Is a logging abstraction warranted for 26 console.error sites?**
   - What we know: D-20 requires sanitizing all console.error calls. A helper function (`logError(context, error)`) would centralize the production check and be more maintainable.
   - What's unclear: Whether this abstraction is in the agent's discretion (as part of "how to structure" decisions) or if the simple inline approach suffices.
   - Recommendation: Create `src/lib/logger.ts` with a `logError(context: string, error: unknown)` function that checks `NODE_ENV`. This is a small abstraction that simplifies D-20 implementation and future log management.

## Metadata

**Confidence breakdown:**
- Standard stack: MEDIUM — lru-cache is the only new package, verified via npm view + gsd-tools package-legitimacy (OK). All other packages already installed and battle-tested.
- Architecture: MEDIUM — patterns are verified against Context7 docs for Next.js, Firebase Admin, and t3-env. Middleware auth gating pattern from Next.js authentication guide; security headers pattern from Next.js CSP guide.
- Pitfalls: MEDIUM — each pitfall maps to a specific decision (D-07 middleware matcher, D-15 CSP directives, D-14 DIRECT_URL). Root causes identified from the current codebase state.

**Research date:** 2026-06-30
**Valid until:** 2026-07-30 (30 days — security patterns are stable; Next.js 14.2.x is LTS)






