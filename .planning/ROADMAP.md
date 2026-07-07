# Roadmap: Amend

**Created:** 2026-06-25
**Phases:** 7
**Requirements:** 48
**Granularity:** Standard

## Phase Overview

| # | Phase | Goal | Requirements | Success Criteria |
|---|-------|------|--------------|------------------|
| 1 | Foundation + Map Core | Auth, database, and the living heatmap rendering | AUTH-01,02,03, MAP-01,02,03,04,05,06, INFR-02,04 | 5 |
| 2 | AI + Issue Reporting | Zero-friction report flow with Gemini categorization | REPT-01,02,03,04,05,06,07, AI-01,02,03, INFR-03 | 4 |
| 3 | Verification + Status Lifecycle | Community verification chain and full status state machine | VERF-01,02,03,04,05, STAT-01,02,03,04,05,06,07, AI-06 | 5 |
| 4 | SLA + Gamification | Time pressure and engagement mechanics | SLA-01,02,03, GAME-01,02,03,04,05 | 4 |
| 5 | Dashboards + AI Features | Role-specific views, insights, letters, notifications | AUTH-04, AI-04,05, DASH-01,02,03,04, NOTF-01,02 | 5 |
| 6 | Polish + Deploy | Production-ready, demo-rehearsed, deployed | INFR-01 | 3 |
| 7 | Fix missing config, broken auth, and security issues | Fix all missing/broken configuration, broken authentication, and security issues | AUTH-01,02,03, INFR-01,04 | 4 |
| 8 | Data Pipeline & Sensor Integration | 3/3 | Complete   | 2026-07-07 |
| 9 | Fused Map & Visualization | Heatmap tiles, Satellite markers, Layer toggles, Zone summary | MAP-10, MAP-11, MAP-12, MAP-13 | 4 |
| 10 | Pollution Severity Score & Triggers | 2/2 | Complete   | 2026-07-07 |
| 11 | Municipal Operations Dashboard | Desktop layout, Live Alerts, Zone Analytics, Resource Deployment | MUNI-01, MUNI-02, MUNI-03, MUNI-04 | 4 |
| 12 | AI Forecasts & Intelligence | Zone Risk Summary, 24h Forecast, Deployment Recommendations | AI-10, AI-11, AI-12 | 3 |
| 13 | Advanced Notifications & Push | Web Push API, Spike alerts, SLA alerts | NOTF-10, NOTF-11, NOTF-12 | 3 |
---

## Phase 1: Foundation + Map Core

**Goal:** Set up auth, database schema, and render the living heatmap — the core product surface.

**Requirements:** AUTH-01, AUTH-02, AUTH-03, MAP-01, MAP-02, MAP-03, MAP-04, MAP-05, MAP-06, INFR-02, INFR-04

**Depends on:** Nothing (first phase)

**Success Criteria:**

1. User can sign in with Google and session persists across refresh
2. Google Map renders full-screen with deck.gl HeatmapLayer showing weighted issue density
3. Issue pins render with correct status colors and category filter chips toggle visibility
4. Heatmap responds to data changes (adding/resolving issues changes intensity)
5. WebGL2 detection in place with fallback for unsupported devices

**Plans:** 5 plans
Plans:

- [x] 01-01-PLAN.md — Project scaffold: Next.js 14, all deps, shadcn/ui, Tailwind amber, env validation (INFR-04)
- [x] 01-02-PLAN.md — Prisma schema + DB push + core types + constants + root layout (INFR-02)
- [x] 01-03-PLAN.md — Auth system: NextAuth v5 Google OAuth + JWT + role callbacks + UserMenu (AUTH-01, AUTH-02, AUTH-03)
- [x] 01-04-PLAN.md — Data layer: heatmap service + API routes + SWR hooks + seed script (MAP-01, MAP-05, INFR-02)
- [x] 01-05-PLAN.md — Map product surface: deck.gl heatmap + pins + filter chips + pages (MAP-01, MAP-02, MAP-03, MAP-04, MAP-05, MAP-06)

**UI hint:** yes

**Research flag:** deck.gl + Google Maps integration; WebGL2 fallback strategy

---

## Phase 2: AI + Issue Reporting

**Goal:** Enable zero-friction issue reporting — snap a photo, AI handles categorization, pin appears on map.

**Requirements:** REPT-01, REPT-02, REPT-03, REPT-04, REPT-05, REPT-06, REPT-07, AI-01, AI-02, AI-03, INFR-03

**Depends on:** Phase 1

**Success Criteria:**

