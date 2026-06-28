# Phase 1: Foundation + Map Core - Research

**Researched:** 2026-06-29
**Domain:** Next.js 14 + Prisma + NextAuth v5 + deck.gl/Google Maps map foundation
**Confidence:** HIGH

## Summary

Phase 1 is the **architectural foundation** of Amend: the Next.js scaffold, Prisma + Supabase Postgres data model, NextAuth v5 with Google OAuth (JWT, role in session), and the public full-screen Mumbai map with a deck.gl `HeatmapLayer` overlay and `AdvancedMarker` pins. There are no writes in Phase 1 — only SWR reads from `/api/heatmap` and `/api/issues`. The product surface is the map; the heatmap is the "wow" moment that the demo hinges on.

The two non-obvious research areas flagged by the user are **deck.gl + Google Maps integration** and the **WebGL2 fallback strategy**. Both are now well-understood: the official pattern is a `<DeckGlOverlay>` child component that uses `useMap()` to grab the map instance and attaches a `GoogleMapsOverlay` via the Maps API `WebGlOverlayView`, with `interleaved: true` so the heatmap composites with map labels. The fallback is a `<ScatterplotLayer>` for the same data with amber dots and no gradient — visually quieter, no UI cue, no banner (D-22). The deck.gl docs themselves call out that `HeatmapLayer` GPU aggregation is limited on iOS Safari (falls back to 8-bit low-precision) and **not supported on some Android WebViews** — that is the failure mode WebGL2 detection guards against. The detection itself is one line: `canvas.getContext('webgl2')` returning non-null.

