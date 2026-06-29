# Phase 6: Polish + Deploy - Research

**Researched:** 2026-06-29
**Domain:** Production deployment, UX polish, demo preparation
**Confidence:** HIGH

## Summary

Phase 6 is a polish-and-ship phase — no new features. The work falls into four streams: (1) extend the Prisma seed script with complex relational data (upvotes, status history, XP/badges, claims, resolution photos) to create a demo-ready database in one command, (2) add `loading.tsx`, `error.tsx`, and empty-state handling to every data route, (3) write a rehearsable demo script, and (4) deploy to Vercel with correct env var config.

Existing patterns are strong: the codebase already has a reference `loading.tsx`, `error.tsx`, `skeleton.tsx` (shadcn), and an idempotent seed script that uses delete-then-reinsert for issues and upsert for users/categories. All new work extends these patterns — no new libraries, no new components, no architectural changes.

**Primary recommendation:** Follow the existing `error.tsx` (amber retry button, centered text) and `loading.tsx` (skeleton-based) patterns exactly; extend `prisma/seed.ts` with helper functions matching the existing organization; fix the RESEND_API_KEY gap in `env.ts` before deploying; and write `docs/DEMO-SCRIPT.md` as a table-format timed script.

## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Full-spectrum seed: upvote chains, status history, XP/XPHistory, badges/UserBadges, claims, resolution photos. Single `npx prisma db push && npx prisma db seed` produces demo-ready DB.
- **D-02:** Demo-ready state: 6+ issues with 3 upvotes each, 2 claimed by repairers, 2 fully resolved with resolution photos, 2 users with 2+ badges, top 3 users with graduated XP (150/100/50), StatusHistory for every transition.
- **D-03:** Resolution photos uploaded to Supabase Storage during seed (not placeholder URLs). Dedicated subdirectory in seed bucket.
- **D-04:** XP graduated: top reporter 150 XP, second 100 XP, third 50 XP. Others 0-25.
- **D-05:** Badges seeded for exactly 2 users: one citizen (Road Watcher + Community Hero), one repairer (City Fixer).
- **D-06:** Loading states use shadcn Skeleton (already installed). Skeletons in `bg-stone-200`.
- **D-07:** `loading.tsx` files at `/repairer`, `/admin`, `/leaderboard`. Existing `/(main)/loading.tsx` stays.
- **D-08:** `error.tsx` files at `/repairer`, `/admin`, `/leaderboard`. `global-error.tsx` at root. All follow existing map error.tsx pattern: centered text, amber retry button, `reset` function.
- **D-09:** Empty states for every data view: repairer "no issues", admin "no issues to analyze", leaderboard "be the first".
- **D-10:** Auth errors on protected routes: informational, not redirects. Role checks at page component level.
- **D-11:** Map-centric demo arc: map → report live → upvote live → map tour → repairer → admin → complaint letter → map.
- **D-12:** Two live actions: (1) report with AI categorization, (2) upvote with proximity check.
- **D-13:** Highlight "wow" moments: AI speed, heatmap shift, Civic Health Score, complaint letter, badges/XP.
- **D-14:** Pre-generated AI fallback: seed stores fallback categorization per category.
- **D-15:** 75-90s pacing: report 15-20s, upvote 10s, map tour 15s, repairer 15s, admin 15-20s, complaint letter 10s.
- **D-16:** Single Chrome profile, role switches: Priya (citizen) → Suresh (repairer) → Aditya (admin).
- **D-17:** Write `docs/DEMO-SCRIPT.md` — step-by-step, timed, includes what to say.
- **D-18:** Unclaim/Reopen are optional demo steps (skip if behind schedule).
- **D-19:** No `vercel.json` needed. Next.js 14 auto-detection.
- **D-20:** All env vars set manually in Vercel dashboard. List from `.env.example` (already accurate).
- **D-21:** `pnpm build` must pass clean — zero errors, zero warnings — before pushing.
- **D-22:** Post-deploy one-time seed: `npx prisma db push && npx prisma db seed`. No auto-seed hooks.
- **D-23:** Remind: visit deployed app within 24h of demo to prevent Supabase free tier pausing.

### the agent's Discretion

- Skeleton component variants (cards vs table rows vs insight cards)
- Empty state component design (icons, copy, shared vs inline)
- Exact Supabase Storage path for seed resolution photos
- Seed script refactoring — helper functions vs inline
- Global error boundary design — message, CTA
- Demo script formatting — table, numbered steps, or time-coded sections
- Build warning resolution — fix any existing warnings uncovered by `pnpm build`
- Whether additional shadcn components needed (likely none)

### Deferred Ideas (OUT OF SCOPE)

