# Phase 6: Polish + Deploy - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-29
**Phase:** 6-polish-deploy
**Areas discussed:** Seed demo completeness, Error & loading polish, Demo flow design, Vercel deployment config

---

## Seed Demo Completeness

| Option | Description | Selected |
|--------|-------------|----------|
| Full spectrum | Upvotes, StatusHistory, XP/XPHistory, Badges/UserBadges, claims, resolution photos | ✓ |
| Medium depth | Upvotes on some, StatusHistory for major transitions, XP for top users, badges for one, claims on a few | |
| Minimal | Keep ~40 issues, add claims only | |

**User's choice:** Full spectrum (Recommended)
**Notes:** Seed script becomes comprehensive — creates a complete demo-ready world in one command.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Demo-ready | 6+ verified, 2 claimed, 2 resolved with photos, 2 users with badges, graduated XP, full StatusHistory | ✓ |
| Minimal chains | 1-2 verified, 1 claimed, 1 resolved, 1 badge | |

**User's choice:** Demo-ready (Recommended)
**Notes:** Pre-built state should be rich enough that the demo can start immediately showing all statuses, badge pools, and a meaningful leaderboard.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Seed resolution photos | Upload actual photos to Supabase Storage | ✓ |
| Placeholder URLs only | Use placeholder image URLs | |

**User's choice:** Seed resolution photos (Recommended)
**Notes:** Resolution photos uploaded to Supabase seed bucket. Real photos > placeholders for demo credibility.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Graduated XP | Top 150, second 100, third 50 XP | ✓ |
| Even XP spread | All users ~25-75 XP | |

**User's choice:** Graduated XP (Recommended)
**Notes:** Creates a meaningful leaderboard with clear top contributors. Rewards quality reporting perception.

---

| Option | Description | Selected |
|--------|-------------|----------|
| 2 users with badges | Citizen (Road Watcher + Community Hero) and repairer (City Fixer) | ✓ |
| 1 user, 1 badge | One citizen with Community Hero | |

**User's choice:** 2 users with badges (Recommended)
**Notes:** Demonstrates both badge pools without saturating the badge surface.

---

## Error & Loading Polish

| Option | Description | Selected |
|--------|-------------|----------|
| Skeleton components | shadcn Skeleton cards/rows, amber shimmer | ✓ |
| Simple text/spinner | Centered text like existing map loading.tsx | |

**User's choice:** Skeleton components (Recommended)
**Notes:** Matches amber accent system. Skeletons show page structure immediately for calmer transitions.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Every data route | error.tsx at /repairer, /admin, /leaderboard + global-error.tsx | ✓ |
| Dashboards only | error.tsx only at /repairer and /admin | |

**User's choice:** Every data route (Recommended)
**Notes:** Plus global-error.tsx at root for unhandled crashes. No dead ends anywhere.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Every data view | Dedicated empty state component per route | ✓ |
| Bare minimum | Zero values render as-is | |

**User's choice:** Every data view (Recommended)
**Notes:** Repairer "no issues" celebrates the win. Leaderboard "be the first" invites participation. Admin dashboard renders zeros naturally.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Inform + sign-in link | Show role-required message with sign-in CTA | ✓ |
| Redirect to home | Silently redirect unauthorized users | |

**User's choice:** Inform + sign-in link (Recommended)
**Notes:** User's intent is respected — they chose to navigate there. Error message explains what's needed.

---

## Demo Flow Design

| Option | Description | Selected |
|--------|-------------|----------|
| Map-centric citizen→repairer→admin | Start on map, show all roles flowing from the map surface | ✓ |
| Admin-first overview | Admin dashboard first, drill into map, then citizen/repairer | |

**User's choice:** Map-centric citizen→repairer→admin (Recommended)
**Notes:** The map IS the product. The demo reinforces this by starting and ending on the map.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Report + upvote live | 2 live actions: report new issue (AI categorize) + upvote (proximity check) | ✓ |
| Narrated tour only | All state pre-seeded, no live actions | |

**User's choice:** Report + upvote live (Recommended)
**Notes:** Balances "live magic" with reliability. Two carefully chosen actions that showcase the core interaction model.

---