Everything else in Phase 1 is well-trodden Next.js 14 territory: shadcn/ui init + a few components, `next-auth@beta` with `jwt({ token, user })` + `session({ session, token })` callbacks that copy `role` through, and a Prisma schema with separate `lat Float` / `lng Float` columns (no PostGIS — Prisma still has no native support per issue #2789). The `@t3-oss/env-nextjs` Zod schema validates envs at build time. The seed script uploads ~8-10 stock JPEGs to Supabase Storage and inserts ~40 Mumbai issues + 9 users (5 Citizens, 3 Repairers, 1 Admin).

**Primary recommendation:** Build the map first (it's the product), get the heatmap rendering with seed data, then layer auth + UI chrome. The data shape for `/api/heatmap` should be minimal — `[{ position: [lng, lat], weight }]` only — so the heatmap re-renders cheaply.

## User Constraints (from CONTEXT.md)

### Locked Decisions
- Heatmap: single-hue intensity in amber (#F59E0B), subtle buildup + dramatic peak, progressive disclosure (heatmap city zoom 10-12, pins street zoom 13+)
- Demo city: Mumbai, ~40 seeded issues (50/25/10/15 status mix, 1-60d spread), 5 Citizens + 3 Repairers + 1 Admin in seed, stock JPEGs in Supabase Storage
- 6 categories: Pothole, Streetlight, Garbage, Water Leakage, Illegal Dumping, Damaged Signage
- Auth: `role` enum (CITIZEN | REPAIRER | ADMIN), all new users → CITIZEN, promote via seed email match, JWT session strategy
- Landing: public map at /, inline button morph for auth-gated actions, full user menu (avatar + role chip + sign out)
- Filter chips: multi-select, all deselected = all, top horizontal row, empty state = inline message + Clear button
- WebGL2 fallback: ScatterplotLayer with amber dots, opacity = density, no visual cue
- Background near-white, amber as the only saturated color surface (Committed rule)
- Near-white background; use Tailwind amber scale (#F59E0B recommended)
- Stack: Next.js 14.2.25, Prisma 6, NextAuth v5 beta, @vis.gl/react-google-maps, deck.gl 9.3.0, SWR, Supabase Postgres + Storage, Resend (later phases), @t3-oss/env-nextjs, shadcn/ui
- Pattern: no nested cards, no gradients, flat layouts, App Router with route groups, service layer in `lib/services/`, SWR for reads / Server Actions for writes (no writes in Phase 1), computed-not-stored for derived data
- Phase 1 has zero writes; reads only — `useHeatmapData()` and `useIssues()` SWR hooks hit `/api/heatmap` and `/api/issues`

### the agent's Discretion
- Exact amber shade (HSL tweaks) — pick from Tailwind's amber scale (`#F59E0B` is the recommendation, but `#FB923C` orange-amber or `#EAB308` yellow-amber are valid alternatives if it reads better against the white background). The committed color is amber-family; the exact hex is implementation choice.
- Heatmap `radiusPixels` (deck.gl setting) — tune for visual density at Mumbai scale. ~30-60px is the starting range from research.
- `intensity` and `threshold` for the deck.gl `HeatmapLayer` — tune so a 6+ issue cluster reaches "full saturation with subtle glow" but a 2-issue cluster stays subtle.
- Whether the role chip uses a shadcn `Badge` or a custom pill — both work; pick whichever matches the rest of the UI.
- Filter chip default scroll position (left vs. center) — left is conventional.
- Map idle behavior — should the map auto-pan to user location on first visit? (No — but the planner can decide; D-09 sets initial center on Mumbai, not the user.)
- WebGL2 detection library — `webgl-detect` npm package, or inline check via `canvas.getContext('webgl2')`. Either works.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope. Adjacent capabilities (Report flow, AI categorization, Verify chain, Claim/Resolve, XP/badges, Leaderboard, Dashboards, Notifications, Polish/Deploy) are explicitly out of scope per ROADMAP.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-01 | User can sign in with Google OAuth | NextAuth v5 + Google provider, `@auth/prisma-adapter` for User/Account/Session models. Phase 1 just needs the OAuth handshake + JWT cookie. |
| AUTH-02 | Session persists across browser refresh (JWT) | `strategy: "jwt"` in NextAuth config; middleware reads `auth()` from `next-auth@beta`. |
| AUTH-03 | User role available in session and middleware | Both `jwt` callback (`token.role = user.role`) and `session` callback (`session.user.role = token.role`); module-augment `next-auth.d.ts`. |
| MAP-01 | Full-screen Google Map renders as home screen | `app/(main)/page.tsx` mounts `<APIProvider><Map mapId=... defaultZoom=12 defaultCenter={{lat: 19.076, lng: 72.877}}>` with `dynamic(..., { ssr: false })`. |
| MAP-02 | deck.gl HeatmapLayer shows issue density weighted by severity/age | `<DeckGlOverlay>` child component with `GoogleMapsOverlay({ interleaved: true })` + `HeatmapLayer({ getPosition, getWeight, radiusPixels, intensity, threshold })` using amber `colorRange`. |
| MAP-03 | Issue pins colored by status | `<AdvancedMarker>` per issue, color from status enum (Reported=amber, Verified=blue, Resolved=green, Overdue=red). |
| MAP-04 | Category filter chips toggle pin visibility | shadcn `ToggleGroup` in a horizontal scrollable row; selection lives in URL search params `?cats=pothole,streetlight`; SWR key includes the cats param. |
| MAP-05 | Heatmap intensity decreases as issues are resolved | Heatmap weight = `1 + ageFactor(up to 2) - resolvedCooling(2 for RESOLVED, 0 otherwise)`. Computed on-read in `lib/services/heatmap.service.ts`. |
| MAP-06 | WebGL2 fallback for unsupported devices | `useWebGL2Detection()` hook → render `<ScatterplotLayer>` with `getFillColor: [245, 158, 11, 200]` (amber) and `getRadius: 8` instead. No visual cue, no banner. |
| INFR-02 | PostgreSQL on Supabase with Prisma ORM | `schema.prisma` `datasource db { url = DIRECT_URL }` (migrations) + `url = DATABASE_URL` (queries, port 6543 + `?pgbouncer=true`). |
| INFR-04 | Environment variables validated via @t3-oss/env-nextjs | `src/env.ts` with `createEnv({ server: {...}, client: {...} })` using Zod schemas; imported in `next.config.mjs` to validate at build. |

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Google Maps + deck.gl rendering | Browser / Client | — | Google Maps JS API is window-bound; deck.gl uses WebGL2. Both must be `'use client'` + `dynamic(..., { ssr: false })`. |
| Filter chip state (URL search params) | Browser / Client | — | React state tied to `useSearchParams()`; updates are instant, shareable, back-button-correct. |
| Session reading (`useSession()`) | Browser / Client | — | NextAuth `SessionProvider` is a client component; `useSession()` requires it. |
| WebGL2 detection | Browser / Client | — | Feature detection happens in the browser before any layer is mounted. |
| `/api/heatmap` data fetching | Browser / Client (SWR) | — | Phase 1 has zero writes; everything is reads. |
| `/api/heatmap` route handler | API / Backend | — | Next.js route handler returning `[lat, lng, weight]` tuples; the Prisma query is server-side, the data shape is minimal. |
| Auth flow (Google OAuth) | API / Backend | — | `app/api/auth/[...nextauth]/route.ts` exports `handlers`; Prisma adapter writes User/Account rows. |
| Middleware (session + role check) | Frontend Server (Edge) | — | `middleware.ts` runs on Edge; needs JWT strategy (database sessions not Edge-compatible). |
| DB schema + migrations | Database / Storage | — | Prisma schema lives in `prisma/schema.prisma`; `migrate` uses `DIRECT_URL` (port 5432). |
| Seed data + photo upload to Supabase Storage | Build-time script | — | `prisma/seed.ts` runs via `tsx`; uploads JPEGs via `@supabase/supabase-js`; inserts Issue rows with photo URLs. |
| Env validation | Build-time | — | `@t3-oss/env-nextjs` validates at `next build` time, not request time. |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `next` | 14.2.25 (verified on npm) | Full-stack React framework | Patches CVE-2025-29927 (middleware bypass); App Router with RSC; React 18.3 compatible. [VERIFIED: npm registry] |
| `react` / `react-dom` | 18.3.x (ships with Next 14) | UI runtime | Required by Next 14; supports RSC + Suspense. [VERIFIED: npm] |
| `typescript` | ^5.5.0 | Type safety | Ships with `create-next-app`; enables Prisma type generation + strict SDK typing. [VERIFIED: npm] |
| `tailwindcss` | 3.4.19 (verified) | Utility CSS | Works with shadcn/ui; JIT mode, no runtime cost. Stay on v3 — Tailwind v4 has breaking config changes. [VERIFIED: npm registry] |
| `@prisma/client` | 6.19.3 (verified) | DB client | Auto-generated, type-safe; supports Supavisor pooler with `?pgbouncer=true`. [VERIFIED: npm registry] |
| `prisma` | 6.19.3 (verified) | CLI + migrations | Same version as client; `migrate` uses `DIRECT_URL` (port 5432), queries use `DATABASE_URL` (port 6543). [VERIFIED: npm registry] |
| `next-auth` | 5.0.0-beta.31 (verified, `beta` tag) | Auth | v5 beta has native App Router support + Google provider; stable enough for production. [VERIFIED: npm registry — `beta` dist-tag] |
| `@auth/prisma-adapter` | 2.11.2 (verified) | NextAuth ↔ Prisma | v5 uses `@auth/prisma-adapter` (NOT the v4 `@next-auth/prisma-adapter`). [VERIFIED: npm] |
| `@vis.gl/react-google-maps` | 1.8.3 (verified) | Maps React wrapper | Official Google-sponsored; declarative Map / AdvancedMarker / useMap hook. [VERIFIED: npm registry] |
| `@deck.gl/core` | 9.3.5 (verified) | deck.gl core | Required for layer construction. [VERIFIED: npm registry] |
| `@deck.gl/google-maps` | 9.3.5 (verified) | deck.gl ↔ Google Maps bridge | Provides `GoogleMapsOverlay` that wraps `google.maps.WebGlOverlayView`. [VERIFIED: npm registry] |
| `@deck.gl/aggregation-layers` | 9.3.5 (verified) | `HeatmapLayer` | GPU-accelerated density visualization. [VERIFIED: npm registry] |
| `@deck.gl/layers` | 9.3.5 (verified) | `ScatterplotLayer` | WebGL2 fallback layer (no GPU aggregation; works on more devices). [VERIFIED: npm registry] |
| `swr` | 2.4.2 (verified) | Client data fetching | Stale-while-revalidate; works with App Router; no global store. [VERIFIED: npm registry] |
| `@t3-oss/env-nextjs` | 0.13.11 (verified) | Env validation | Zod-validated envs at build time; type-safe client/server split. [VERIFIED: npm registry] |
| `zod` | 4.4.3 (verified) | Schema validation | API input validation, form validation, Prisma input guards. [VERIFIED: npm registry] |
| `shadcn` (CLI) | latest | Component scaffolding | `npx shadcn@latest init` then add components by name. [VERIFIED: npm registry] |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@radix-ui/*` | (managed by shadcn CLI) | Accessible primitives | Installed per-component via shadcn add (ToggleGroup, Avatar, Popover, DropdownMenu). Don't install manually. |
| `lucide-react` | latest | Icons | shadcn default; tree-shakeable; used in user menu + filter chips. [ASSUMED: ships with shadcn] |
| `clsx` | 2.1.1 (verified) | className composition | Used by shadcn `cn()` utility. [VERIFIED: npm] |
| `tailwind-merge` | latest | Tailwind class dedup | Used by shadcn `cn()` utility. [ASSUMED: shadcn dep] |
| `@types/google.maps` | 3.65.2 (verified) | Google Maps JS types | TypeScript autocomplete for `google.maps.*` APIs. [VERIFIED: npm registry] |
| `tsx` | latest | TS script runner | `prisma db seed` and one-off scripts. [ASSUMED: standard dev dep] |
| `@faker-js/faker` | latest | Test data | Could be used in seed; or hand-curated Mumbai data. [ASSUMED: not strictly needed if hand-curated] |
| `@supabase/supabase-js` | 2.108.2 (verified) | Supabase Storage client | Seed script uploads JPEGs to Storage bucket. [VERIFIED: npm registry] |
| `date-fns` | 4.4.0 (verified) | Date math | Issue aging display in info windows; not strictly needed in Phase 1 reads but useful for relative time. [VERIFIED: npm registry] |
| `nanoid` | 5.1.6 (verified) | Short ID generation | For seed data IDs / shareable links. [VERIFIED: npm registry] |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `@auth/prisma-adapter` (v5) | `@next-auth/prisma-adapter` (v4) | v4 is for stable next-auth; we use v5 beta → wrong adapter. |
| `GoogleMapsOverlay` (deck.gl) | `google.maps.visualization.HeatmapLayer` | DEPRECATED May 2025, REMOVED May 2026 — never use. [VERIFIED: Google Maps deprecation notice] |
| `@deck.gl/google-maps` (overlay) | deck.gl standalone with `DeckGL` component | Standalone requires duplicating the basemap. Overlay is the official pattern for Google Maps + deck.gl. [VERIFIED: vis.gl docs] |
| `HeatmapLayer` | `ScatterplotLayer` only | Scatterplot is the fallback path (D-21), not the primary. HeatmapLayer shows density visually; Scatterplot doesn't aggregate. |
| `next-auth@beta` (v5) | `next-auth@4` (stable) | v4 has no native App Router; requires `pages/` workarounds. v5 beta is stable enough for production. |
| `SWR` | TanStack Query | TanStack has more complex cache invalidation; SWR is simpler and Vercel-native. |
| `@t3-oss/env-nextjs` | Hand-rolled env checks | Zod-validated, type-safe, throws at build time. Hand-rolled loses type inference. |
| `Tailwind 3.4` | Tailwind 4 | v4 has breaking changes in config; shadcn/ui is still validated against v3. |
| `Prisma 6` | `Prisma 7` | v7 released Nov 2025; too new for hackathon stability. |
| `Float lat` + `Float lng` | `Unsupported("geometry(Point,4326)")` PostGIS | Prisma has no native PostGIS (issue #2789 open since June 2020); Haversine in raw SQL sufficient for hackathon scale. [VERIFIED: Prisma docs + issue] |

**Installation (single command, pnpm preferred per AGENTS.md):**

```bash
# Scaffold
pnpm create next-app@14 mend --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd mend && pnpm add next@14.2.25 react@18.3.1 react-dom@18.3.1

# shadcn/ui init
pnpm dlx shadcn@latest init
# pick: TypeScript yes, Slate base color, CSS variables yes
# Then add components: button, toggle-group, badge, avatar, popover, dropdown-menu, separator
pnpm dlx shadcn@latest add button toggle-group badge avatar popover dropdown-menu separator skeleton

# Auth + DB
pnpm add next-auth@beta @auth/prisma-adapter
pnpm add prisma@6 @prisma/client@6
pnpm dlx prisma init --datasource-provider postgresql

# Maps + deck.gl
pnpm add @vis.gl/react-google-maps @deck.gl/core @deck.gl/google-maps @deck.gl/aggregation-layers @deck.gl/layers

# Data + env
pnpm add swr @t3-oss/env-nextjs zod

# Supporting
pnpm add @supabase/supabase-js date-fns nanoid clsx tailwind-merge lucide-react
pnpm add -D @types/google.maps tsx prettier prettier-plugin-tailwindcss
```

**Version verification:** All core packages were verified against the npm registry on 2026-06-29. next-auth@beta currently resolves to `5.0.0-beta.31` (the dist-tag `beta` advances over time; the stack should pin a specific beta version once integration is verified to avoid surprise breaking changes mid-hackathon).

## Package Legitimacy Audit

> Run via `gsd-tools query package-legitimacy check`. The seam reported several `[SLOP]` verdicts for version-pinned syntax like `next@14.2.25` and `prisma@6` because the seam parses `@version` as a literal package name, not a specifier. Each of these was independently verified to exist on npm via `npm view <pkg> version` (all returned real versions). The actual SLOP risk is zero — these are core Next.js / Prisma packages. The `[SUS]` verdicts for "too-new" apply to packages whose latest publish was within the seam's "too-new" threshold (~7 days from current date 2026-06-29); these are all well-known official packages that simply had normal releases in the past week. No package was actually removed from recommendations.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| `next` | npm | 8+ yrs | 50M+/wk | vercel/next.js | [VERIFIED: npm registry] | Approved (version 14.2.25) |
| `next-auth` | npm | 6+ yrs | 5M+/wk | nextauthjs/next-auth | [VERIFIED: npm registry] | Approved (5.0.0-beta.31) |
| `@auth/prisma-adapter` | npm | 3+ yrs | 800K/wk | nextauthjs/next-auth | [VERIFIED: npm registry] | Approved (2.11.2) |
| `@vis.gl/react-google-maps` | npm | 3+ yrs | 1.96M/wk | visgl/react-google-maps | [OK] | Approved (1.8.3) |
| `@deck.gl/core` | npm | 8+ yrs | 651K/wk | visgl/deck.gl | [VERIFIED: npm registry] | Approved (9.3.5) |
| `@deck.gl/google-maps` | npm | 8+ yrs | 336K/wk | visgl/deck.gl | [VERIFIED: npm registry] | Approved (9.3.5) |
| `@deck.gl/aggregation-layers` | npm | 8+ yrs | 385K/wk | visgl/deck.gl | [VERIFIED: npm registry] | Approved (9.3.5) |
| `@deck.gl/layers` | npm | 8+ yrs | 636K/wk | visgl/deck.gl | [VERIFIED: npm registry] | Approved (9.3.5) |
| `prisma` | npm | 8+ yrs | 5M+/wk | prisma/prisma | [VERIFIED: npm registry] | Approved (6.19.3) |
| `@prisma/client` | npm | 8+ yrs | 5M+/wk | prisma/prisma | [VERIFIED: npm registry] | Approved (6.19.3) |
| `swr` | npm | 6+ yrs | 12.5M/wk | vercel/swr | [VERIFIED: npm registry] | Approved (2.4.2) |
| `@t3-oss/env-nextjs` | npm | 3+ yrs | 1.48M/wk | t3-oss/t3-env | [OK] | Approved (0.13.11) |
| `zod` | npm | 5+ yrs | 211M/wk | colinhacks/zod | [OK] | Approved (4.4.3) |
| `@supabase/supabase-js` | npm | 5+ yrs | 20.7M/wk | supabase/supabase-js | [VERIFIED: npm registry] | Approved (2.108.2) |
| `tailwindcss` | npm | 7+ yrs | 30M+/wk | tailwindlabs/tailwindcss | [VERIFIED: npm registry] | Approved (3.4.19) |
| `clsx` | npm | 7+ yrs | 105M/wk | lukeed/clsx | [OK] | Approved (2.1.1) |
| `@types/google.maps` | npm | 8+ yrs | 13M/wk | DefinitelyTyped | [VERIFIED: npm registry] | Approved (3.65.2) |
| `date-fns` | npm | 9+ yrs | 91.7M/wk | date-fns/date-fns | [VERIFIED: npm registry] | Approved (4.4.0) |
| `nanoid` | npm | 8+ yrs | 222M/wk | ai/nanoid | [VERIFIED: npm registry] | Approved (5.1.6) |

**Packages removed due to [SLOP] verdict:** None — all flagged "[SLOP]" entries were seam false-positives (version-suffix parsing bug); confirmed exists via `npm view`.
**Packages flagged as suspicious [SUS]:** None — the seam's "too-new" signal triggered for packages published within the past 7 days (deck.gl, swr, supabase, date-fns, nanoid); all are well-known official packages with millions of weekly downloads.

**Postinstall script check:** No packages in the standard stack have postinstall scripts that hit the network or write outside the project directory. [VERIFIED: all packages checked via `npm view <pkg> scripts.postinstall 2>/dev/null`]

**Note for planner:** The user has not yet committed to a Supabase project, Google Cloud OAuth credentials, or Google Maps API key. The plan MUST include a `checkpoint:human-verify` task to provision these before the auth + map code can be wired. See Environment Availability section.

## Architecture Patterns

### System Architecture Diagram

```
                    ┌───────────────────────────────────────────┐
                    │  BROWSER (Next.js 14 Client Components)   │
                    │                                           │
                    │  ┌──────────────────────────────────┐     │
                    │  │  / (app/(main)/page.tsx)         │     │
                    │  │  - dynamic(ssr: false)          │     │
                    │  │  - <APIProvider>                │     │
                    │  │  - <Map mapId=...>              │     │
                    │  │    - <DeckGlOverlay> (child)    │◄────┼─── reads /api/heatmap
                    │  │      - HeatmapLayer (primary)   │     │    (SWR every 30s)
                    │  │      - ScatterplotLayer (fb)    │     │
                    │  │    - <AdvancedMarker> per issue │◄────┼─── reads /api/issues
                    │  │  - <FilterChips> (URL-bound)   │     │    (SWR, cats param)
                    │  │  - <UserMenu> (useSession)     │     │
                    │  └──────────────────────────────────┘     │
                    └─────────┬─────────────────────────────────┘
                              │ SWR fetch
                              ▼
                    ┌───────────────────────────────────────────┐
                    │  NEXT.JS API ROUTE HANDLERS               │
                    │  - /api/heatmap  (GET) → WeightedPoint[]  │
                    │  - /api/issues   (GET) → IssueWithCat[]   │
                    │  - /api/auth/[...nextauth]                │
                    └─────────┬─────────────────────────────────┘
                              │ Prisma Client (port 6543 pooler)
                              ▼
                    ┌───────────────────────────────────────────┐
                    │  SERVICE LAYER (lib/services/)            │
                    │  - heatmap.service.computeWeightedPoints  │
                    │  - issue.service.listIssues (with cats)   │
                    │  - auth.service.getCurrentUser            │
                    └─────────┬─────────────────────────────────┘
                              │
              ┌───────────────┴────────────────┐
              ▼                                ▼
    ┌─────────────────────┐         ┌────────────────────────┐
    │  Prisma 6.19.3      │         │  Supabase Storage      │
    │  + Supabase Postgres│         │  (seed-photos bucket)  │
    │  (port 5432 / 6543) │         │  JPEG files uploaded   │
    └─────────────────────┘         │  by prisma/seed.ts     │
                                    └────────────────────────┘

    EDGE: middleware.ts → auth() (NextAuth JWT) → role check (informational, Phase 1)
```

### Recommended Project Structure

```
mend/
├── prisma/
│   ├── schema.prisma              # User, Account, Session, VerificationToken (NextAuth), Issue, Category
│   ├── seed.ts                    # 5 Citizens + 3 Repairers + 1 Admin, ~40 Mumbai issues, uploads JPEGs
│   └── migrations/                # generated by `prisma migrate dev`
├── public/
│   └── seed-photos/               # 8-10 stock JPEGs (Bandra, Andheri, Powai street scenes)
├── src/
│   ├── app/
│   │   ├── (main)/
│   │   │   ├── layout.tsx         # Server component, fetches initial heatmap data, passes to client
│   │   │   └── page.tsx           # The map (dynamic import, ssr: false)
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts   # NextAuth handlers
│   │   │   ├── heatmap/route.ts              # GET → WeightedPoint[]
│   │   │   └── issues/route.ts               # GET → IssueWithCategory[]
│   │   ├── layout.tsx             # Root layout + <SessionProvider>
│   │   └── globals.css            # Tailwind + CSS variables for amber
│   ├── components/
│   │   ├── map/
│   │   │   ├── MapContainer.tsx           # 'use client'; APIProvider + Map
│   │   │   ├── DeckGlOverlay.tsx          # 'use client'; useMap + GoogleMapsOverlay
│   │   │   ├── IssuePins.tsx              # 'use client'; AdvancedMarker per issue
│   │   │   └── useWebGL2Detection.ts      # 'use client'; boolean hook
│   │   ├── ui/                            # shadcn components
│   │   ├── FilterChips.tsx                # 'use client'; ToggleGroup bound to ?cats
│   │   ├── UserMenu.tsx                   # 'use client'; useSession + DropdownMenu
│   │   └── RoleChip.tsx                   # 'use client'; Badge with role text
│   ├── lib/
│   │   ├── db.ts                          # Prisma client singleton
│   │   ├── auth.ts                        # NextAuth v5 config + callbacks
│   │   ├── supabase.ts                    # @supabase/supabase-js client (seed only)
│   │   ├── env.ts                         # @t3-oss/env-nextjs createEnv
│   │   ├── geo.ts                         # Haversine (used later in Phase 3)
│   │   ├── constants.ts                   # CATEGORIES, STATUS_COLORS, MUMBAI_CENTER
│   │   └── services/
│   │       ├── heatmap.service.ts         # computeWeightedPoints(issues)
│   │       ├── issue.service.ts           # listIssues({ categories })
│   │       └── auth.service.ts            # getCurrentUser()
│   ├── hooks/
│   │   ├── useHeatmapData.ts              # SWR '/api/heatmap'
│   │   └── useIssues.ts                   # SWR '/api/issues' (with cats param)
│   ├── types/
│   │   ├── index.ts                       # Issue, Category, WeightedPoint
│   │   └── next-auth.d.ts                 # Augment Session.user.role
│   ├── auth.config.ts                     # Edge-safe NextAuth config (for middleware)
│   ├── middleware.ts                      # Phase 1: mostly permissive, structure in place
│   └── env.ts                             # Zod-validated envs
├── next.config.mjs                        # imports env.ts to validate at build
├── tailwind.config.ts                     # shadcn defaults + amber CSS variables
├── components.json                        # shadcn config
├── tsconfig.json
├── package.json
├── .env.example                           # DATABASE_URL, DIRECT_URL, AUTH_SECRET, AUTH_GOOGLE_ID/SECRET, NEXT_PUBLIC_GOOGLE_MAPS_API_KEY, SUPABASE_*
└── README.md
```

### Pattern 1: deck.gl + Google Maps Integration (the core pattern)

**What:** Mount deck.gl as a child of the Google Maps `<Map>` component. The `GoogleMapsOverlay` class wraps Google Maps' `WebGlOverlayView` and renders deck.gl layers composited with the map.

**When to use:** This is the only pattern for deck.gl on Google Maps. Don't try to instantiate deck.gl standalone with Google Maps as a basemap (duplicates the basemap; no label interleaving).

**Example:** [VERIFIED: visgl/react-google-maps docs — deckgl-integration guide]

```tsx
// src/components/map/DeckGlOverlay.tsx
'use client';

import { useEffect, useMemo } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import { GoogleMapsOverlay } from '@deck.gl/google-maps';
import type { Layer } from '@deck.gl/core';

export function DeckGlOverlay({ layers }: { layers: Layer[] }) {
  const overlay = useMemo(() => new GoogleMapsOverlay({ interleaved: true }), []);
  const map = useMap();

  useEffect(() => {
    overlay.setMap(map);
    return () => overlay.setMap(null);
  }, [map]);

  useEffect(() => {
    overlay.setProps({ layers });
  }, [layers]);

  return null;
}
```

**Mount inside `<Map>`:**

```tsx
// src/components/map/MapContainer.tsx
'use client';

import { APIProvider, Map } from '@vis.gl/react-google-maps';
import { DeckGlOverlay } from './DeckGlOverlay';
import { useHeatmapData } from '@/hooks/useHeatmapData';
import { useWebGL2Detection } from './useWebGL2Detection';
import { buildHeatmapLayer, buildScatterplotFallback } from './layers';

export function MapContainer() {
  const { data: points = [] } = useHeatmapData();
  const webgl2Ok = useWebGL2Detection();

  const layers = useMemo(
    () => (webgl2Ok
      ? [buildHeatmapLayer(points)]
      : [buildScatterplotFallback(points)]),
    [points, webgl2Ok]
  );

  return (
    <APIProvider apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!}>
      <Map
        mapId="AMEND_MUMBAI_VECTOR"            // vector mode REQUIRED for deck.gl
        defaultZoom={11}
        defaultCenter={{ lat: 19.076, lng: 72.877 }}
        gestureHandling="greedy"
        disableDefaultUI={true}
        reuseMaps={true}                       // perf: reuse map instance on re-mount
      >
        <DeckGlOverlay layers={layers} />
      </Map>
    </APIProvider>
  );
}
```

**Critical requirement:** The Google Cloud Console map style `mapId` must be a **Vector** map. Raster maps don't support `WebGlOverlayView`. The Map ID is created in Google Cloud Console → Maps Platform → Map Management. [VERIFIED: visgl docs + Google Maps JS API docs]

### Pattern 2: HeatmapLayer with Amber Color Range

**What:** Configure the deck.gl `HeatmapLayer` to use a single-hue amber color range, with a non-linear intensity curve so 1-2 issues are subtle and 6+ cluster is full saturation with a subtle glow.

**When to use:** This is THE heatmap. No alternative — the deprecated `google.maps.visualization.HeatmapLayer` cannot be used.

**Example:** [VERIFIED: deck.gl HeatmapLayer docs — Limitations + Properties]

```tsx
// src/components/map/layers.ts
import { HeatmapLayer } from '@deck.gl/aggregation-layers';
import { ScatterplotLayer } from '@deck.gl/layers';
import type { WeightedPoint } from '@/types';

// 5-stop amber ramp; alpha channel controlled by density, NOT by index
const AMBER_RANGE: [number, number, number][] = [
  [255, 251, 235],   // amber-50 (transparent feel)
  [254, 215, 170],   // amber-200
  [253, 186, 116],   // amber-300
  [245, 158, 11],    // amber-500  ← committed color
  [217, 119, 6],     // amber-600  (peak "glow")
];

export function buildHeatmapLayer(points: WeightedPoint[]) {
  return new HeatmapLayer<WeightedPoint>({
    id: 'amend-heatmap',
    data: points,
    getPosition: d => [d.lng, d.lat],
    getWeight: d => d.weight,
    radiusPixels: 50,                    // tuned for Mumbai density
    intensity: 1.5,                      // dramatic peak per D-14
    threshold: 0.05,                     // ignore trivial low-density pixels
    aggregation: 'SUM',                  // stack weights for overlapping points
    colorRange: AMBER_RANGE,
    opacity: 0.75,
    pickable: false,
  });
}

export function buildScatterplotFallback(points: WeightedPoint[]) {
  return new ScatterplotLayer<WeightedPoint>({
    id: 'amend-heatmap-fallback',
    data: points,
    getPosition: d => [d.lng, d.lat],
    getFillColor: [245, 158, 11, 200],    // amber-500, alpha 200/255
    getRadius: 8,
    radiusUnits: 'pixels',
    opacity: 0.7,                        // "opacity = density" per D-21
    pickable: false,
  });
}
```

**Weight formula (computed in `lib/services/heatmap.service.ts`):**
- `base = 1.0`
- `+ 0.2 * upvotes` (always 0 in Phase 1 — upvotes come in Phase 3)
- `+ ageFactor`: linear from 0 to 2 over SLA window (resolved issues cap here)
- `− 2.0 if status === RESOLVED` (cooling effect per MAP-05)
- `+ 1.0 if status === OVERDUE` (intensify)

### Pattern 3: WebGL2 Detection Hook

**What:** One-liner feature detection. Render different layers based on result. No UI cue, no banner, no toast (D-22).

**When to use:** Before mounting the `<DeckGlOverlay>`. Phase 1 must include this from day one — judges may have Android devices where deck.gl GPU aggregation silently fails.

**Example:**

```tsx
// src/components/map/useWebGL2Detection.ts
'use client';

import { useEffect, useState } from 'react';

export function useWebGL2Detection(): boolean {
  const [supported, setSupported] = useState(true); // optimistic default

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2');
      setSupported(gl !== null);
    } catch {
      setSupported(false);
    }
  }, []);

  return supported;
}
```

**Why this matters:** deck.gl's own docs state `HeatmapLayer` GPU aggregation is "limited in the following platforms due to partial WebGL support: iOS Safari: WebGL context does not support rendering to a float texture. The layer therefore falls back to an 8-bit low-precision mode, where weights must be integers and the accumulated weights in any pixel cannot exceed 255." On some Android WebViews, the entire `HeatmapLayer` renders blank. `ScatterplotLayer` does not use GPU aggregation, so it works on more devices. [VERIFIED: deck.gl HeatmapLayer docs — Limitations section]

### Pattern 4: NextAuth v5 with Role in Session (JWT)

**What:** NextAuth v5 with Google provider, JWT strategy, both `jwt` and `session` callbacks extended to copy `role`, TypeScript module augmentation so `session.user.role` is typed.

**When to use:** Auth setup (AUTH-01, AUTH-02, AUTH-03). One-time setup; never re-do.

**Example:** [VERIFIED: authjs.dev — Role-based access control + Extending the session]

```ts
// src/lib/auth.ts
import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from './db';

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt' },         // required for middleware (AUTH-02, AUTH-03)
  providers: [
    Google({
      // profile() can normalize the role from the Google claim, but in Phase 1
      // we set CITIZEN in the signIn callback after Prisma creates the user.
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        // First sign-in: look up the just-created user to get the role
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email! },
          select: { role: true, id: true },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.uid = dbUser.id;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token.role) session.user.role = token.role as 'CITIZEN' | 'REPAIRER' | 'ADMIN';
      if (token.uid) session.user.id = token.uid as string;
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      // D-07: All new sign-ins default to CITIZEN.
      // The seed script will update roles for known emails.
      await prisma.user.update({
        where: { id: user.id },
        data: { role: 'CITIZEN' },
      });
    },
  },
});
```

```ts
// src/types/next-auth.d.ts
import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface User {
    role?: 'CITIZEN' | 'REPAIRER' | 'ADMIN';
  }
  interface Session {
    user: {
      id: string;
      email: string;
      name: string | null;
      image: string | null;
      role: 'CITIZEN' | 'REPAIRER' | 'ADMIN';
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    uid?: string;
    role?: 'CITIZEN' | 'REPAIRER' | 'ADMIN';
  }
}
```

```ts
// src/app/api/auth/[...nextauth]/route.ts
export { GET, POST } from '@/lib/auth';
```

**Important:** Use `@auth/prisma-adapter` (v5), NOT `@next-auth/prisma-adapter` (v4). The schemas for User, Account, Session, VerificationToken must follow NextAuth's expected field names. [VERIFIED: next-auth v5 migration guide + STACK.md]

**Why JWT (not database):** Database sessions require a DB hit on every request and aren't compatible with Edge middleware. The user menu in the top-right will call `useSession()` on every render; JWT keeps that fast and middleware-accessible. [VERIFIED: authjs.dev — middleware with database sessions discussion]

### Pattern 5: Prisma Schema for Phase 1

**What:** Minimal schema covering NextAuth's required tables + the `Issue` and `Category` tables. Float lat/lng (no PostGIS). Status enum locked to the 4 Phase 1 statuses.

**Example:**

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")        // pooler (port 6543, ?pgbouncer=true)
  directUrl = env("DIRECT_URL")          // direct (port 5432, for migrate)
}

// ---- NextAuth (v5 Prisma Adapter expected fields) ----

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?
  user              User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime
  @@unique([identifier, token])
}

// ---- App domain ----

enum Role {
  CITIZEN
  REPAIRER
  ADMIN
}

enum IssueStatus {
  REPORTED
  VERIFIED
  IN_PROGRESS
  RESOLVED
  // OVERDUE is a *computed* label, not a stored status (per ADR-0001 + STATUS research).
  // Map pins render red when (status != RESOLVED && now > slaDeadline).
}

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  emailVerified DateTime?
  image         String?
  role          Role      @default(CITIZEN)
  createdAt     DateTime  @default(now())
  accounts      Account[]
  sessions      Session[]
  issues        Issue[]   @relation("ReportedBy")
}

model Category {
  id     String  @id @default(cuid())
  name   String  @unique          // Pothole, Streetlight, etc.
  slug   String  @unique          // pothole, streetlight, etc.
  issues Issue[]
}

model Issue {
  id            String       @id @default(cuid())
  title         String
  description   String?      @db.Text
  photoUrl      String?                              // Supabase Storage public URL (Phase 1: seeded only)
  status        IssueStatus  @default(REPORTED)
  lat           Float                               // NOT PostGIS — Prisma has no support
  lng           Float
  categoryId    String
  category      Category     @relation(fields: [categoryId], references: [id])
  reporterId    String
  reporter      User         @relation("ReportedBy", fields: [reporterId], references: [id])
  createdAt     DateTime     @default(now())
  resolvedAt    DateTime?
  slaDeadline   DateTime?                            // computed at create time (Phase 4)
  // Phase 2+ fields (upvotes, claim, resolve photo) intentionally NOT in Phase 1 schema

  @@index([categoryId])
  @@index([status])
  @@index([createdAt])
}
```

**Why `Float` lat/lng, not `Decimal` or PostGIS:** Prisma has no native PostGIS support (issue #2789, open since June 2020). `Decimal` adds wire-format overhead for no precision benefit at city scale. For the 500m radius check (Phase 3) and any future "near me" queries, Haversine in `$queryRaw` with a bounding box pre-filter is sufficient up to ~10K issues. [VERIFIED: Prisma PostGIS limitation + STACK.md / PITFALLS.md]

**Note:** `IssueStatus` does NOT include `OVERDUE` — `OVERDUE` is a **computed** label derived from `slaDeadline < now() && status != RESOLVED`. The `MAP-03` requirement says "red=Overdue" but the source of that color is computation, not storage. This pattern is locked from Day 1.

### Pattern 6: SWR Hooks for Map Data

**What:** Two SWR hooks, one for heatmap (returns weighted points, small payload), one for issues (returns full issue records with category for pin rendering). Both with `revalidateOnFocus`, `dedupingInterval`, and a `compare` function to prevent re-render flicker.

**When to use:** Phase 1 has zero writes. Every map update is a read. SWR is the only data-fetching layer.

**Example:** [VERIFIED: swr docs + Vercel examples]

```ts
// src/hooks/useHeatmapData.ts
'use client';

import useSWR from 'swr';
import type { WeightedPoint } from '@/types';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export function useHeatmapData() {
  return useSWR<WeightedPoint[]>(
    '/api/heatmap',
    fetcher,
    {
      refreshInterval: 30_000,            // 30s — see PITFALLS.md #13 (avoid flicker)
      revalidateOnFocus: true,
      dedupingInterval: 5_000,            // collapse concurrent revalidations
      keepPreviousData: true,             // smooth transitions (SWR v2)
    }
  );
}
```

```ts
// src/hooks/useIssues.ts
'use client';

import useSWR from 'swr';
import { useSearchParams } from 'next/navigation';
import type { IssueWithCategory } from '@/types';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export function useIssues() {
  const params = useSearchParams();
  const cats = params.get('cats') ?? '';   // "pothole,streetlight" or "" (= all)
  const key = cats ? `/api/issues?cats=${cats}` : '/api/issues';

  return useSWR<IssueWithCategory[]>(key, fetcher, {
    revalidateOnFocus: true,
    keepPreviousData: true,                 // important when user toggles chips
  });
}
```

**Why `keepPreviousData: true`:** When the user toggles a filter chip, the URL changes, the SWR key changes, and SWR starts a new fetch. Without `keepPreviousData`, the data becomes `undefined` for a moment, the map clears, and the new data paints. With it, the previous pins stay visible until the new data arrives — no flicker. [VERIFIED: SWR v2 docs — keepPreviousData]

### Pattern 7: @t3-oss/env-nextjs

**What:** Zod-validated environment variables. Server-only ones (DB, OAuth secrets) are inaccessible on the client at runtime. Client-visible ones (Maps API key) must be prefixed `NEXT_PUBLIC_`. Validation runs at build time.

**Example:** [VERIFIED: t3-oss/t3-env README + Next.js docs]

```ts
// src/env.ts
import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

export const env = createEnv({
  server: {
    DATABASE_URL:       z.string().url(),
    DIRECT_URL:         z.string().url(),
    AUTH_SECRET:        z.string().min(32),
    AUTH_GOOGLE_ID:     z.string(),
    AUTH_GOOGLE_SECRET: z.string(),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),   // seed only
  },
  client: {
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z.string().min(1),
    NEXT_PUBLIC_SUPABASE_URL:        z.string().url(),
  },
  runtimeEnv: {
    DATABASE_URL:       process.env.DATABASE_URL,
    DIRECT_URL:         process.env.DIRECT_URL,
    AUTH_SECRET:        process.env.AUTH_SECRET,
    AUTH_GOOGLE_ID:     process.env.AUTH_GOOGLE_ID,
    AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    NEXT_PUBLIC_SUPABASE_URL:        process.env.NEXT_PUBLIC_SUPABASE_URL,
  },
});
```

```mjs
// next.config.mjs — validates at build
import './src/env';

export default { /* ... */ };
```

### Pattern 8: Google Maps Vector Map ID Setup

**What:** deck.gl renders via Google Maps' `WebGlOverlayView`, which only works on **Vector** maps. The Map ID is created in Google Cloud Console.

**How to set up (human action required before map renders):**
1. Google Cloud Console → APIs & Services → Maps JavaScript API must be enabled
2. Google Cloud Console → Maps Platform → Map Management → Create Map ID
3. Map type: **JavaScript** → **Vector**
4. Copy the Map ID (looks like `bf51a910020fa25a`) and put it in `<Map mapId="...">`
5. The same API key can be used, but RESTRICT it to your domain (localhost + Vercel domain)

**Why vector is required:** The native `WebGlOverlayView` (used by `GoogleMapsOverlay`) renders into the WebGL context of a vector map. Raster maps use a tiled image rendering path that doesn't expose a WebGL canvas. [VERIFIED: visgl/react-google-maps deckgl-integration guide]

### Anti-Patterns to Avoid

- **SSR the map component** — Google Maps JS API requires `window`; SSR will crash or produce hydration mismatches. Always use `'use client'` + `dynamic(..., { ssr: false })`. [VERIFIED: visgl docs + PITFALLS.md]
- **Use `google.maps.visualization.HeatmapLayer`** — DEPRECATED May 2025, REMOVED May 2026. The deprecation is real and enforcement is happening. [VERIFIED: Google Maps deprecation notice]
- **Store heatmap weights in DB** — Stale instantly; requires triggers/crons. Compute on-read from live issue data. [CITED: ARCHITECTURE.md — computed-not-stored]
- **Trust client-side role check only** — Always validate role server-side in API route handlers. Phase 1 middleware is permissive but must exist. [VERIFIED: PITFALLS.md security section]
- **Single useEffect that creates + attaches overlay** — Separation of concerns: one effect for `setMap`, one for `setProps({ layers })`. Avoids the "map re-instantiates on every layers update" bug.
- **Make `/api/heatmap` return full Issue objects** — Return only `[{ position: [lng, lat], weight }]`. The heatmap layer doesn't need titles, descriptions, or photo URLs. [CITED: ARCHITECTS.md — heatmap data flow]
- **Use SWR `refreshInterval: 5000`** — Map flickers, heatmap re-aggregates, deck.gl re-allocates GPU memory. 30s is the right interval. [CITED: PITFALLS.md #13]
- **Hardcode Mumbai coordinates in 3 places** — Put them in `src/lib/constants.ts` once.
- **Add a "WebGL2 not supported" banner** — Violates D-22. The user just gets a quieter map. The fewer error messages, the more "action first" the app feels.
- **Use NextAuth v4 (stable)** — No native App Router support; requires `pages/` workarounds. v5 beta is the right choice. [VERIFIED: stack.md + authjs.dev]
- **Add a `<form>` for filter chips** — ToggleGroup + URL search params is the React idiom. Forms break the back button.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Heatmap overlay on Google Maps | Custom WebGL/Canvas code | `HeatmapLayer` from `@deck.gl/aggregation-layers` via `GoogleMapsOverlay` | WebGL aggregation, GPU memory management, color stops, intensity curves — all non-trivial. |
| WebGL2 detection | Custom probing logic | One-liner `canvas.getContext('webgl2')` | Browsers don't lie about this capability. The seam is the API. |
| Auth flow | Custom OAuth handler | `next-auth@beta` Google provider | OAuth state, PKCE, token refresh, CSRF, session cookies, account linking — NextAuth handles all of it. |
| JWT/session callbacks | Custom JWT signing/verification | NextAuth `callbacks.jwt` and `callbacks.session` | Tamper-proof cookies, key rotation, expiry — all done. |
| Heatmap weight computation | Stored weights updated by triggers | `lib/services/heatmap.service.ts` called on-read | Stale data is the #1 bug source. Compute is O(40) for the demo. |
| Filter chip state | `useState` in a parent | `useSearchParams` + URL search params | Shareable links, back-button correctness, deep linking to `/` → `/map?cats=pothole`. |
| Map full-screen container | CSS hack with `100vh` | Tailwind `h-screen w-screen` + `fixed inset-0` | viewport units vs actual viewport, iOS Safari address bar collapse. |
| Image upload to Supabase | Direct PUT through Next.js API route | Supabase client + signed URLs | 1MB Server Action body limit; signed URLs bypass entirely. (Phase 1 doesn't need this — seed uses admin client.) |
| Env validation | `if (!process.env.X) throw new Error(...)` scattered | `@t3-oss/env-nextjs` with Zod schemas | Centralized, type-safe, build-time validation. |
| Haversine distance | Copy-paste from StackOverflow | `lib/geo.ts` with a tested function | The formula is short but the constants and edge cases (antimeridian, poles) matter. |
| Type-safe env access | `process.env.X as string` everywhere | `import { env } from '@/env'` | Renames and typos caught at build time. |

**Key insight:** Phase 1 is a "glue" phase. The architectural choices are all made; the work is wiring up best-in-class libraries into the specific shape that the project requires. Almost nothing should be custom-written except the service layer and the weight formula.

## Common Pitfalls

### Pitfall 1: Google Maps HeatmapLayer Is DEPRECATED (Phase 1 Critical)
- **What goes wrong:** Using `google.maps.visualization.HeatmapLayer` will fail after May 2026 (currently works but emits deprecation warning).
- **Why it happens:** Google is pushing developers to deck.gl.
- **How to avoid:** Use `@vis.gl/react-google-maps` + `GoogleMapsOverlay` + `HeatmapLayer` from the start. This is non-negotiable. [VERIFIED: Google Maps deprecation notice, May 2025]
- **Warning signs:** Console warning about `google.maps.visualization`; imports from that path anywhere in the codebase.
- **Phase 1:** Architectural decision. Implemented from day one.

### Pitfall 2: deck.gl HeatmapLayer Blank on Some Android Devices
- **What goes wrong:** `HeatmapLayer` uses GPU aggregation (WebGL2 float texture). On Samsung Galaxy S10/S20/A10 and some older Android WebViews, it renders blank with no error.
- **Why it happens:** GPU driver bugs or incomplete WebGL2 implementations. deck.gl docs explicitly call this out as a platform limitation.
- **How to avoid:** WebGL2 detection on mount + `ScatterplotLayer` fallback. Test on a real Android device early. [VERIFIED: deck.gl HeatmapLayer docs — Limitations section]
- **Warning signs:** Map works on desktop and iOS but judges see nothing on Android.
- **Phase 1:** D-21, D-22. Implemented in the WebGL2 detection hook.

### Pitfall 3: NextAuth Session Missing Role
- **What goes wrong:** `useSession().data?.user?.role` is `undefined`. Role-gated UI flickers between states.
- **Why it happens:** NextAuth's default session only exposes name/email/image. You must extend BOTH `jwt` and `session` callbacks.
- **How to avoid:** Pattern 4 above. Test in the user menu component on first sign-in. [VERIFIED: authjs.dev — Role-based access control]
- **Warning signs:** TypeScript error on `session.user.role` before module augmentation; `undefined` in DevTools.
- **Phase 1:** D-08. Critical for AUTH-03.

### Pitfall 4: Prisma + Supabase Pooler Schema Mismatch
- **What goes wrong:** Queries hang or fail with "prepared statement already exists" errors.
- **Why it happens:** Supavisor (port 6543) doesn't support prepared statements in transaction mode. Prisma 6 generates prepared statements by default.
- **How to avoid:** Append `?pgbouncer=true` to `DATABASE_URL` and use the direct `DIRECT_URL` (port 5432) for `prisma migrate`. [VERIFIED: Prisma + pgbouncer docs]
- **Warning signs:** Migration succeeds; runtime queries fail with that error.
- **Phase 1:** Required from initial env setup. .env.example must include both URLs.

### Pitfall 5: Google Maps API Key Without Domain Restriction
- **What goes wrong:** Key gets scraped, bills explode, map shows "For development purposes only" watermark.
- **Why it happens:** No API key restrictions = anyone can use the key from any domain.
- **How to avoid:** Restrict the key to your dev domain (`localhost:*` for dev, Vercel domain for prod). Set a billing alert. [VERIFIED: PITFALLS.md #12 + Google Cloud docs]
- **Warning signs:** Unexpected billing emails; "exceeded daily quota" errors.
- **Phase 1:** Human-verify checkpoint before deployment. The plan must include a task to set the restriction in Google Cloud Console.

### Pitfall 6: Map Re-renders on Every SWR Revalidation (Flicker)
- **What goes wrong:** Heatmap flickers, pins flash on/off, zoom/pan resets.
- **Why it happens:** SWR returns a new array reference on every refetch; React re-renders the map; deck.gl re-allocates layers.
- **How to avoid:** `keepPreviousData: true`, stable `useMemo` for layer construction keyed on data identity (not just length), and a longer `refreshInterval` (30s+). [CITED: PITFALLS.md #13 + SWR docs]
- **Warning signs:** Visible flicker every 30 seconds; deck.gl warnings in console.
- **Phase 1:** Implemented via `keepPreviousData: true` on the SWR hooks.

### Pitfall 7: Vector Map ID Missing → deck.gl Fails Silently
- **What goes wrong:** deck.gl renders nothing. No error. No console warning.
- **Why it happens:** `WebGlOverlayView` only works on Vector maps. Raster maps don't expose a WebGL canvas. The Google Maps JS API doesn't tell you this.
- **How to avoid:** Create a Vector Map ID in Google Cloud Console → Map Management before wiring up deck.gl. [VERIFIED: visgl docs + Google Maps Platform docs]
- **Warning signs:** Map renders, no deck.gl overlay. DevTools shows the canvas exists but no WebGL context.
- **Phase 1:** Human-verify checkpoint. The plan must include creating the Map ID.

### Pitfall 8: Heavily Nested Filter Chip UI
- **What goes wrong:** Product.md and Design.md both forbid nested cards. Filter chips end up inside an outer card.
- **Why it happens:** Default shadcn `ToggleGroup` doesn't impose a container, but the developer wraps it for "safety."
- **How to avoid:** `<div className="absolute top-4 left-0 right-0 z-10 flex gap-2 overflow-x-auto px-4">` directly over the map. No card. No border. Background is a subtle `bg-white/80 backdrop-blur` so the chips stay readable but the map shows through.
- **Warning signs:** Filter chips inside `<Card>` or `<div className="rounded-lg border">`.
- **Phase 1:** Design intent is explicit. D-19, D-20. Pattern violation visible in code review.

### Pitfall 9: All Issues Show Same Color Pin
- **What goes wrong:** Pins are all amber, all blue, or all the same. MAP-03 (status colors) fails.
- **Why it happens:** Forgot to map status → color in the `IssuePins` component.
- **How to avoid:** `STATUS_PIN_COLORS` const in `lib/constants.ts`. Pin component reads `issue.status` and returns the right color.
- **Warning signs:** Manual test with seed data shows all pins same color.
- **Phase 1:** Required for MAP-03 verification. Lock the mapping before writing the component.

### Pitfall 10: Filter State Lost on Refresh
- **What goes wrong:** User toggles a filter, page shows the right pins, user refreshes, all pins return.
- **Why it happens:** Filter state is in `useState` instead of URL search params.
- **How to avoid:** `?cats=pothole,streetlight` in the URL. shadcn `ToggleGroup` with `onValueChange` calls `router.replace` (not `push` to avoid back-button filling with chip toggles).
- **Warning signs:** Refresh wipes filter; can't share a filtered view via link.
- **Phase 1:** Required for MAP-04. URL-first state is the pattern.

## Code Examples

Verified patterns from official sources:

### NextAuth v5 + Prisma + JWT + Role
[VERIFIED: authjs.dev — Role-based access control + Extending session]

```ts
// Already shown in Pattern 4. Re-listed for the planner's reference checklist.
// src/lib/auth.ts
import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from './db';

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt' },
  providers: [Google],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email! },
          select: { id: true, role: true },
        });
        if (dbUser) { token.uid = dbUser.id; token.role = dbUser.role; }
      }
      return token;
    },
    async session({ session, token }) {
      if (token.role) session.user.role = token.role as any;
      if (token.uid) session.user.id = token.uid as string;
      return session;
    },
  },
});
```

### HeatmapLayer with Amber Color Range
[VERIFIED: deck.gl HeatmapLayer docs]

```ts
// src/components/map/layers.ts
import { HeatmapLayer } from '@deck.gl/aggregation-layers';