- PDF export for complaint letters (ENH-01 — v2)
- Supabase Realtime live map pin updates (RT-01 — v2)
- PWA manifest for mobile home screen install (ENH-03 — v2)
- CSV export of all open issues by zone (ADM-02 — v2)
- Seasonal/monsoon predictor in AI Insights (ADM-01 — v2)
- Spam moderation tools (ADM-03 — v2)
- Cron job to prevent Supabase free tier pausing (post-hackathon)

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| INFR-01 | Deployed on Vercel with production build passing | D-19 through D-23 research below confirms: no vercel.json needed, env vars set manually, `next build` with pnpm, local build verification first |

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Seed script execution | API / Backend | Database / Storage | Prisma seed runs server-side, writes directly to PostgreSQL + Supabase Storage |
| Loading UI (skeletons) | Browser / Client | Frontend Server (SSR) | Client components render skeletons from SWR isLoading; SSR provides initial page shell |
| Error boundaries (error.tsx) | Browser / Client | — | Must be Client Components per Next.js convention; catch runtime errors in client rendering |
| Global error catchall | Browser / Client | — | global-error.tsx must be a Client Component with its own `<html>`/`<body>` |
| Auth error states | Browser / Client | API / Backend | Role check at page component level (client); session from NextAuth JWT |
| Vercel deployment | CDN / Static | Frontend Server (SSR) | Vercel auto-detects Next.js; builds serverless functions + static assets |
| Environment variables | Frontend Server (SSR) | — | @t3-oss/env-nextjs validates at build time; Vercel injects at deploy time |
| Demo script | — | — | Documentation artifact, no runtime tier |

## Standard Stack

### Core (No new packages — polish phase uses existing stack)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | 14.2.25 | Framework | Already locked; CVE-2025-29927 patched |
| react / react-dom | ^18.3.1 | UI library | Required by Next.js 14 |
| shadcn/ui Skeleton | latest (CLI) | Loading skeleton component | Already installed; consistent with existing patterns |
| @prisma/client | 6.19.3 | Database client for seed | Already installed; seed script uses Prisma Client |
| @supabase/supabase-js | 2.108.2 | Storage uploads in seed | Already installed; seed script uploads resolution photos |
| @t3-oss/env-nextjs | 0.13.11 | Env var validation | Already installed; validates build-time vars |

### Supporting (Existing — extended in this phase)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| swr | 2.4.2 | Client data fetching | Loading/error states derive from `isLoading`/`error` |
| next-auth | 5.0.0-beta.31 | Auth session | Role switching for demo; session from useSession() |
| tsx | ^4.22.4 | TypeScript execution | Seed script runner (`prisma.seed` in package.json) |

### Existing Loading/Error/Empty Patterns (codebase reference)

| File | Pattern | Role in Phase 6 |
|------|---------|-----------------|
| `src/app/(main)/loading.tsx` | Centered text, `bg-stone-50` grid layout | Reference for new loading.tsx files |
| `src/app/(main)/error.tsx` | Centered text, amber underline retry button, `reset()` | Reference for new error.tsx files |
| `src/components/ui/skeleton.tsx` | `animate-pulse rounded-md bg-muted` | Used directly in skeleton rows/cards |
| `src/components/dashboard/RepairerQueueTable.tsx` | Inline skeleton rows + error state + empty state | Pattern to replicate in other components |
| `src/components/dashboard/AdminStatsGrid.tsx` | Skeleton per card while loading | Pattern to replicate |
| `src/components/gamification/LeaderboardTable.tsx` | Skeleton rows + error state + empty state | Already has patterns; extend empty state copy |
| `src/components/dashboard/AIInsightsPanel.tsx` | Loading button + error retry + skeleton placeholder | Reference for AI error states |

### Alternatives Considered (Discretion Areas)
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Inline skeleton components | Dedicated `<SkeletonCard>` component | Inline is simpler for this phase; no new abstraction needed given 3 routes |
| Inline empty states | Shared `<EmptyState>` component | Inline avoids premature abstraction; each route has different copy |
| Table-format demo script | Time-coded narration format | Table is more scannable for rehearsal; time codes in left column, actions in center, narration in right |
| Shared helper functions in seed | Single monolithic seed function | Helper functions per data type (seedUpvotes, seedXP, etc.) match existing `uploadSeedPhotos()` pattern |

**Installation:**
```bash
# No new packages needed. All dependencies already installed.
```

## Package Legitimacy Audit

> No new packages are installed in this phase. All packages below are existing project dependencies verified in prior phases. Included for completeness.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| next | npm | 9 yrs | 50M+/wk | github.com/vercel/next.js | OK | Already installed |
| @prisma/client | npm | 6 yrs | 11M/wk | github.com/prisma/prisma | OK | Already installed |
| prisma | npm | 6 yrs | 13M/wk | github.com/prisma/prisma | OK | Already installed |
| @supabase/supabase-js | npm | 5 yrs | 2M/wk | github.com/supabase/supabase-js | OK | Already installed |
| next-auth | npm | 9 yrs | 4M/wk | github.com/nextauthjs/next-auth | OK | Already installed |
| swr | npm | 6 yrs | 12M/wk | github.com/vercel/swr | OK | Already installed |
| @t3-oss/env-nextjs | npm | 3 yrs | 900K/wk | github.com/t3-oss/t3-env | OK | Already installed |
| sharp | npm | 10 yrs | 64M/wk | github.com/lovell/sharp | OK | Already installed |
| resend | npm | 3 yrs | 6M/wk | github.com/resend/resend-node | OK | Already installed |
| tsx | npm | 4 yrs | 20M/wk | github.com/privatenumber/tsx | OK | Already installed |
| shadcn | npm | 2 yrs | 300K/wk | — (CLI tool) | OK | Already installed |

**Packages removed due to SLOP verdict:** None
**Packages flagged as suspicious:** None (all existing project dependencies, verified in STACK.md)