1. User can upload/capture photo, get AI categorization in <3s, and submit issue
2. Photo compressed client-side and stored in Supabase Storage with signed URL retrieval
3. Gemini returns structured JSON category+severity; parse failures fall back gracefully
4. New issue pin appears on map immediately after submission; heatmap updates

**UI hint:** yes

**Research flag:** Gemini structured output; image preprocessing; HEIC handling

**Plans:** 5 plansPlans:
**Wave 1**

- [x] 02-01-PLAN.md — Dependencies, Prisma schema (severity field), env validation, shadcn components, test scaffold
- [x] 02-02-PLAN.md — AI service (Gemini categorization + Zod fallback), storage service (Supabase upload), TypeScript types

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 02-03-PLAN.md — Issue service extension (createIssue, findNearbyIssues), nearby API route, createIssue Server Action

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 02-04-PLAN.md — Report flow UI: PhotoStep, ReviewStep, ConfirmStep, support components (FAB, progress dots, scanning overlay, pulse ring, geolocation hook)

**Wave 4** *(blocked on Wave 3 completion)*

- [x] 02-05-PLAN.md — ReportFlow orchestrator + MapContainer integration (sheet lifecycle, submit animation, SWR cache mutation)

---

## Phase 3: Verification + Status Lifecycle

**Goal:** Community verification chain with geofencing and full claim/resolve lifecycle with AI photo verification.

**Requirements:** VERF-01, VERF-02, VERF-03, VERF-04, VERF-05, STAT-01, STAT-02, STAT-03, STAT-04, STAT-05, STAT-06, STAT-07, AI-06

**Depends on:** Phase 2

**Success Criteria:**

1. User within 500m can upvote; 3 upvotes auto-transitions to Verified (server-side Haversine check)
2. Geolocation accuracy check rejects inaccurate positions and offers manual pin alternative
3. Repairer can Claim → In Progress → upload resolution photo → AI verifies → Resolved
4. Unclaim reverts to Verified; Reopen returns Resolved to Verified (preserving verification)
5. Full status history timeline recorded with actor and timestamp

**UI hint:** yes

**Research flag:** Haversine in Prisma raw queries; state machine guards; geolocation UX

**Plans:** 5 plans
Plans:
**Wave 1**

- [x] 03-01-PLAN.md — Foundation: schema (Upvote, StatusHistory, Issue fields), sonner, types, listIssues extension (VERF-04, STAT-07)
- [x] 03-04-PLAN.md — AI photo comparison service + resolution photo storage extension (AI-06, STAT-05)

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 03-02-PLAN.md — Verification service + Server Action: upvote with proximity guard, auto-transition on 3rd upvote (VERF-01, VERF-02, VERF-03, VERF-04)
- [x] 03-03-PLAN.md — Status service + Server Actions: state machine, claim, resolve, unclaim, reopen, admin verify (STAT-01 through STAT-07, VERF-05)

**Wave 3** *(blocked on Wave 1+2 completion)*

- [x] 03-05-PLAN.md — UI + Integration: role-aware info window, AccuracyMiniMap, ResolveSheet, Sonner toasts, SWR mutations (all 13 requirements)

---

## Phase 4: SLA + Gamification

**Goal:** Add time pressure via SLA breach detection and engagement via XP, badges, and leaderboard.

**Requirements:** SLA-01, SLA-02, SLA-03, GAME-01, GAME-02, GAME-03, GAME-04, GAME-05

**Depends on:** Phase 3

**Success Criteria:**

1. SLA deadline auto-computed per issue; overdue issues marked red on map and in dashboards
2. XP correctly awarded for all tracked actions (report, verify, resolve, verified-bonus)
3. At least 4 badges awarded at correct milestones with separate citizen/repairer pools
4. Leaderboard renders top reporters with weekly/all-time toggle and zone filter

**UI hint:** yes

**Research flag:** None — standard patterns (datetime math, counter increments)

**Plans:** 4 plans
Plans:

- [x] 04-01-PLAN.md — Schema: XPHistory, Badge, UserBadge models + User.xp + Issue.zone + SLA_CONFIG + badge constants + db push (SLA-01, GAME-02, GAME-03)
- [x] 04-02-PLAN.md — Services: gamification.service (XP/badges/leaderboard) + SLA extensions to issue, heatmap, verification, status services (SLA-01, SLA-02, SLA-03, GAME-01, GAME-02)
- [x] 04-03-PLAN.md — API + Actions: /api/leaderboard, /api/user/me, Server Action XP/SLA wiring + revalidation (GAME-01, GAME-04, GAME-05, SLA-03)
- [x] 04-04-PLAN.md — UI: UserMenu XP/badges, InfoWindow overdue badge, Leaderboard page with period/zone filters (SLA-02, GAME-04, GAME-05)