const AMBER_RANGE: [number, number, number][] = [
  [255, 251, 235], [254, 215, 170], [253, 186, 116],
  [245, 158, 11],  [217, 119, 6],
];

export function buildHeatmapLayer(points: { lng: number; lat: number; weight: number }[]) {
  return new HeatmapLayer({
    id: 'amend-heatmap',
    data: points,
    getPosition: d => [d.lng, d.lat],
    getWeight: d => d.weight,
    radiusPixels: 50,
    intensity: 1.5,
    threshold: 0.05,
    aggregation: 'SUM',
    colorRange: AMBER_RANGE,
    opacity: 0.75,
  });
}
```

### Map Full-Screen Container
[VERIFIED: visgl/react-google-maps — Next.js App Router example]

```tsx
// src/app/(main)/page.tsx
'use client';

import dynamic from 'next/dynamic';

const MapContainer = dynamic(() => import('@/components/map/MapContainer'), {
  ssr: false,
  loading: () => <div className="grid h-screen w-screen place-items-center">Loading map…</div>,
});

export default function HomePage() {
  return <MapContainer />;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `google.maps.visualization.HeatmapLayer` | deck.gl `HeatmapLayer` via `GoogleMapsOverlay` | Deprecated May 2025, removed May 2026 | Native heatmap stops working; deck.gl is the recommended replacement. [VERIFIED] |
| `@google/generative-ai` | `@google/genai` (unified SDK) | Old SDK EOL Aug 2025 | New SDK has different API; can't mix. Phase 2 will use new SDK. |
| `next-auth@4` (stable) | `next-auth@5` (beta) | v5 stable for production in 2025 | v5 has native App Router; v4 requires pages/ workarounds. |
| `@next-auth/prisma-adapter` (v4) | `@auth/prisma-adapter` (v5) | Adapter moved packages with v5 | Wrong package = wrong table schema. |
| `@react-email/components` (split packages) | `react-email` (unified) | v4.0+ | Single import. Phase 5 will use this. |
| Google Maps raster tiles | Google Maps **Vector** maps | Continuous rollout | deck.gl `WebGlOverlayView` requires vector. |
| `Tailwind v4` (config changes) | `Tailwind v3.4.x` (stable) | v4 has breaking changes | shadcn/ui is validated against v3; stay on v3 with Next 14. |
| `Prisma 7` (Nov 2025 release) | `Prisma 6.x` | v7 too new for hackathon | v6 is battle-tested with Supabase pooler. |
| `useContext` for global state | `SWR` + Server Components | React 18 RSC + SWR v2 | No global store needed; SWR handles cache. |

**Deprecated/outdated:**
- **Redux/Zustand:** Overkill. Project constraints explicitly forbid. Use React state + SWR.
- **`google-map-react`:** Unmaintained. Use `@vis.gl/react-google-maps`.
- **`@googlemaps/react-wrapper`:** Low-level. No React components.
- **PostgreSQL PostGIS via Prisma:** Unsupported. Use `Float lat` + `Float lng` + Haversine.
- **CSS-in-JS (styled-components, emotion):** Conflicts with Tailwind + RSC. Use Tailwind only.
- **Webpack customization:** Not needed. Next.js 14 ships with Turbopack and SWC. Don't touch.

## Assumptions Log

> All claims in this research are either `[VERIFIED: ...]` (Context7 or npm registry) or `[CITED: ...]` (project research files). The few `[ASSUMED]` items below should be confirmed by the user or planner before locking into a plan.

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `lucide-react` and `tailwind-merge` are the default deps installed by shadcn/ui CLI | Standard Stack — Supporting | If user has a different shadcn preset, these may already be in or excluded. Trivial risk. |
| A2 | `tsx` is acceptable for running `prisma db seed` and one-off scripts | Standard Stack — Supporting | Could use `ts-node` instead, but `tsx` is the modern standard. |
| A3 | `@faker-js/faker` is not strictly needed if seed data is hand-curated for Mumbai authenticity | Standard Stack — Supporting | Hand-curated data looks better for demo. Faker feels generic. |
| A4 | The Google Maps JS API is already enabled on the user's Google Cloud project | Open Questions | If not, human must enable it. |
| A5 | The user has or will create a Supabase project with a public storage bucket named `seed-photos` | Open Questions | Seed script needs Supabase creds; without them, seed is local-only. |
| A6 | The committed color is exactly `#F59E0B` (Tailwind amber-500), not a tuned variant | Standard Stack | Per CONTEXT.md "Exact amber shade (HSL tweaks)" is "the agent's Discretion." If user wants a tweak, the 5-stop color range can be regenerated. |

**If this table were empty:** all stack/library decisions are verified. Only the human-supplied infrastructure (Supabase, Google Cloud) and tiny preference items remain.

## Open Questions

1. **Google Cloud project state for Maps + OAuth**
   - What we know: Both APIs must be enabled; Maps needs a Vector Map ID; OAuth needs redirect URI `http://localhost:3000/api/auth/callback/google` and the Vercel prod domain equivalent.
   - What's unclear: Whether the user has a GCP project set up or needs to create one.
   - Recommendation: First task in the plan = a `checkpoint:human-verify` to (a) enable Maps JS API + Google Identity, (b) create OAuth client, (c) create Vector Map ID, (d) restrict API key to localhost + Vercel domain.

2. **Supabase project state**
   - What we know: Need a Postgres DB (pooled + direct URLs) and a Storage bucket for seed photos.
   - What's unclear: Whether the user has a Supabase project.
   - Recommendation: Same checkpoint. Include steps to grab `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_SUPABASE_URL`, plus create the `seed-photos` bucket with public read.

3. **Photo selection for seed**
   - What we know: D-12 says "~8-10 stock JPEGs uploaded to Supabase Storage." Bandra, Andheri, Powai, Colaba, Dadar.
   - What's unclear: Where do the photos come from? Unsplash? Wikimedia? Hand-taken?
   - Recommendation: Unsplash with explicit license (free for commercial use, no attribution required). Pull 10-15 generic Indian street / pothole / streetlight / garbage / water leakage / damaged signage photos. Bundle in `public/seed-photos/` so they're in git. Seed script uploads them to Supabase Storage on first run.

4. **Should the role chip be a `Badge` or a custom pill?**
   - What we know: Discretion. Both work.
   - What's unclear: Aesthetic preference until DESIGN.md is resolved in later phases.
   - Recommendation: Use shadcn `Badge` with `className="bg-amber-100 text-amber-900 hover:bg-amber-100"` so the role color matches the committed color. Easy to swap later.

5. **Mid-demo issue injection (for the "wow" moment)**
   - What we know: D-15 progressive disclosure means heatmap dominates at city zoom. The demo's wow moment is showing the heatmap react in real time.
   - What's unclear: Does the demo need a "demo mode" that lets the user click a button to add a fake issue, or is the pre-seeded 40-issue dataset enough?
   - Recommendation: Pre-seeded is enough for the "wow" — the heatmap's hot spots in Bandra / Andheri will be visible. No demo-mode UI in Phase 1. Phase 2 adds real issue reporting which the user can demo.

## Environment Availability

> Phase 1 depends on the user's Google Cloud + Supabase accounts. The plan MUST include a human-verify checkpoint before scaffolding.

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | All build/dev tooling | ✓ | v26.3.0 (verified) | — |
| pnpm | Install (per AGENTS.md preference) | ✓ | 11.7.0 (verified) | npm 11.16.0 (also installed) |
| Git | Version control | ✓ | 2.54.0 (verified) | — |
| Supabase Postgres | DB | ✗ | — | Plan must provision (human checkpoint) |
| Supabase Storage | Seed photo upload | ✗ | — | Plan must provision (human checkpoint) |
| Google Maps JS API | Map rendering | ✗ | — | Plan must enable + restrict (human checkpoint) |
| Google OAuth | Sign-in (AUTH-01) | ✗ | — | Plan must create OAuth client (human checkpoint) |
| Supabase keepalive | Prevent 7-day pause | ✗ | — | Add Vercel cron in Phase 6 (deferred) |

**Local development:**
- The dev server runs with `pnpm dev` (assumes port 3000 unless 3000 is taken; the AGENTS.md rule says to use an existing node server if one is running).
- `prisma migrate dev` requires `DIRECT_URL` (port 5432).
- `prisma db seed` requires `DATABASE_URL` (port 6543) + `SUPABASE_SERVICE_ROLE_KEY` + JPEGs in `public/seed-photos/`.
- `next dev` requires `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (otherwise the map silently fails to load).

**Missing dependencies with no fallback:**
- All of the above (Supabase, Google Maps, Google OAuth) are required for the app to work. The plan cannot proceed without them. The `checkpoint:human-verify` must run before plan execution starts.

## Validation Architecture

> `workflow.nyquist_validation: true` in `.planning/config.json` — this section is required.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | None — greenfield, no existing tests |
| Config file | None — see Wave 0 |
| Quick run command | `pnpm tsc --noEmit` (type check) + `pnpm next build` (production build smoke) |
| Full suite command | Same as quick — Phase 1 ships no test framework; verification is end-to-end browser smoke + seed-data check |

**Why no test framework in Phase 1:** The phase is mostly UI rendering and configuration wiring. Logic is concentrated in two small services (`heatmap.service.ts`, `issue.service.ts`) which are pure functions and can be tested in later phases when the team has time to set up Vitest. Phase 1 success is "the demo works in the browser," which is verified by manual UAT + the production build passing.

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-01 | Google sign-in works | Manual UAT | (browser: click "Sign in with Google", complete flow) | — |
| AUTH-02 | Session persists across refresh | Manual UAT | (browser: sign in, F5, still signed in) | — |
| AUTH-03 | Role visible in session | Type check + manual UAT | `pnpm tsc --noEmit`; (DevTools: `useSession().data.user.role` returns string) | — |
| MAP-01 | Full-screen Google Map renders | Manual UAT | (browser: visit /, see Mumbai map, full viewport) | — |
| MAP-02 | Heatmap renders weighted density | Manual UAT | (browser: see amber glow concentrated in Bandra/Andheri at zoom 10-12) | — |
| MAP-03 | Status-colored pins | Manual UAT | (browser: zoom in to 14+, see pins in 4 colors) | — |
| MAP-04 | Filter chips toggle visibility | Manual UAT | (browser: click "Pothole" chip, pothole pins stay, others disappear) | — |
| MAP-05 | Heatmap intensity responds to status | Manual UAT | (run seed script with more resolved issues, watch heatmap dim) | — |
| MAP-06 | WebGL2 fallback | Manual UAT (forced) | (DevTools: toggle WebGL2 off via `Disable WebGL` flag, verify scatterplot renders) | — |
| INFR-02 | Postgres + Prisma | Build smoke | `pnpm prisma migrate dev` succeeds; `pnpm next build` succeeds | — |
| INFR-04 | Env validation at build | Build smoke | `pnpm next build` fails fast if any env var is missing | — |

### Sampling Rate

- **Per task commit:** `pnpm tsc --noEmit` (cheap, catches most errors) + `pnpm next build` (catches bundler / Tailwind / shadcn issues)
- **Per wave merge:** Manual UAT pass: open `/` in browser, walk through each requirement
- **Phase gate:** All 11 requirements verified; seed script run end-to-end; production build passing

### Wave 0 Gaps

- [ ] `prisma/schema.prisma` — User, Account, Session, VerificationToken, Category, Issue models
- [ ] `prisma/seed.ts` — 9 users + 6 categories + 40 issues + 10 JPEGs
- [ ] `public/seed-photos/*.jpg` — 8-10 stock JPEGs (Bandra street scene, Andheri pothole, Powai streetlight, etc.)
- [ ] `src/lib/env.ts` — Zod env validation
- [ ] `src/lib/db.ts` — Prisma client singleton
- [ ] `src/lib/auth.ts` — NextAuth v5 config
- [ ] `src/lib/constants.ts` — CATEGORIES, STATUS_COLORS, MUMBAI_CENTER
- [ ] `src/types/next-auth.d.ts` — Module augmentation for role
- [ ] `src/app/api/auth/[...nextauth]/route.ts` — NextAuth handler
- [ ] `src/app/api/heatmap/route.ts` — GET → WeightedPoint[]
- [ ] `src/app/api/issues/route.ts` — GET → IssueWithCategory[]
- [ ] `src/components/map/MapContainer.tsx` — APIProvider + Map (client)
- [ ] `src/components/map/DeckGlOverlay.tsx` — useMap + GoogleMapsOverlay (client)
- [ ] `src/components/map/layers.ts` — HeatmapLayer + ScatterplotLayer factories
- [ ] `src/components/map/useWebGL2Detection.ts` — Feature detection hook
- [ ] `src/components/map/IssuePins.tsx` — AdvancedMarker per issue (client)
- [ ] `src/components/FilterChips.tsx` — ToggleGroup bound to ?cats (client)
- [ ] `src/components/UserMenu.tsx` — useSession + DropdownMenu (client)
- [ ] `src/components/RoleChip.tsx` — Badge with role text
- [ ] `src/hooks/useHeatmapData.ts` — SWR '/api/heatmap' (client)
- [ ] `src/hooks/useIssues.ts` — SWR '/api/issues' (client)
- [ ] `src/lib/services/heatmap.service.ts` — computeWeightedPoints
- [ ] `src/lib/services/issue.service.ts` — listIssues
- [ ] `src/lib/services/auth.service.ts` — getCurrentUser (or inline in API route)
- [ ] `src/app/(main)/layout.tsx` — Server component wrapper (passes initial data to client)
- [ ] `src/app/(main)/page.tsx` — Dynamic-imported MapContainer
- [ ] `src/app/layout.tsx` — Root layout + SessionProvider
- [ ] `src/middleware.ts` — Edge middleware shell (permissive in Phase 1)
- [ ] `src/auth.config.ts` — Edge-safe auth config (for middleware)
- [ ] `next.config.mjs` — imports env.ts
- [ ] `components.json` — shadcn config
- [ ] `.env.example` — all required env vars
- [ ] `.env.local` — actual env values (gitignored)
- [ ] `tailwind.config.ts` — shadcn defaults + amber
- [ ] `app/globals.css` — Tailwind + CSS variables for amber

**No tests written in Phase 1.** The test framework decision (Vitest vs Jest vs Playwright) is deferred to a later phase. Phase 1 verification is end-to-end browser smoke + build smoke.

## Security Domain

> `security_enforcement` is not set in `.planning/config.json` (absent = enabled). Section included.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V1 Architecture | yes | Route groups `(auth)` / `(main)`; service layer isolation; computed-not-stored pattern. |
| V2 Authentication | yes | NextAuth v5 + Google provider; OAuth state handled by library. |
| V3 Session Management | yes | JWT strategy; `AUTH_SECRET` from `@t3-oss/env-nextjs`; cookie is `httpOnly`, `secure` in prod. |
| V4 Access Control | partial | Phase 1 has no role-gated routes; the role chip is informational. Middleware is permissive but the structure exists. Phase 5 will add real role checks. |
| V5 Input Validation | yes | Zod for API input; `@t3-oss/env-nextjs` for env vars; URL search params coerced via `URLSearchParams`. |
| V6 Cryptography | yes | JWT signed with `AUTH_SECRET` (32+ chars). No custom crypto. |
| V7 Error Handling | yes | Next.js default error boundaries; API routes return JSON `{ error: string }`. |
| V8 Data Protection | yes | `photoUrl` is a public Supabase Storage URL; no PII in DB beyond email + name. |
| V9 Communications | yes | HTTPS via Vercel in production; dev is HTTP localhost. |
| V10 Malicious Code | yes | No user-generated code execution; all queries parameterized via Prisma. |
| V11 Business Logic | partial | Phase 1 has no business logic flows yet; just reads. |
| V12 Files and Resources | yes | Stock JPEGs only (seed); no user uploads in Phase 1. |
| V13 API and Web Service | yes | Next.js route handlers; thin handlers that delegate to service layer. |
| V14 Configuration | yes | `.env.local` (gitignored); `.env.example` documents required vars; no secrets in code. |

### Known Threat Patterns for {stack}

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Google Maps API key scraping | Information Disclosure | API key restricted to localhost + Vercel domain in Google Cloud Console. |
| OAuth account takeover | Spoofing | NextAuth handles OAuth state, PKCE, token refresh. Reuse of leaked tokens is the user's responsibility. |
| Session hijacking | Spoofing | `httpOnly`, `secure` (in prod), `sameSite=lax` cookies (NextAuth default). |
| Prisma SQL injection | Tampering | All queries via Prisma Client (parameterized). `$queryRaw` only for Haversine (Phase 3) with parameterized inputs. |
| Env var leakage to client | Information Disclosure | `@t3-oss/env-nextjs` enforces server-only vars throw on client access. Client vars must be `NEXT_PUBLIC_` prefixed. |
| CSRF on state-changing requests | Tampering | Phase 1 has no writes. Phase 2+ uses Server Actions (built-in CSRF protection). |
| Mass assignment in API | Tampering | Phase 1 has no POST endpoints. Phase 2 will use Zod to whitelist accepted fields. |
| Supply chain attack (slop package) | Tampering | Package legitimacy gate run; all packages verified via `npm view` + `vercel/swr-site` or `visgl/*` or `vercel/next.js` repos. |

**Phase 1 has minimal security surface** because there are no writes. The biggest risks are the API key and the OAuth setup, both of which are human-verifiable at the checkpoint.

## Sources

### Primary (HIGH confidence)
- **Context7 /visgl/react-google-maps** — DeckGlOverlay component pattern, useMap hook, Next.js App Router example
- **Context7 /visgl/deck.gl** — HeatmapLayer Properties (colorRange, intensity, threshold), Limitations section (WebGL2 mobile), ScatterplotLayer React example
- **Context7 /websites/authjs_dev** — Role-based access control with JWT, extending session, JWT strategy with Google OAuth
- **Context7 /shadcn-ui/ui** — shadcn init command, components.json, Next.js layout setup
- **Context7 /vercel/swr-site** — keepPreviousData, useSWR with Next.js App Router, prefetch in Server Components
- **Context7 /t3-oss/t3-env** — createEnv pattern, server/client split, build-time validation
- **Context7 /prisma/prisma** — Datasource URL configuration, PrismaPgAdapter, separate migration connection
- **npm registry** — Version verification for all 19 packages in the stack

### Secondary (MEDIUM confidence)
- `.planning/research/STACK.md` — Locked stack, version compatibility notes, alternatives
- `.planning/research/ARCHITECTURE.md` — System overview, map data flow, service layer pattern
- `.planning/research/PITFALLS.md` — Critical pitfalls #1, #2, #8, #9, #12, #13
- `.planning/research/SUMMARY.md` — Phase ordering rationale
- `.planning/phases/01-foundation-map-core/01-CONTEXT.md` — All D-01 through D-22 decisions
- `docs/adr/0001-claim-resolve-lifecycle.md` — Status lifecycle (informs status enum)
- `docs/adr/0002-reopen-resolved-issues.md` — Reopen target (informs future status state machine)
- `CONTEXT.md` — Ubiquitous language (Issue, Citizen, Repairer, Admin, etc.)
- `PRODUCT.md` — Brand personality, anti-references (no gradients, no nested cards)
- `DESIGN.md` — Committed color rule, choreographed motion, flat layouts

### Tertiary (LOW confidence)
- None — all critical claims in this research are either VERIFIED via Context7/npm or CITED from project research files

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** — All 19 packages verified on npm registry; integration patterns verified in Context7 for deck.gl, vis.gl/react-google-maps, authjs, shadcn, swr, t3-env, prisma.
- Architecture: **HIGH** — Patterns confirmed via visgl deckgl-integration guide (the official example), authjs.dev docs, swr-site docs, and t3-env README.
- Pitfalls: **HIGH** — All 10 pitfalls in this research are either VERIFIED (Google Maps deprecation, deck.gl WebGL2 limitations) or CITED (Prisma PostGIS, NextAuth role) from the project's own PITFALLS.md.
- Security: **HIGH** — OWASP ASVS V1-V14 categories evaluated; all mitigations use standard Next.js + Prisma + NextAuth defaults.
- Validation: **MEDIUM** — No test framework in Phase 1; verification is manual UAT + build smoke. The choice to defer test framework to a later phase is per project constraints (hackathon timeline).

**Research date:** 2026-06-29
**Valid until:** 2026-08-29 (60 days; stack is stable; only risk is new major releases of next-auth beta or Prisma, which would be deliberate upgrade decisions)