*No new packages are installed in this phase.*

## Architecture Patterns

### System Architecture Diagram (Phase 6 scope)

```
┌─────────────────────────────────────────────────────────────────┐
│                        DEPLOY PIPELINE                          │
│                                                                 │
│  Git push → main                                                │
│       │                                                         │
│       ▼                                                         │
│  Vercel auto-detects Next.js 14                                 │
│       │                                                         │
│       ├── Reads next.config.mjs                                 │
│       ├── Reads package.json (pnpm build)                      │
│       ├── Injects env vars from Vercel Dashboard                │
│       ├── Executes `next build`                                 │
│       │     ├── @t3-oss/env-nextjs validates env vars           │
│       │     ├── TypeScript check                                │
│       │     ├── Static optimization                             │
│       │     └── Serverless function bundling                    │
│       ▼                                                         │
│  Production URL ← manual seed:                                  │
│    `npx prisma db push && npx prisma db seed`                   │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    SEED DATA FLOW                               │
│                                                                 │
│  prisma/seed.ts                                                 │
│       │                                                         │
│       ├── Phase 1: upsert SEED_CATEGORIES (6)                   │
│       ├── Phase 2: upsert SEED_USERS (9)                        │
│       ├── Phase 3: upload resolution photos → Supabase Storage  │
│       ├── Phase 4: deleteMany + createMany issues (~40)         │
│       ├── Phase 5: [NEW] seedUpvotes()                          │
│       │     └── 3 upvotes per VERIFIED issue                    │
│       ├── Phase 6: [NEW] seedStatusHistory()                    │
│       │     └── Transition records for every status change      │
│       ├── Phase 7: [NEW] seedClaims()                           │
│       │     └── 2 repairer claims on IN_PROGRESS issues         │
│       ├── Phase 8: [NEW] seedXP()                               │
│       │     └── Graduated XPHistory: 150/100/50                 │
│       └── Phase 9: [NEW] seedBadges()                           │
│             └── 2 users × 2 badges each                         │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│               LOADING / ERROR / EMPTY STATES                    │
│                                                                 │
│  For each route segment:                                        │
│                                                                 │
│  Route loads                                                    │
│       │                                                         │
│       ├── loading.tsx renders (Suspense boundary)               │
│       │     └── Skeleton cards / rows matching page structure   │
│       │                                                         │
│       ├── Page component mounts                                 │
│       │     │                                                   │
│       │     ├── SWR isLoading? → Component-level skeletons     │
│       │     ├── SWR error?      → Component-level error + retry │
│       │     ├── SWR data empty? → Empty state message + CTA     │
│       │     └── SWR data OK?    → Normal render                 │
│       │                                                         │
│       └── Uncaught runtime error?                                │
│             └── error.tsx catches → message + reset() button    │
│                                                                 │
│  Root crash (uncaught in layout)?                               │
│       └── global-error.tsx → full-page fallback + retry         │
└─────────────────────────────────────────────────────────────────┘
```

### Pattern 1: Route Segment Loading (loading.tsx)

**What:** Next.js automatically wraps route segments with a Suspense boundary when a `loading.tsx` exists in the same directory. The loading component renders immediately during navigation and page shell rendering.

**When to use:** Every route that fetches data on the client (via SWR). The `loading.tsx` provides immediate visual feedback before the client component mounts.

**Implementation for this phase:**
```tsx
// src/app/(main)/repairer/loading.tsx
// Follows existing src/app/(main)/loading.tsx pattern but with skeletons

import { Skeleton } from "@/components/ui/skeleton";

export default function RepairerLoading() {
  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-2xl mx-auto px-6 pt-16 pb-4">
        <Skeleton className="h-7 w-48 mb-2" />  {/* Title */}
        <Skeleton className="h-4 w-64" />         {/* Subtitle */}
      </div>
      <div className="max-w-2xl mx-auto px-6">
        <div className="bg-white rounded-lg border shadow-sm">
          {/* Table skeleton: header + 5 rows */}
          <Skeleton className="h-10 w-full" />     {/* Table header */}
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full mt-px" />
          ))}
        </div>
      </div>
    </div>
  );
}
```

### Pattern 2: Route Segment Error Boundary (error.tsx)

**What:** `error.tsx` wraps the route segment and its children in a React Error Boundary. Must be a Client Component (`"use client"`). Receives `{ error, reset }` props. Does NOT wrap the `layout.tsx` above it — for root layout errors, use `global-error.tsx`.

**Critical detail:** In Next.js 14, the prop is `reset` (renamed to `unstable_retry` in v16.2+). The existing `src/app/(main)/error.tsx` uses `reset` — all new error boundaries must follow this exact signature. [CITED: nextjs.org/docs/app/api-reference/file-conventions/error]

```tsx
// src/app/(main)/repairer/error.tsx
"use client";

export default function RepairerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="grid h-screen w-screen place-items-center bg-stone-50">
      <div className="text-center">
        <p className="text-sm text-stone-700 mb-2">
          Couldn&apos;t load the repair queue. Check your connection.
        </p>
        <button
          onClick={reset}
          className="text-sm text-amber-600 underline underline-offset-2 hover:text-amber-700"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
```

### Pattern 3: Global Error Boundary (global-error.tsx)

