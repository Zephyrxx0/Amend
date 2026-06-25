# Project Research Summary

**Project:** Amend
**Domain:** Hyperlocal Civic Issue Tracker
**Researched:** 2026-06-25
**Confidence:** HIGH

## Executive Summary

Amend is a community-first civic issue tracker built on proven patterns from FixMyStreet and SeeClickFix, differentiated by its living heatmap visualization, AI-powered categorization, and community verification chain with geofencing. The tech stack (Next.js 14 + Prisma + Supabase + Google Maps + Gemini) is well-suited but requires awareness of specific integration pitfalls — particularly the deprecated Google Maps HeatmapLayer (must use deck.gl instead) and Gemini API rate limits.

The recommended approach is to build the map + reporting core first (the product IS the map), layer on verification and status lifecycle second, then add engagement features (XP, badges, leaderboard) and admin/AI insights last. This matches both feature dependencies and hackathon timeline constraints.

Key risks center on: deck.gl heatmap compatibility on mobile devices, browser geolocation accuracy for 500m verification radius, Gemini API reliability during demo, and Supabase free tier pausing. All are mitigable with fallbacks and pre-seeded demo data.

## Key Findings

### Recommended Stack

The stack is locked per project constraints. Key version decisions:

**Core technologies:**
- Next.js 14.2.25: Patches CVE-2025-29927; stay on 14.x
- deck.gl 9.3.0 + @deck.gl/google-maps: Replaces deprecated native HeatmapLayer (deprecated May 2025, removal May 2026)
- @google/genai 2.10.0: New unified SDK (replaces deprecated @google/generative-ai, EOL Aug 2025)
- next-auth 5.0.0-beta.25: v5 beta with native App Router support
- Prisma 6.8.0: Stable; avoid v7 for hackathon