| Option | Description | Selected |
|--------|-------------|----------|
| All of the above | AI categorization, heatmap shift, Civic Health Score, complaint letter, badges/XP | ✓ |
| Heatmap + AI only | Focus on heatmap and AI categorization | |

**User's choice:** All of the above (Recommended)
**Notes:** Each wow moment gets a brief pause for impact during the demo.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Pre-generated AI fallback | Show pre-generated result with contextual note if live AI fails | ✓ |
| Skip and pivot | Skip AI-dependent parts, show other features | |

**User's choice:** Pre-generated AI fallback (Recommended)
**Notes:** Seed script stores a fallback categorization result per category. Demo never stalls.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Tight 75-90s | Report 15-20s, upvote 10s, map tour 15s, repairer 15s, admin 15-20s, letter 10s | ✓ |
| Relaxed 2+ min | More commentary, slower pacing | |

**User's choice:** Tight 75-90s (Recommended)
**Notes:** Rehearsed pacing. Each section has a time budget.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Single user, switch roles | One Chrome profile, sign out/in as different roles | ✓ |
| 3 browsers, 3 roles | Separate browser profiles pre-signed-in | |

**User's choice:** Single user, switch roles (Recommended)
**Notes:** Sign-out/sign-in is part of the flow — shows auth system working. One browser, simpler setup.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Write demo script file | docs/DEMO-SCRIPT.md with step-by-step timing and narration | ✓ |
| Notes in CONTEXT.md only | Checklist embedded in context | |

**User's choice:** Write demo script file (Recommended)
**Notes:** Full rehearsal guide — steps, timings, what to click, what to say, fallback instructions.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Nice-to-have, skip if tight | Show Unclaim + Reopen if time allows, skip if behind | ✓ |
| Show them | Include as core demo steps | |

**User's choice:** Nice-to-have, skip if tight (Recommended)
**Notes:** Powerful demos but add complexity. Optional ~10s addition.

---

## Vercel Deployment Config

| Option | Description | Selected |
|--------|-------------|----------|
| No config needed | Next.js 14 auto-detection, no vercel.json | ✓ |
| Add vercel.json | Explicit build command, regions, env | |

**User's choice:** No config needed (Recommended)
**Notes:** Vercel's Next.js auto-detection handles everything. Push to Git → auto-deploy.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Manual in Vercel dashboard | All 11 env vars set in Settings → Environment Variables | ✓ |
| Vercel CLI env pull/push | Sync from .env.local via CLI | |

**User's choice:** Manual in Vercel dashboard (Recommended)
**Notes:** Documented list matches .env.example. One-time setup before first deploy.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Local build check then push | `pnpm build` locally, verify zero errors/warnings, then push to deploy | ✓ |
| Deploy then fix | Push first, fix build errors on Vercel | |

**User's choice:** Local build check then push (Recommended)
**Notes:** Build must pass clean. Any warning is a blocker.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Manual post-deploy seed | `npx prisma db push && npx prisma db seed` once after first deploy | ✓ |
| Auto-seed on deploy | Build hook or postinstall that auto-runs seed | |

**User's choice:** Manual post-deploy seed (Recommended)
**Notes:** One-time step. Idempotent script. Too risky to auto-seed on every deploy.

---

## the agent's Discretion

- Skeleton component implementation — which shadcn Skeleton variants for cards vs table rows vs insight cards
- Empty state component design — icon choice, message copy, shared component vs inline
- Exact Supabase Storage path for seed resolution photos
- Seed script refactoring — helper functions per data type or inline
- Global error boundary design — message, whether to include "Go home" CTA
- Demo script formatting — table vs numbered steps vs time-coded sections
- Any shadcn components needed for loading/error states (likely none beyond existing Skeleton)
- Build warning resolution — fix any existing warnings from `pnpm build`

## Deferred Ideas

- PDF export for complaint letters (ENH-01 — v2)
- Supabase Realtime live map pin updates (RT-01 — v2)
- PWA manifest for mobile home screen install (ENH-03 — v2)
- CSV export of all open issues by zone (ADM-02 — v2)
- Seasonal/monsoon predictor in AI Insights (ADM-01 — v2)
- Spam moderation tools (ADM-03 — v2)
- Cron job to prevent Supabase free tier pausing (post-hackathon)