**What:** Catches errors in the root layout/template. Must define its own `<html>` and `<body>` tags since it replaces the root layout entirely. Must be a Client Component.

```tsx
// src/app/global-error.tsx
"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-stone-50 text-stone-950 antialiased">
        <div className="grid h-screen w-screen place-items-center">
          <div className="text-center max-w-md px-6">
            <h1 className="text-lg font-semibold text-stone-900 mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-stone-500 mb-4">
              An unexpected error occurred. Please refresh the page to continue.
            </p>
            <button
              onClick={reset}
              className="text-sm text-amber-600 underline underline-offset-2 hover:text-amber-700"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
```

### Pattern 4: Component-Level Error + Loading + Empty States

**What:** Individual components (RepairerQueueTable, AdminStatsGrid, LeaderboardTable) already handle their own loading/error/empty states. This phase ensures all components cover all three states.

**Existing pattern (RepairerQueueTable.tsx):**
```tsx
// Three-state rendering pattern (already exists, extend for other components)
export function RepairerQueueTable({ data, isLoading, error, onRetry }: Props) {
  // ERROR state
  if (error) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-stone-500">Couldn't load the dashboard.</p>
        {onRetry && (
          <button onClick={onRetry} className="text-sm text-amber-600 underline mt-2">
            Refresh the page
          </button>
        )}
      </div>
    );
  }

  return (
    <Table>
      <TableBody>
        {/* LOADING state */}
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
        ) : !data || data.length === 0 ? (
          /* EMPTY state */
          <TableRow>
            <TableCell colSpan={6} className="text-center py-12">
              <p className="text-sm font-semibold text-stone-700">No issues to repair</p>
              <p className="text-xs text-stone-500 mt-1">All reported issues have been claimed or resolved.</p>
            </TableCell>
          </TableRow>
        ) : (
          /* DATA state */
          data.map(issue => <DataRow key={issue.id} issue={issue} />)
        )}
      </TableBody>
    </Table>
  );
}
```

### Pattern 5: Idempotent Seed with Helper Functions

**What:** The existing seed script is idempotent (delete before re-insert). Extend with helper functions following the existing `uploadSeedPhotos()` pattern.

**Existing pattern to follow:**
```typescript
// prisma/seed.ts existing structure
async function main() {
  // Phase 1: Categories (upsert)
  // Phase 2: Users (upsert)
  // Phase 3: Photos (uploadSeedPhotos helper)
  // Phase 4: Issues (deleteMany + createMany)

  // Phase 5-9: NEW - helper functions for relational data
  const issueIds = await prisma.issue.findMany({ select: { id: true } });
  await seedUpvotes(issueIds, userIds);
  await seedStatusHistory(issueIds, userIds);
  await seedClaims(issueIds, userIds);
  await seedXP(userIds);
  await seedBadges(userIds);
}

// New helper: seedUpvotes
async function seedUpvotes(issues: { id: string }[], userIds: string[]) {
  await prisma.upvote.deleteMany();
  const verifiedIssues = issues.filter(/* issues that should have upvotes */);
  // Insert 3 upvotes from unique users per issue
}

// New helper: seedStatusHistory
async function seedStatusHistory(issues: { id: string }[], userIds: string[]) {
  await prisma.statusHistory.deleteMany();
  // Create transition records for every status change
}
```

### Anti-Patterns to Avoid

- **Don't redirect on auth error:** D-10 mandates informational messages, not redirects. The user chose to navigate there.
- **Don't create shared loading/error components prematurely:** Three routes with modest state coverage — inline patterns in each file are fine. Premature abstraction creates coupling.
- **Don't use `error.message` in production error.tsx UI:** Next.js 14 strips server error messages in production — use static copy like "Couldn't load the dashboard."
- **Don't use `loading.tsx` skeleton and inline skeleton simultaneously:** If a route has `loading.tsx`, the page component should NOT show its own loading state for the initial fetch. The `loading.tsx` covers initial load; inline skeletons handle revalidation.
- **Don't forget `"use client"` on error.tsx:** Error boundaries MUST be Client Components. Missing this causes build failures.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Loading UI for route segments | Custom loading spinner | `loading.tsx` file convention | Next.js automatically wraps route in Suspense; no manual `<Suspense>` needed |
| Error boundary for route segments | Custom React error boundary | `error.tsx` file convention | Next.js provides built-in error boundary with `reset` recovery; custom boundary loses RSC integration |
| Root-level error catchall | Wrapping layout in try/catch | `global-error.tsx` file convention | Catches errors in root layout that `error.tsx` cannot reach |
| Error recovery | `window.location.reload()` | Next.js `reset()` function | `reset()` re-fetches and re-renders the segment without full page reload |
| Skeleton shimmer animation | CSS keyframes from scratch | shadcn `Skeleton` (`animate-pulse`) | Already installed; `bg-stone-200` matches design system; consistent with existing use |
| Idempotent seeding | Check-exists-then-skip logic | `deleteMany` + `createMany` / `upsert` | Simpler, race-condition-free; delete-then-insert handles schema changes automatically |
| Build-time env validation | Runtime `process.env.X` checks | `@t3-oss/env-nextjs` | Already installed; catches missing env vars at build time, not runtime crash |