---

## Phase 5: Dashboards + AI Features

**Goal:** Role-specific dashboards, AI complaint letters, AI insights, email notifications.

**Requirements:** AUTH-04, AI-04, AI-05, DASH-01, DASH-02, DASH-03, DASH-04, NOTF-01, NOTF-02

**Depends on:** Phase 4

**Success Criteria:**

1. Repairer dashboard shows issues sorted overdue-first with claim/resolve actions
2. Admin dashboard shows aggregate stats + Civic Health Score per zone (0-100, color-coded)
3. AI Insights panel surfaces top risk zones and recurring patterns from issue history
4. Complaint letter generates formal letter from issue data in <3s with copy/download
5. Email notifications fire on status changes via Resend with clean templates

**UI hint:** yes

**Research flag:** Prompt engineering for insights; Resend integration

**Plans:** 5 plans
Plans:
**Wave 0**

- [x] 05-01-PLAN.md — Foundation: resend + react-email install, Phase 5 types, test scaffold, email service + templates (NOTF-01, NOTF-02)

**Wave 1** *(blocked on Wave 0 completion)*

- [x] 05-02-PLAN.md — AI service extensions (complaint letter + insights) + dashboard service (repairer queue, admin stats, health scores, role promotion) (AI-04, AI-05, DASH-01, DASH-02, DASH-04)

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 05-03-PLAN.md — API routes + Server Actions (complaint, insights, admin, status email integration) + middleware role gating (AUTH-04, AI-04, AI-05, DASH-01, DASH-02, DASH-04, NOTF-01)

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 05-04-PLAN.md — Dashboard pages (/repairer + /admin) + components (RepairerQueueTable, AdminStatsGrid, CivicHealthScore, AIInsightsPanel, UserManagement) (AUTH-04, DASH-01, DASH-02, DASH-03, DASH-04)
- [x] 05-05-PLAN.md — UI Integration: UserMenu dashboard links, InfoWindowActions complaint letter button, ComplaintLetterSheet bottom sheet (AI-04)

---

## Phase 6: Polish + Deploy

**Goal:** Production deploy, seed data for all roles, demo flow rehearsed, error/loading states polished.

**Requirements:** INFR-01

**Depends on:** Phase 5

**Success Criteria:**

1. App deployed on Vercel with production build passing (no build errors)
2. Seed script creates demo data for citizen, repairer, and admin flows
3. 60-90s demo flow executes end-to-end without dead ends or errors

**UI hint:** yes

**Research flag:** None — polish and deployment

**Plans:** 4 plans
Plans:

- [ ] 06-01-PLAN.md — Build readiness: fix RESEND_API_KEY in env.ts, pnpm approve-builds, clean build verification (INFR-01)
- [ ] 06-02-PLAN.md — UI polish: loading.tsx, error.tsx, empty states, auth error guards for all data routes (INFR-01)
- [ ] 06-03-PLAN.md — Seed script extension: upvotes, status history, claims, XP, badges, resolution photos (INFR-01)
- [ ] 06-04-PLAN.md — Demo script + deployment: DEMO-SCRIPT.md, final build verification, deployment preparation (INFR-01)

---

## Coverage Verification

**Total v1 requirements:** 48
**Mapped to phases:** 48
**Unmapped:** 0 ✓

All requirements have exactly one owning phase.

### Phase 7: Fix missing config, broken auth, and security issues

**Goal:** Fix all missing/broken configuration, broken authentication, and security issues — fail-fast env validation, auth-gated API routes, hardened session cookies, security headers, rate limiting, input validation, sanitized error logging, clean production build.

**Requirements:** AUTH-01, AUTH-02, AUTH-03, INFR-01, INFR-04
**Depends on:** Phase 6
**Plans:** 4 plans

Plans:

- [x] 07-01-PLAN.md — Config foundation: env vars required, test scaffold, prisma db push + seed (INFR-04)
- [x] 07-02-PLAN.md — Auth hardening: middleware gating, session cookie hardening, server-side identity (AUTH-01, AUTH-02, AUTH-03)
- [x] 07-03-PLAN.md — Security hardening: security headers, rate limiting, input validation, log sanitization (INFR-01, INFR-04)
- [x] 07-04-PLAN.md — Lint fixes + cleanup: fix all lint errors, delete Firebase JSON, clean build (INFR-01)

---
*Roadmap created: 2026-06-25*
*Last updated: 2026-06-25 after initial creation*

