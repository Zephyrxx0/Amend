# Phase 6: Polish + Deploy - Context

**Gathered:** 2026-06-29
**Status:** Ready for planning

## Phase Boundary

Phase 6 is the final Day 5 polish pass — production deployment, comprehensive seed data for all role-based demo flows, polished error/loading states throughout the app, and a rehearsed 60-90s E2E demo. No new features. The map remains the primary product surface; dashboards, leaderboard, and all existing routes get loading, error, and empty state treatment to ensure no dead ends during the demo.

## Implementation Decisions

### Seed Demo Completeness

- **D-01:** Full-spectrum seed: the seed script creates not just issues and users, but also upvote chains, status history records, XP/XPHistory, badges/UserBadges, claims on issues, and resolution photos. A single `npx prisma db push && npx prisma db seed` run produces a demo-ready database.
- **D-02:** Demo-ready pre-built state density:
  - 6+ issues with exactly 3 upvotes each (→ auto-transitioned to Verified)
  - 2 issues claimed by repairers (In Progress status)
  - 2 issues fully resolved with resolution photos + AI verification metadata in StatusHistory
  - 2 users with 2+ badges each (one citizen pool: Road Watcher + Community Hero; one repairer pool: City Fixer)
  - Top 3 users with graduated XP (150 / 100 / 50)
  - StatusHistory records for every transition on seeded issues
- **D-03:** Resolution photos are uploaded to Supabase Storage during seed (not placeholder URLs). A dedicated subdirectory or prefix in the seed bucket.
- **D-04:** XP is graduated, not random: top reporter at 150 XP, second at 100 XP, third at 50 XP. Other users at 0-25 XP. This creates a meaningful leaderboard.
- **D-05:** Badges are seeded for exactly 2 users: one citizen (Road Watcher + Community Hero), one repairer (City Fixer). This demonstrates both pools without saturating the badge surface.

### Error & Loading Polish

- **D-06:** Loading states use shadcn Skeleton components (already installed). Dashboard stats get skeleton cards, tables get 3-5 skeleton rows. Matches the amber accent system — skeleton shimmer uses `bg-stone-200` with existing styles. No custom loading animation components needed.
- **D-07:** `loading.tsx` files at every route that fetches data:
  - `src/app/(main)/repairer/loading.tsx` — skeleton table rows
  - `src/app/(main)/admin/loading.tsx` — skeleton stat cards + skeleton insight cards
  - `src/app/(main)/leaderboard/loading.tsx` — skeleton table rows
  - `src/app/(main)/loading.tsx` — already exists (map loading)
- **D-08:** `error.tsx` files at every data route:
  - `src/app/(main)/repairer/error.tsx` — "Couldn't load repair queue" + retry button
  - `src/app/(main)/admin/error.tsx` — "Couldn't load admin dashboard" + retry button
  - `src/app/(main)/leaderboard/error.tsx` — "Couldn't load leaderboard" + retry button
  - `src/app/(main)/error.tsx` — already exists (map error)
  - `src/app/global-error.tsx` — root-level catch-all for unhandled crashes
  All error states follow the existing map error.tsx pattern: centered text, amber retry button, `reset` function from Next.js error boundary.
- **D-09:** Dedicated empty state for every data view:
  - Repairer dashboard: "No issues need attention — great work!" with a check icon
  - Admin dashboard: zero values render naturally (0 open, 0 resolved). Insights panel shows "Generate Insights" button only if issues exist; otherwise "No issues to analyze"
  - Leaderboard: "Be the first to contribute! Report an issue to appear here"
  Empty states are quiet, informational, and use the amber accent for any CTA text.
- **D-10:** Auth errors on protected routes: unauthenticated user hitting `/repairer` or `/admin` sees "Sign in as a repairer/admin to access this page" with a sign-in link. Citizen hitting `/repairer` sees "Repairer access required — your role: Citizen". Not a redirect — the user chose to navigate there. The middleware remains permissive (NextAuth only); role checks happen at the page component level during data fetch.

### Demo Flow Design