**Key insight:** Next.js provides first-class conventions for loading (`loading.tsx`) and error (`error.tsx`) states. Every route segment automatically gets Suspense and Error Boundary wrappers — don't fight this with custom solutions. The existing codebase already uses both conventions correctly.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Build/seed/next | ✓ | v26.3.0 | — |
| pnpm | Package management | ✓ | 11.7.0 | — |
| Git | Vercel deploy trigger | ✓ | 2.54.0 | — |
| Vercel CLI | Manual deploy option | ✓ | 54.14.2 | Vercel Dashboard (Git integration) |
| Supabase CLI | DB management | ✗ | — | Supabase Dashboard |
| PostgreSQL (Supabase) | Database | ✓ (remote) | — | — |
| Supabase Storage | Seed photo uploads | ✓ (remote) | — | — |
| Prisma CLI | Migrations, seed | ✓ | 6.19.3 | npx prisma |
| tsx | Seed script runner | ✓ | ^4.22.4 | — |

**Missing dependencies with no fallback:**
- None — all dependencies available (remote services accessed via SDK)

**Missing dependencies with fallback:**
- Supabase CLI → Supabase Dashboard (all operations available via web UI)

### Build Readiness Notes

The following issues surfaced during environment check and must be addressed before INFR-01 is satisfied:

1. **pnpm build blocked:** pnpm 11 requires `pnpm approve-builds` for `@google/genai` and `protobufjs` native builds. Run `pnpm approve-builds` before `pnpm build`. [Environment check, 2026-06-29]
2. **RESEND_API_KEY not validated in env.ts:** `src/lib/services/email.service.ts` reads `process.env.RESEND_API_KEY` but `src/lib/env.ts` does not validate it. This is a build warning that D-21 mandates must be fixed. Add RESEND_API_KEY to the server schema in env.ts. [Codebase analysis]

## Common Pitfalls

### Pitfall 1: RESEND_API_KEY Missing from env.ts Validation

**What goes wrong:** `pnpm build` will fail or warn because `@t3-oss/env-nextjs` validates environment variables at build time, but RESEND_API_KEY is not in the validation schema. The email service creates a Resend client at import time (`new Resend(process.env.RESEND_API_KEY!)`), so a missing key causes runtime crashes.

**Why it happens:** `resend` and notification features were added in Phase 5; the env.ts validation was not updated to include RESEND_API_KEY.

**How to avoid:** Add `RESEND_API_KEY: z.string().min(1)` to the `server` object in `src/lib/env.ts` and to the `runtimeEnv` mapping.

**Warning signs:** Build error mentioning missing RESEND_API_KEY in env validation; email sending silently fails in production.

### Pitfall 2: Upvote Unique Constraint Violations in Seed

**What goes wrong:** The `Upvote` model has `@@unique([userId, issueId])`. If the seed script tries to insert the same user upvoting the same issue twice, Prisma throws a unique constraint violation and the seed fails.

**Why it happens:** Random assignment of upvoters without tracking which pairs have already been created.

**How to avoid:** Maintain a `Set<string>` of `${userId}:${issueId}` pairs created so far. Check before each insert. Alternatively, delete all upvotes first (`deleteMany()`), then insert known pairs.

**Warning signs:** `Unique constraint failed on the fields: (userId,issueId)` during seed.

### Pitfall 3: Skeleton Flicker from Double Loading States

**What goes wrong:** Both `loading.tsx` AND the page component's `isLoading` check show skeletons simultaneously, causing a visual flicker or double skeleton flash.

**Why it happens:** `loading.tsx` renders immediately during navigation. When the page component mounts and SWR's initial state is `isLoading: true`, the inline skeletons also render. The browser may show a brief flash between the two.

**How to avoid:** `loading.tsx` provides full-page skeleton structure (layout shell). Page components should NOT check `isLoading` for their own initial render — only for subsequent revalidation (use `isValidating` for data updates). However, since the existing components already use `isLoading`, the pragmatic fix is: ensure `loading.tsx` skeleton structure visually matches the page component skeleton structure so the transition is seamless.

**Warning signs:** Brief unstyled flash during navigation; two different skeleton layouts appearing in sequence.

### Pitfall 4: Global Error Missing Inter Font

**What goes wrong:** `global-error.tsx` must define its own `<html>` and `<body>` tags. If it doesn't include the Inter font import, the error page renders in system default font, looking broken and amateur.

**Why it happens:** `global-error.tsx` replaces the root layout entirely — it doesn't inherit layout.tsx's `<html className={inter.variable}>` setup.

**How to avoid:** Include the Inter font initialization in `global-error.tsx`. Import Inter from `next/font/google` and apply it to the `<body>` and `<html>` tags matching the root layout.

**Warning signs:** Error page uses Times New Roman or system serif font; looks unstyled.

### Pitfall 5: Vercel Serverless Function Timeout on Seed

**What goes wrong:** The seed script runs as a separate process (`npx prisma db seed`), not as a serverless function. This is correct. But if someone accidentally imports the seed script or triggers it via an API route, Vercel's 10s function timeout kills it mid-execution.

**Why it happens:** Vercel Hobby plan: 10s max function duration. Seed with Supabase Storage uploads takes longer.

**How to avoid:** Keep the seed script as a CLI-only operation (`npx prisma db seed`). Never expose seed via API route. The D-22 decision (no auto-seed hooks) already prevents this.