## Phase 8: Data Pipeline & Sensor Integration

**Goal:** Set up external data fetching and background jobs for real-time sensor and satellite data.

**Requirements:** DATA-01, DATA-02, DATA-03
**Depends on:** Phase 7

## Phase 9: Fused Map & Visualization

**Goal:** Render the new Google AQI and NASA FIRMS layers on the map, with layer toggles and a detailed zone summary panel.

**Requirements:** MAP-10, MAP-11, MAP-12, MAP-13
**Depends on:** Phase 8

## Phase 10: Pollution Severity Score & Triggers

**Goal:** Implement the PSS algorithm that fuses the 3 data signals and automatically triggers municipal alerts.

**Requirements:** DATA-04, MUNI-05
**Depends on:** Phase 9

**Plans:** 2/2 plans complete
**Wave 1**

- [x] 10-01-PLAN.md — Schema + Types: MunicipalAlert model, AlertStatus enum, PSS TypeScript types, db push (DATA-04, MUNI-05)

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 10-02-PLAN.md — PSS Service + Integration: computePss, checkAndTriggerAlert, cron inline triggers, API endpoint, unit tests (DATA-04, MUNI-05)

## Phase 11: Municipal Operations Dashboard

**Goal:** Build the desktop-first split-pane dashboard for municipal operators, including Live Alerts, Zone Analytics, and Resource Deployment.

**Requirements:** MUNI-01, MUNI-02, MUNI-03, MUNI-04
**Depends on:** Phase 10

**Plans:** 3 plans
**Wave 1**
- [ ] 11-01-PLAN.md — Foundation: ResourceDeployment model, types, services, API routes, SWR hooks, MapContainer zone-click prop, Bklit install, test scaffold, DB push (MUNI-01, MUNI-02, MUNI-03, MUNI-04)

**Wave 2** *(blocked on Wave 1 completion)*
- [ ] 11-02-PLAN.md — Server Actions + Page Shell: alert lifecycle actions, deployment creation action, municipal page with split-pane grid, tab system (URL params), auth guard, zone context (MUNI-01, MUNI-02, MUNI-04)

**Wave 3** *(blocked on Wave 2 completion)*
- [ ] 11-03-PLAN.md — UI Components: ExpandingAlertCard, AlertActionButtons, DeploymentForm, DeploymentList, AQITrendChart, CitizenReportChart + page integration (MUNI-02, MUNI-03, MUNI-04)

## Phase 12: AI Forecasts & Intelligence

**Goal:** Zone Risk Summary, 24h Forecast Narrative, and Deployment Recommendations — three AI-powered operational intelligence features using Gemini Flash on the municipal dashboard.

**Requirements:** AI-10, AI-11, AI-12
**Depends on:** Phase 11

**Plans:** 3 plans

**Wave 1**
- [ ] 12-01-PLAN.md — Foundation: Prisma schema (recommendation fields), TypeScript types, AI service functions (AI-10, AI-11, AI-12)

**Wave 2** *(blocked on Wave 1 completion)*
- [ ] 12-02-PLAN.md — Server Actions (forecasts.ts) + alert service recommendation query (AI-10, AI-11, AI-12)
- [ ] 12-03-PLAN.md — UI components: ZoneRiskSummary, ForecastNarrative, ExpandingAlertCard recommendation section, page wiring (AI-10, AI-11, AI-12)

## Phase 13: Advanced Notifications & Push

**Goal:** Implement Web Push API for browser notifications and configure email alerts for air quality spikes and SLA breaches.

**Requirements:** NOTF-10, NOTF-11, NOTF-12
**Depends on:** Phase 11

**Plans:** 4 plans

**Wave 1**
- [ ] 13-01-PLAN.md — Schema + Foundation: PushSubscription, FollowedZone models, types, constants, env vars, test scaffold, DB push (NOTF-10, NOTF-11, NOTF-12)

**Wave 2** *(blocked on Wave 1 completion)*
- [ ] 13-02-PLAN.md — Push Service + Server Actions: web-push, sw.js, notification.service, email extension, AQI email template, API route, Server Actions, hooks (NOTF-10)

**Wave 3** *(blocked on Wave 2 completion, plans run in parallel)*
- [ ] 13-03-PLAN.md — Trigger Integration: SLA cron endpoint, AQI spike detection, PSS push hook (NOTF-11, NOTF-12)
- [ ] 13-04-PLAN.md — UI: FollowZoneButton, PushManager, ZoneSummarySheet follow section, UserMenu notification dialog (NOTF-10, NOTF-11)

---
*Roadmap updated for Milestone 2.0*