- **D-11:** Map-centric narrative arc: start on the map (show heatmap density, colored pins, filter chips working) → citizen reports a new issue live (photo → AI categorization → pin appears → heatmap responds) → citizen upvotes an existing issue (shows proximity check) → map tour of seeded states → repairer dashboard (queue, claim flow shown from seeded state) → admin dashboard (stats, Civic Health Score, generate AI Insights) → complaint letter generated from info window. Back to map as closing shot.
- **D-12:** Two live actions during the demo: (1) report a new issue with AI categorization in <3s, and (2) upvote an existing issue with proximity check. Everything else is shown from pre-seeded state. This balances "live magic" with reliability.
- **D-13:** Highlight "wow" moments: AI categorization speed, heatmap density shift after new report, Civic Health Score per zone with color-coding, complaint letter generated in seconds, badges/XP visible on leaderboard. Each moment gets a brief pause for impact.
- **D-14:** Pre-generated AI fallback: if the live Gemini call fails during the demo (rate limit, network), show a pre-generated categorization result with a brief "AI would return this result" contextual note. Demo continues without pause. The seed script stores a fallback categorization result per category for this purpose.
- **D-15:** Tight 75-90s pacing: report flow 15-20s, upvote 10s, map tour 15s, repairer dashboard 15s, admin dashboard 15-20s, complaint letter 10s. ~75-90s total with transitions.
- **D-16:** Single user, switch roles: one Chrome profile, pre-signed-in as demo citizen (Priya Sharma). During the demo, sign out and sign in as repairer (Suresh Kumar), then admin (Aditya Joshi). The sign-out/sign-in transition is part of the flow — shows the auth system working. All three demo accounts use the same Google OAuth flow (or are pre-connected accounts).
- **D-17:** Write `docs/DEMO-SCRIPT.md` with the step-by-step sequence, per-step timing, which user performs which action, what to say/show at each step, and fallback instructions. This is the rehearsal guide.
- **D-18:** Unclaim and Reopen are nice-to-have demo steps — show them if time allows (optional ~10s addition after repairer dashboard), skip if behind schedule. The features work regardless; the demo just doesn't need to show everything.

### Vercel Deployment

- **D-19:** No `vercel.json` needed. Next.js 14 auto-detection handles build command (`next build`), output directory (`.next`), and serverless function routing. Vercel's Git integration auto-deploys on push to main.
- **D-20:** All environment variables set manually in the Vercel project dashboard (Settings → Environment Variables). The complete list:
  - `DATABASE_URL`, `DIRECT_URL` (Supabase PostgreSQL)
  - `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` (NextAuth)
  - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` (Google Maps)
  - `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (Supabase)
  - `GEMINI_API_KEY` (Gemini AI)
  - `RESEND_API_KEY` (email)
  These are documented in `.env.example` (already exists and is accurate).