**Warning signs:** Seed script "hangs" or returns 504 when called via API route.

### Pitfall 6: pnpm Build Blocked by Unapproved Native Modules

**What goes wrong:** pnpm 11+ requires explicit approval for packages with native build scripts (`@google/genai`, `protobufjs`). Without running `pnpm approve-builds`, `pnpm build` fails during install phase.

**Why it happens:** pnpm security hardening — native build scripts can execute arbitrary code.

**How to avoid:** Run `pnpm approve-builds` and approve `@google/genai` and `protobufjs`. This is a one-time setup per environment.

**Warning signs:** `ERR_PNPM_IGNORED_BUILDS` error during `pnpm install` or `pnpm build`; `next build` never reaches the build phase.

## Code Examples

### Seed Script: Complex Relational Data Pattern

```typescript
// prisma/seed.ts — NEW helper functions added after existing Phase 4

async function seedUpvotes(
  issueIds: string[],
  userIds: string[],
  verifiedIssueIds: string[]
) {
  await prisma.upvote.deleteMany();
  console.log("👍 Creating upvote chains...");

  const upvotes: { userId: string; issueId: string; lat: number; lng: number }[] = [];
  const used = new Set<string>();

  for (const issueId of verifiedIssueIds) {
    // Pick 3 unique users per issue
    const shuffled = [...userIds].sort(() => Math.random() - 0.5);
    let count = 0;
    for (const userId of shuffled) {
      if (count >= 3) break;
      const key = `${userId}:${issueId}`;
      if (used.has(key)) continue;
      used.add(key);
      // Use the issue's approximate location
      upvotes.push({ userId, issueId, lat: 19.05 + jitter(), lng: 72.84 + jitter() });
      count++;
    }
  }

  await prisma.upvote.createMany({ data: upvotes });
  console.log(`  ✓ ${upvotes.length} upvotes across ${verifiedIssueIds.length} issues`);
}
```

### Seed Script: XP History Pattern

```typescript
async function seedXP(userIds: string[], topUserIds: [string, string, string]) {
  await prisma.xpHistory.deleteMany();

  // Graduated XP: 150 / 100 / 50 per D-04
  const XP_AMOUNTS = [150, 100, 50];
  const xpRecords: { userId: string; amount: number; source: string; issueId?: string }[] = [];

  for (let i = 0; i < 3; i++) {
    const userId = topUserIds[i];
    const total = XP_AMOUNTS[i];
    // Distribute across multiple sources
    xpRecords.push({ userId, amount: 30, source: "RESOLVE" });
    xpRecords.push({ userId, amount: 10, source: "REPORT" });
    xpRecords.push({ userId, amount: 20, source: "VERIFIED_BONUS" });
    xpRecords.push({ userId, amount: 5, source: "UPVOTE" });
    // Fill remaining XP with REPORT entries
    const remaining = total - 65;
    if (remaining > 0) {
      const reports = Math.floor(remaining / 10);
      for (let r = 0; r < reports; r++) {
        xpRecords.push({ userId, amount: 10, source: "REPORT" });
      }
    }
  }

  await prisma.xpHistory.createMany({ data: xpRecords });

  // Update User.xp totals
  for (let i = 0; i < 3; i++) {
    await prisma.user.update({
      where: { id: topUserIds[i] },
      data: { xp: XP_AMOUNTS[i] },
    });
  }
}
```

### Env Validation Fix (RESEND_API_KEY)

```typescript
// src/lib/env.ts — add RESEND_API_KEY to server schema

server: {
  // ... existing vars ...
  GEMINI_API_KEY: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),  // ← ADD THIS
},
// ... and to runtimeEnv:
runtimeEnv: {
  // ... existing ...
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  RESEND_API_KEY: process.env.RESEND_API_KEY,  // ← ADD THIS
},
```

### Demo Script Format (D-17)

The demo script should use a scannable table format for rehearsal:

```markdown
## docs/DEMO-SCRIPT.md — Table Format

| Time | Who | Action | What to Say | Fallback |
|------|-----|--------|-------------|----------|
| 0:00-0:10 | Priya (citizen) | Open app → see heatmap | "This is Amend — every dot is a real civic issue..." | Preload tab |
| 0:10-0:30 | Priya | Click Report → photo → AI categorize → confirm | "Watch how fast AI categorizes this..." | Show pre-gen AI result |
| 0:30-0:40 | Priya | Upvote nearby issue | "3 upvotes from neighbors → issue becomes Verified..." | Skip if GPS fails |
| ... | ... | ... | ... | ... |
```

## Demo Script Structure (D-11 to D-17)

The demo script should follow this arc:

1. **Map opening (10s):** Show heatmap density, colored pins, filter chips. Narration: "This is Amend — a living map of civic issues in Mumbai."
2. **Live report (15-20s):** Upload photo → AI categorizes in <3s → pin appears → heatmap responds.
3. **Live upvote (10s):** Click upvote on nearby issue → proximity check passes → upvote count increments.
4. **Map tour (15s):** Walk through seeded states — show REPORTED (orange), VERIFIED (blue), IN_PROGRESS, RESOLVED (green) pins. Filter by category.
5. **Sign out → Sign in as repairer (5s transition).**
6. **Repairer dashboard (15s):** Show repair queue, claim flow from seeded state, overdue badges.
7. **Sign out → Sign in as admin (5s transition).**
8. **Admin dashboard (15-20s):** Show stats, Civic Health Score per zone, generate AI Insights.
9. **Complaint letter (10s):** From info window, generate formal complaint letter.
10. **Map closing (5s):** Return to map. "Amend turns every citizen into a civic sensor."