**Critical stack decisions:**
- deck.gl over native Google Maps heatmap (deprecated)
- SWR for client data fetching (no global state management)
- Separate lat/lng Float columns (no PostGIS — Prisma doesn't support it)
- Haversine formula in raw SQL for distance calculations

### Expected Features

**Must have (table stakes):**
- Map-based pin-drop reporting with photo
- Status lifecycle tracking (Reported → Verified → In Progress → Resolved)
- Email notifications on status change
- Issue categorization (AI-assisted)
- Search/filter by category and status
- Responsive mobile web

**Should have (differentiators):**
- Living heatmap (civic health visualization)
- Community verification chain (3 upvotes within 500m)
- AI photo categorization (Gemini Vision)
- Mandatory Claim + AI resolution verification
- Civic Health Score per zone
- XP/badges with dual pools

**Defer (v2+):**
- Real-time updates (Supabase Realtime)
- Anonymous reporting
- PDF complaint letter export
- PWA manifest

### Architecture Approach

Next.js 14 App Router full-stack monolith. Server Actions for mutations, API routes for SWR-fetched reads. Service layer pattern (IssueService, VerificationService, AIService, GeoUtil) separates business logic from route handlers. deck.gl GoogleMapsOverlay for heatmap rendering. Computed-not-stored pattern for Civic Health Score and zones.

**Major components:**
1. Map + Heatmap Layer (deck.gl) — core visualization
2. Issue Lifecycle State Machine — status transitions with guards
3. AI Service (Gemini Flash for vision, Pro for text) — categorization + letters
4. Verification Engine — proximity check + vote counting
5. Computed Score Engine — zone health from issue data

### Critical Pitfalls

1. **Google Maps HeatmapLayer deprecated** — must use deck.gl from day one; cannot switch later
2. **deck.gl blank on some Android devices** — need WebGL2 detection + fallback visualization
3. **Browser geolocation inaccuracy** — 500m check fails on desktop; need accuracy threshold + manual pin override
4. **Gemini rate limits (15 RPM free tier)** — pre-seed demo data; queue requests with backoff
5. **Gemini Vision returns unparseable JSON** — use structured output mode + Zod validation + fallback
6. **iPhone HEIC photos** — force JPEG/PNG accept or convert client-side before upload
7. **Supabase pauses after 7 days inactivity** — add keepalive cron; verify before demo
8. **NextAuth session doesn't include role** — must extend jwt + session callbacks + TypeScript types

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Foundation + Map Core
**Rationale:** Map IS the product; deck.gl integration is architectural and must be correct from start
**Delivers:** Auth, database schema, Google Maps with deck.gl heatmap, basic issue CRUD
**Addresses:** Table stakes (auth, map, photo upload)
**Avoids:** Pitfall 1 (deprecated heatmap), Pitfall 8 (Prisma geospatial), Pitfall 9 (NextAuth role)

### Phase 2: AI + Reporting Flow
**Rationale:** AI categorization is the zero-friction differentiator; depends on photo upload from Phase 1
**Delivers:** Issue reporting with Gemini Vision categorization, photo upload to Supabase
**Addresses:** AI categorization, photo handling
**Avoids:** Pitfall 4 (rate limits), Pitfall 5 (unparseable responses), Pitfall 6 (HEIC)

### Phase 3: Community Verification + Status Lifecycle
**Rationale:** Verification chain requires map + auth + geolocation; status machine enables all downstream features
**Delivers:** Upvote with 500m check, full status lifecycle, Claim/Resolve with AI photo verify
**Addresses:** Verification, status management, Claim/Resolve (ADR-0001), Reopen (ADR-0002)
**Avoids:** Pitfall 3 (geolocation inaccuracy), Pitfall 11 (gaming)

### Phase 4: SLA + Engagement
**Rationale:** SLA needs status lifecycle; XP/badges need all user actions defined
**Delivers:** SLA computation, overdue detection, XP system, badges, leaderboard
**Addresses:** Issue aging, gamification, leaderboard
**Avoids:** Pitfall 10 (timezone issues)

### Phase 5: Dashboards + AI Insights
**Rationale:** Depends on all data being in system; admin features are highest-complexity, lowest-demo-risk
**Delivers:** Repairer dashboard, Admin dashboard, AI Insights, complaint letter, Civic Health Score display
**Addresses:** Admin features, AI insights, complaint letters, notifications

### Phase 6: Polish + Demo
**Rationale:** Day 5 rule — nothing new, fixes and seed data only
**Delivers:** Seed scripts, demo flow rehearsal, error states, loading states
**Addresses:** Demo readiness

### Phase Ordering Rationale

- Map/heatmap must come first — it's architectural (deck.gl integration touches everything)
- AI categorization depends on photo upload infrastructure
- Verification depends on both map (proximity) and auth (identity)
- Status lifecycle is a dependency for SLA, dashboards, and notifications
- Gamification requires all user actions to be defined first
- Admin/insights are demo-able with pre-seeded data if time runs short

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 1:** deck.gl + Google Maps integration specifics; WebGL2 fallback strategy
- **Phase 2:** Gemini structured output mode; image preprocessing pipeline
- **Phase 3:** Haversine formula in Prisma raw queries; state machine implementation

Phases with standard patterns (skip research-phase):
- **Phase 4:** SLA is simple datetime math; XP is counter increments
- **Phase 5:** Dashboard is data display; AI insights is prompt engineering
- **Phase 6:** Seed scripts and UI polish are standard

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All technologies confirmed available and compatible |
| Features | HIGH | Clear differentiation from existing civic platforms |
| Architecture | HIGH | Standard Next.js patterns with well-documented deck.gl integration |
| Pitfalls | HIGH | Specific, actionable, with verified workarounds |

**Overall confidence:** HIGH

### Gaps to Address

- deck.gl WebGL2 fallback: needs real device testing during Phase 1
- Gemini structured output mode availability: verify in @google/genai 2.10.0
- Supabase connection pooling for Vercel serverless: may need Supabase connection string with `?pgbouncer=true`

## Sources

- Google Maps Platform deprecation notice (May 2025)
- vis.gl/react-google-maps examples (deck.gl heatmap)
- @google/genai SDK migration guide
- NextAuth v5 beta documentation
- Prisma GitHub issue #2789 (PostGIS support)
- FixMyStreet architecture case study
- SeeClickFix feature analysis
- Accenture 2024 civic engagement gamification study

---
*Research completed: 2026-06-25*
*Ready for roadmap: yes*