- **D-21:** Build verification: run `pnpm build` locally, verify zero errors and zero warnings. The build must pass clean before pushing to Vercel. Treat any build warning as a blocker.
- **D-22:** Database setup on deployed instance is a one-time manual step after first deploy: `npx prisma db push && npx prisma db seed`. No auto-seed hooks (too risky for production — ID conflicts, data loss on redeploy). The seed script remains idempotent (deletes issues before re-inserting).
- **D-23:** Supabase free tier pausing risk (PITFALLS.md #7): ensure someone visits the app or pings the database within 24 hours before the demo. No cron job needed for hackathon — just remember to visit the deployed app the day before.

### the agent's Discretion

- Skeleton component implementation — which shadcn Skeleton variants to use for cards vs table rows vs insight cards.
- Empty state component design — icon choice, message copy, whether it's a shared component or inline.
- Exact Supabase Storage path for seed resolution photos.
- Seed script refactoring — whether to add seed data inline or create helper functions for each data type (upvotes, XP history, badges, claims).
- Global error boundary design — what message to show, whether to include a "Go home" CTA.
- Demo script formatting — whether to use a table, numbered steps, or time-coded sections.
- Whether to install any additional shadcn components needed for loading/error states (likely none — Skeleton is already installed).
- Build warning resolution — any existing warnings that surface during `pnpm build` must be fixed as part of this phase.

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project intent & design
- `.planning/PROJECT.md` — Core value (heatmap), constraints (Day 5 polish only, no new features), hackathon timeline
- `PRODUCT.md` — Brand personality ("easy, convenient, minimal"), anti-references, design principles
- `DESIGN.md` — "Committed" color rule (amber), "Choreographed" motion, flat layouts
- `CONTEXT.md` — Ubiquitous language: Issue, Report, Upvote, Claim, Resolve, Citizen, Repairer, Admin, Dashboard, Civic Health Score

### Architecture Decision Records (locked)
- `docs/adr/0001-claim-resolve-lifecycle.md` — ADR-0001: Mandatory Claim + AI-verified Resolve. Seed must include claims and resolution photos matching this flow.
- `docs/adr/0002-reopen-resolved-issues.md` — ADR-0002: Reopen → Verified. Seeded status history must respect this.

### Prior phases (carries forward)
- `.planning/phases/05-dashboards-ai-features/05-CONTEXT.md` — D-01 through D-22+ locking dashboard architecture, complaint letter flow, AI insights, email notifications, admin role promotion, all existing routes, repairer/admin page patterns. All existing routes need loading/error/empty state treatment.
- `.planning/phases/04-sla-gamification/04-CONTEXT.md` — D-01 through D-15 locking SLA config, overdue display, XP model, badges, leaderboard. Seed script must create XP history and badges matching these decisions.
- `.planning/phases/03-verification-status-lifecycle/03-CONTEXT.md` — D-01 through D-13 locking upvote interaction, geolocation accuracy checks, claim/resolve flow, status guards, reopen behavior. Seed must create upvote chains and status history matching these patterns.
- `.planning/phases/02-ai-issue-reporting/02-CONTEXT.md` — D-01 through D-22 locking bottom sheet pattern, AI advisory (never gate), SWR+Server Actions, service layer, severity scale. Demo's live AI call follows the advisory pattern.
- `.planning/phases/01-foundation-map-core/01-CONTEXT.md` — D-01 through D-22 locking auth surface, roles, demo city (Mumbai), 6 categories, heatmap color (amber), filter chips, WebGL2 fallback. All D-xx decisions remain active constraints.

### Research
- `.planning/research/STACK.md` — Locked tech stack: Next.js 14.2.25, Prisma 6, NextAuth v5 beta, @vis.gl/react-google-maps, deck.gl, SWR, Zod, shadcn/ui, Tailwind
- `.planning/research/ARCHITECTURE.md` — Service layer pattern, SWR reads + Server Action writes, computed-not-stored, API route pattern
- `.planning/research/PITFALLS.md` — Pitfall #7 (Supabase free tier pausing — D-23 addresses), Pitfall #4 (Gemini rate limits during demo — D-14 fallback addresses), Pitfall #9 (NextAuth role in session — relevant to role switching during demo)

### Requirements traceability
- `.planning/REQUIREMENTS.md` — Phase 6 owns: INFR-01 (Deployed on Vercel with production build passing)
- `.planning/ROADMAP.md` — Phase 6 goal, success criteria (3)

### Demo
- `docs/DEMO-SCRIPT.md` — To be created by this phase (D-17). Step-by-step demo sequence with timings, role switches, and fallback instructions.

## Existing Code Insights

### Reusable Assets
- **`prisma/seed.ts`** — Existing seed script that seeds categories, users, and ~40 issues. Extend (not replace) with upvote chains, status history, XP/XPHistory, badges/UserBadges, claims, and resolution photo uploads. Existing `NEIGHBORHOODS`, `SEED_CATEGORIES`, `SEED_USERS`, and idempotent delete-and-reinsert pattern should be reused.
- **`src/app/(main)/loading.tsx`** — Reference implementation for loading states. Simple centered layout with text. New loading states for `/repairer`, `/admin`, `/leaderboard` follow this pattern but with skeleton components instead of text.
- **`src/app/(main)/error.tsx`** — Reference implementation for error boundaries. Centered layout, error message, amber retry button using Next.js `reset()` function. New error boundaries replicate this pattern with route-specific messages.
- **`src/components/ui/skeleton.tsx`** — shadcn Skeleton component already installed. Used for loading states in dashboards (stat cards, table rows, insight cards).
- **`src/components/dashboard/RepairerQueueTable.tsx`** — Has existing data fetch pattern. Add loading (skeleton rows), error (retry), and empty state (no issues message) handling.
- **`src/components/dashboard/AdminStatsGrid.tsx`** — Add loading (skeleton cards) and error handling. Zero values render naturally (no special empty state needed).
- **`src/components/dashboard/AIInsightsPanel.tsx`** — Already has generate/loading states for AI. Add error state for failed generation.
- **`src/components/gamification/LeaderboardTable.tsx`** — Already has loading/error patterns. Extend with empty state (no entries).
- **`src/middleware.ts`** — NextAuth middleware, currently permissive. No changes needed (D-10: role checks at page level, not middleware).
- **`src/lib/auth.ts`** — NextAuth configuration with role callbacks. Works as-is for role switching during demo (sign out → sign in picks up role from DB).
- **`src/lib/services/`** — All existing services (issue, verification, status, gamification, ai, dashboard, email). No new services needed — this phase polishes existing surfaces.
- **`next.config.mjs`** — Existing image remotePatterns for Google avatars, Supabase Storage, ui-avatars. No changes needed for Vercel deploy.

### Established Patterns
- **SWR for reads, Server Actions for writes** — Loading states derive from SWR's `isLoading`/`isValidating` flags. Error states derive from SWR's `error` object. No new data fetching patterns.
- **Single committed color (amber)** — Skeleton shimmer, error retry buttons, empty state CTAs all use amber-500 (#F59E0B). Error text uses stone-700 (matches existing map error.tsx).
- **Quiet UI — hide don't disable** — Empty states are shown when data is empty (not before fetch). Error states show a message + retry button. Loading states use skeletons (not spinners) for a calmer transition.
- **Full page pattern** — All routes use the `(main)` layout group with bg-stone-50, max-w-2xl centered layout. Loading/error/empty states render within this same layout.
- **Computed not stored** — No new database fields needed. Overdue status, Civic Health Score, and leaderboard rankings are computed. The seed script pre-populates computed-looking data (XP totals, badges, status history) that would normally be created organically.
- **Next.js error boundary pattern** — error.tsx at each route segment, client component with `reset` prop. Global catch-all via `global-error.tsx`. No custom error boundary components needed.
- **Server Action writes with graceful error handling** — Existing pattern: email failures are logged but don't block status transitions (Phase 5 D-16). No changes to this pattern.

### Integration Points
- **`src/app/(main)/repairer/loading.tsx`** — New file. Skeleton table rows (3-5 rows) matching the repairer queue table structure.
- **`src/app/(main)/repairer/error.tsx`** — New file. "Couldn't load repair queue. Check your connection." + amber retry button.
- **`src/app/(main)/admin/loading.tsx`** — New file. Skeleton stat cards + skeleton insight cards.
- **`src/app/(main)/admin/error.tsx`** — New file. "Couldn't load admin dashboard." + amber retry button.
- **`src/app/(main)/leaderboard/loading.tsx`** — New file. Skeleton table rows (5-10 rows) matching the leaderboard table.
- **`src/app/(main)/leaderboard/error.tsx`** — New file. "Couldn't load leaderboard." + amber retry button.
- **`src/app/global-error.tsx`** — New file. Root catch-all: "Something went wrong. Please refresh the page." + amber retry button.
- **`docs/DEMO-SCRIPT.md`** — New file. Step-by-step demo sequence per D-17.
- **`prisma/seed.ts`** — Extension points: add `seedUpvotes()`, `seedStatusHistory()`, `seedXP()`, `seedBadges()`, `seedClaims()`, `seedResolutionPhotos()` functions. The existing `main()` function orchestrates these in order.
- **Supabase Storage** — Seed bucket for resolution photos (reuses existing Supabase client from seed script).
- **Vercel Dashboard** — Manual environment variable configuration per D-20. No code changes needed for deploy.
- **Existing components** — `RepairerQueueTable`, `AdminStatsGrid`, `AIInsightsPanel`, `LeaderboardTable`, `CivicHealthScore`, `ComplaintLetterSheet` — all need loading/error/empty state additions in their SWR usage.

## Specific Ideas

- **The seed script IS the demo** — a single command creates a fully populated world. No manual data entry, no "pretend this issue is verified." The seed data tells the story: citizens reported problems, the community verified them, repairers fixed some, others still need attention. The heatmap reflects this story visually.
- **Loading states are polite, not flashy** — skeletons are the visual equivalent of "one moment please." No spinners, no progress bars, no "Loading..." text. The page structure is visible immediately (via skeleton) and fills in naturally. This keeps the app feeling fast even when data is loading.
- **Error states are recovery points, not dead ends** — every error.tsx has a retry button. No "contact support" or "something went wrong" alone — always an action the user can take. Auth errors inform and link to sign-in rather than redirecting — the user's intent is respected.
- **Empty states celebrate possibility** — "No issues need attention" is a win for a repairer. "Be the first to contribute" invites participation. Empty data isn't a failure state — it's the starting point of community engagement.
- **The demo script is for rehearsal, not reading** — DEMO-SCRIPT.md is step-by-step, timed, and includes what to SAY (not just what to click). It's the playbook for a confident, polished demo. Practice against it until the 90s budget feels generous.
- **Deployment is anti-climactic by design** — Vercel auto-deploys on push. No server configs, no CI/CD pipeline, no Docker builds. The complexity is in the seed data and polish, not the deploy step. Push to main, set env vars once, run seed once, done.
- **Polish is about removing friction, not adding flourish** — no new animations, no new components, no "delight" micro-interactions. Polish means: no white flash on load, no "undefined" in the UI, no unstyled error pages, no dead ends. The app should feel complete, not busy.

## Deferred Ideas

- PDF export for complaint letters (ENH-01 — v2)
- Supabase Realtime live map pin updates (RT-01 — v2)
- PWA manifest for mobile home screen install (ENH-03 — v2)
- CSV export of all open issues by zone (ADM-02 — v2)
- Seasonal/monsoon predictor in AI Insights (ADM-01 — v2)
- Spam moderation tools (ADM-03 — v2)
- Cron job to prevent Supabase free tier pausing (post-hackathon)

---

*Phase: 6-Polish + Deploy*
*Context gathered: 2026-06-29*