Total: ~75-90s per D-15.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@google/generative-ai` SDK | `@google/genai` unified SDK | Aug 2025 (old SDK EOL) | Already migrated; no change needed in Phase 6 |
| Google Maps `HeatmapLayer` (visualization lib) | deck.gl `HeatmapLayer` via `@deck.gl/google-maps` | May 2025 (deprecated) | Already migrated; no change needed |
| `next-auth@v4` (Pages Router) | `next-auth@v5` (App Router) | 2024 | Already using v5 beta; no change needed |
| Manual env var checking | `@t3-oss/env-nextjs` type-safe validation | 2024 | Already using; needs RESEND_API_KEY addition |
| Next.js 14 error `reset` prop | Next.js 16 `unstable_retry` prop | 2025 (v16) | **Stay on `reset`** — project uses Next.js 14.2.25 |

**Deprecated/outdated:**
- `@google/generative-ai`: EOL Aug 31, 2025 — project already migrated to `@google/genai`
- Google Maps `visualization.HeatmapLayer`: Removal May 2026 — project already uses deck.gl
- `next-auth@v4`: No App Router support — project already on v5 beta
- `@react-email/components`: Unified into `react-email` v4 — project already on react-email ^6.6.5

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The existing `error.tsx` at `src/app/(main)/` uses `reset` prop (not `unstable_retry`) — confirmed by codebase read | Architecture Patterns | If Next.js 14 API differs, error boundaries won't compile. VERIFIED: codebase uses `reset` and compiles. |
| A2 | Vercel auto-detects Next.js 14 and runs `next build` with pnpm — confirmed by Vercel docs | Vercel Deployment | If Vercel doesn't support pnpm, need to switch to npm. Low risk — Vercel has supported pnpm since 2022. |
| A3 | `@t3-oss/env-nextjs` validates at build time and fails if RESEND_API_KEY is missing from schema — confirmed by codebase read | Build Readiness | If validation is runtime-only, missing key would be a runtime error, not build error. MEDIUM CONFIDENCE — needs verification post-fix. |
| A4 | Seed script helper functions (`seedUpvotes`, `seedXP`, etc.) can reuse existing `prisma` and `supabase` clients without re-importing | Seed Script | If there are scoping or import issues, each helper needs its own imports. LOW risk — TypeScript modules work correctly. |
| A5 | `global-error.tsx` needs Inter font to match app appearance — training knowledge | Global Error | If Next.js 14 global-error behaves differently than documented, font may not apply. VERIFIED: nextjs.org docs confirm global-error must provide its own `<html>`/`<body>`. |

**Confidence note:** Claims A1, A2, A5 are verified via codebase reads or official docs. A3 and A4 are moderate confidence — verify after implementing.

## Open Questions

1. **Does `pnpm build` currently produce any warnings besides the RESEND_API_KEY gap?**
   - What we know: Build is blocked by pnpm `approve-builds` requirement; once resolved, may surface additional warnings.
   - What's unclear: Whether there are unused variables, missing dependency warnings, or other build-time issues.
   - Recommendation: Run `pnpm build` after fixing pnpm and RESEND_API_KEY to collect the full warning list; fix all before declaring D-21 satisfied.

2. **Do resolution photos exist to seed?**
   - What we know: The seed script needs actual photo files for resolution photos (D-03). The existing public/seed-photos/ directory may not contain resolution-specific photos.
   - What's unclear: Whether they should be the same as report photos, or distinct "after" photos showing fixed issues.
   - Recommendation: For hackathon demo, reuse existing seed photos but upload them to a dedicated `seed-resolution-photos` prefix in Supabase Storage. Distinctly name them to show them as "after" photos in the UI.

3. **Which 2 issues should be RESOLVED with photos vs which 2 should be IN_PROGRESS/claimed?**
   - What we know: D-02 specifies 2 claimed + 2 resolved with photos. Specific issues to assign these statuses to can be chosen by the planner.
   - What's unclear: Exact issue IDs. The seed script creates issues first, then assigns statuses.
   - Recommendation: Mark the first 2 VERIFIED issues as claimed (IN_PROGRESS), the next 2 as RESOLVED with photos. This provides a predictable, repeatable seed.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^4.1.9 |
| Config file | `vitest.config.ts` |
| Quick run command | `pnpm test` |
| Full suite command | `pnpm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| INFR-01 | `pnpm build` passes with zero errors/warnings | smoke | `pnpm build` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `pnpm build` (verify build still passes)
- **Per wave merge:** `pnpm build && pnpm test` (full regression)
- **Phase gate:** `pnpm build && pnpm test` green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `pnpm build` currently blocked — needs `pnpm approve-builds` for `@google/genai` and `protobufjs`
- [ ] `RESEND_API_KEY` missing from `src/lib/env.ts` validation — will cause build warning
- [ ] No Phase 6-specific test files exist — Phase 6 is polish/deploy; no new business logic requiring unit tests
- [ ] No build smoke test in test suite — build verification is manual (`pnpm build` command)

*(For polish/deploy phases, existing test suite coverage of business logic is sufficient. The phase gate is a clean build + existing tests passing.)*

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No (unrelated) | Managed by NextAuth v5 — no changes in this phase |
| V3 Session Management | No (unrelated) | JWT strategy already configured — no changes |
| V4 Access Control | No (unrelated) | Role checks at page component level — no middleware changes |
| V5 Input Validation | No (unrelated) | Zod validation in server actions — no new inputs |
| V6 Cryptography | No (unrelated) | No new crypto requirements |
| V7 Error Handling | Yes | error.tsx boundaries ensure no stack traces leak to UI in production |
| V11 Environmental Security | Yes | @t3-oss/env-nextjs validates all env vars at build time; RESEND_API_KEY gap fixed in this phase |

### Known Threat Patterns for Next.js + Vercel Deploy

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Environment variable leakage via client bundle | Information Disclosure | `NEXT_PUBLIC_` prefix gates client vars; all others are server-only. RESEND_API_KEY is server-only (correct). |
| Error stack traces in production error pages | Information Disclosure | Next.js 14 strips server error messages in production; error.tsx uses static copy, not `error.message`. |
| Vercel env var exposure in build logs | Information Disclosure | Vercel encrypts env vars at rest; use Vercel Dashboard (not CLI `--env` flags) for sensitive values. |
| Supabase service role key in client bundle | Elevation of Privilege | `SUPABASE_SERVICE_ROLE_KEY` is server-only (not `NEXT_PUBLIC_`); used only in seed script and server actions. |
| Unapproved native builds (supply chain) | Tampering | pnpm `approve-builds` gates native code execution; only approved packages (`@google/genai`, `protobufjs`) run build scripts. |

## Sources

### Primary (HIGH confidence)
- [Context7: /vercel/next.js] — Next.js error.tsx, global-error.tsx, loading.tsx file conventions; error boundary patterns; `reset`/`unstable_retry` props
- [Context7: /prisma/prisma] — Prisma seed script patterns; `createMany`; `upsert`; idempotent seeding; relational data seeding
- [Vercel Docs] — Environment variables configuration; deployment methods; framework auto-detection for Next.js
- [Next.js Docs (nextjs.org)] — error.js API reference; global-error.js; deploying Next.js; loading.js convention
- [Codebase: src/app/(main)/error.tsx] — Reference implementation for error boundaries (amber retry, reset prop)
- [Codebase: src/app/(main)/loading.tsx] — Reference implementation for loading states
- [Codebase: prisma/seed.ts] — Existing idempotent seed pattern; helper function structure
- [Codebase: src/components/dashboard/*.tsx] — Component-level loading/error/empty state patterns
- [Codebase: src/lib/env.ts] — Existing env var validation; identifies RESEND_API_KEY gap

### Secondary (MEDIUM confidence)
- [Codebase: vitest.config.ts] — Test framework configuration; test include patterns
- [Codebase: package.json] — Current dependency versions; build scripts; seed command config
- [Codebase: .env.example] — Complete list of required env vars for Vercel deployment
- [Codebase: src/lib/auth.ts] — NextAuth v5 JWT callback; role in session for demo role switching

### Tertiary (LOW confidence)
- [Training knowledge] — Demo script format recommendations (table format) [ASSUMED]
- [Training knowledge] — pnpm approve-builds behavior in pnpm 11 [ASSUMED]

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new packages; all existing dependencies verified
- Architecture: HIGH — Next.js conventions (loading.tsx, error.tsx) are well-documented and codebase already implements them
- Vercel deployment: HIGH — Vercel docs + Next.js docs both confirm auto-detection; project constraints already decided (D-19 through D-23)
- Seed script: HIGH — existing pattern is strong; Prisma docs confirm createMany/upsert patterns
- Demo script: MEDIUM — format recommendation is based on training knowledge; planner should iterate with user
- Pitfalls: HIGH — all six pitfalls verified against codebase or documentation

**Research date:** 2026-06-29
**Valid until:** 2026-07-13 (2 weeks — polish/deploy domain is stable)

## Key findings for planner

1. **Build blockers exist:** (a) pnpm `approve-builds` needed for `@google/genai` + `protobufjs`, (b) RESEND_API_KEY missing from `src/lib/env.ts` validation — both must be fixed before build passes.
2. **All patterns exist in codebase:** loading.tsx, error.tsx, skeleton, error/loading/empty states — follow existing implementations exactly. No new libraries or components needed.
3. **Seed extension follows existing organization:** Add `seedUpvotes()`, `seedStatusHistory()`, `seedClaims()`, `seedXP()`, `seedBadges()` helper functions to prisma/seed.ts — mirroring existing `uploadSeedPhotos()` pattern.
4. **No vercel.json needed:** Next.js 14 auto-detection handles build command, output directory, and function routing. Just set env vars in Vercel Dashboard.
5. **Demo script format:** Table format with columns: Time | Who | Action | What to Say | Fallback. Time-coded for rehearsal.
6. **Wave 0 tasks:** Fix build blockers, create loading/error/empty state files (8 new files), extend seed script, write demo script, verify `pnpm build` passes clean, deploy.
