# Amend — Civic Issue Intelligence Platform

> *A hyperlocal civic intelligence platform where communities report, verify, and track issues — powered by AI and visualized through a fused living city map.*

---

## Table of Contents

1. [What This Project Is](#1-what-this-project-is)
2. [Vision & Problem Statement](#2-vision--problem-statement)
3. [Core Concept & Living Loop](#3-core-concept--living-loop)
4. [System Architecture Overview](#4-system-architecture-overview)
5. [Layer Architecture](#5-layer-architecture)
6. [Component Map](#6-component-map)
7. [Data Models (Prisma Schema)](#7-data-models-prisma-schema)
8. [AI Integration Architecture](#8-ai-integration-architecture)
9. [Data Flow Diagrams](#9-data-flow-diagrams)
10. [Auth & Security Architecture](#10-auth--security-architecture)
11. [Notification Architecture](#11-notification-architecture)
12. [User Roles & Permissions](#12-user-roles--permissions)
13. [Feature Breakdown](#13-feature-breakdown)
14. [User Flows](#14-user-flows)
15. [Screen-by-Screen Breakdown](#15-screen-by-screen-breakdown)
16. [Tech Stack](#16-tech-stack)
17. [Scope Contract](#17-scope-contract)
18. [Milestone Map & Phase Architecture](#18-milestone-map--phase-architecture)
19. [Demo Flow (Judge's View)](#19-demo-flow-judges-view)
20. [Pitch Structure](#20-pitch-structure)

---

## 1. What This Project Is

**Amend** is a civic issue intelligence platform — not just a reporter. It's a unified system that fuses **citizen reports**, **AI analysis**, **satellite fire data (NASA FIRMS)**, and **real-time air quality sensors (Google AQI)** into a single intelligence layer.

Citizens snap a photo of a pothole, broken streetlight, or garbage dump; Gemini 2.5 Flash instantly categorizes it and assesses severity. The community verifies through geofenced upvotes. Repairers claim, fix, and close the loop. Municipal operators get a real-time dashboard with AI-generated risk summaries, forecasts, and deployment recommendations.

The product's heart is a **living fused city map** — a deck.gl-powered heatmap showing issue density, AQI zones, and satellite fire hotspots on a single Google Maps canvas.

### Why It's Different

| Dimension | Traditional | Amend |
|-----------|------------|-------|
| **Reporting** | Phone calls or web forms | Snap photo → AI categorizes instantly |
| **Verification** | Single person's word | 3-person geofenced community verification |
| **Accountability** | None after reporting | SLA deadlines, overdue badges, complaint letters |
| **Data sources** | Citizen-only | Citizens + NASA FIRMS + Google AQI fused |
| **Intelligence** | Static issue list | AI risk summaries, forecasts, recommendations |
| **Visualization** | Table/spreadsheet | Living heatmap that heals as issues resolve |
| **Trust** | No fraud prevention | AI photo comparison for resolution verification |
| **Engagement** | None | XP, badges, leaderboards, zone following |

---

## 2. Vision & Problem Statement

Civic issues — potholes, broken streetlights, waterlogging, garbage — go unreported or unresolved because:
- There's no easy way to report them
- No accountability after reporting
- No visibility into whether anyone else cares or if anything is being done
- No intelligence layer connecting citizen reports to environmental data

**Amend** fixes this. It's a community-first civic intelligence platform where citizens report issues with a photo and location, AI instantly categorizes and assesses them, the community verifies them through upvotes, and repairers close the loop by updating status. Above it all, an AI intelligence layer provides risk analysis, forecasts, and recommendations by fusing citizen data with satellite and sensor data.

---

## 3. Core Concept & Living Loop

> **The map IS the product.**

Not a form that happens to have a map. Not a list with a map sidebar. A fused heatmap that shows the civic pulse of the city, with every report, verification, resolution, AQI reading, and satellite hotspot reflected in real time.

**The core loop:**
```
Citizen reports → AI categorizes + assesses → Community verifies → Repairer claims + resolves → Map heals
                        ↕                                                    ↕
                  AI verifies resolution photo                        SLA clock ticks
                        ↕                                                    ↕
            NASA FIRMS + Google AQI → PSS Algorithm → Municipal Alert → AI Deployment Recommendation
```

**The extended intelligence loop (v2.0):**
```
Satellite (FIRMS) ──┐
                     ├──→ PSS (Pollution Severity Score) ──→ Municipal Alert ──→ AI Recommendations
Google AQI API ────┘                          ↕
                                    AI Zone Risk Summary
                                    AI Forecast Narrative
```

---

## 4. System Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                              BROWSER (Client)                                         │
│  ┌─────────────────┐  ┌────────────────┐  ┌────────────────┐  ┌──────────────────┐   │
│  │  Fused Map View │  │ Issue Report   │  │ Dashboards     │  │  Auth UI         │   │
│  │  (deck.gl)      │  │ Flow (Steps)   │  │ (Admin/Repair/ │  │  (Firebase Auth) │   │
│  │  Google Maps    │  │ Photo→AI→Submit│  │  Municipal)    │  │                  │   │
│  └────────┬────────┘  └───────┬────────┘  └───────┬────────┘  └────────┬─────────┘   │
│           │                   │                    │                    │              │
│           │  SWR fetches      │ Server Actions     │  SWR/fetch         │ Firebase SDK │
│           ▼                   ▼                    ▼                    ▼              │
└──────────────────────────────────────────────────────────────────────────────────────┘
                                          │
                                          ▼
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                           NEXT.JS 14 APP ROUTER                                       │
│                                                                                       │
│  ┌─────────────────────────────────────────────────────────────────────────────┐      │
│  │                         MIDDLEWARE LAYER                                      │      │
│  │  ● Session cookie validation (Firebase Admin verifySessionCookie)             │      │
│  │  ● API route protection (public routes bypass)                                │      │
│  │  ● Rate limiting (LRU cache)                                                  │      │
│  │  ● Security headers (CSP, HSTS, X-Frame, etc.)                               │      │
│  └─────────────────────────────────────────────────────────────────────────────┘      │
│                                                                                       │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────────────────────┐      │
│  │   API ROUTES     │  │  SERVER ACTIONS  │  │  PAGES (Server/Client)          │      │
│  │  (Read-heavy)    │  │  (All mutations) │  │                                 │      │
│  │  /api/heatmap    │  │  actions/issues  │  │  / → HomePageClient (Map)       │      │
│  │  /api/issues     │  │  actions/verify  │  │  /leaderboard                   │      │
│  │  /api/zones      │  │  actions/status  │  │  /repairer                      │      │
│  │  /api/leaderboard│  │  actions/admin   │  │  /admin                         │      │
│  │  /api/dashboard  │  │  actions/alerts  │  │  /municipal                     │      │
│  │  /api/firms      │  │  actions/ai      │  │                                 │      │
│  │  /api/cron/*     │  │  actions/notifs  │  │                                 │      │
│  └────────┬─────────┘  └────────┬─────────┘  └────────────────────────────────┘      │
│           │                     │                                                      │
│           └──────────┬──────────┘                                                      │
│                      ▼                                                                 │
│  ┌─────────────────────────────────────────────────────────────────────────────┐      │
│  │                         SERVICE LAYER                                        │      │
│  │                                                                              │      │
│  │  ┌──────────────┐  ┌───────────────┐  ┌──────────────┐  ┌────────────────┐  │      │
│  │  │ issue.service│  │ status.service │  │ ai.service   │  │ sensor.service │  │      │
│  │  │ (CRUD, nearby│  │ (state machine│  │ (7 Gemini     │  │ (Google AQI +  │  │      │
│  │  │  proximity)  │  │  guards, tx)  │  │  functions)  │  │  NASA FIRMS)   │  │      │
│  │  └──────────────┘  └───────────────┘  └──────────────┘  └────────────────┘  │      │
│  │  ┌──────────────┐  ┌───────────────┐  ┌──────────────┐  ┌────────────────┐  │      │
│  │  │ verify.service│ │ dashbord.svc  │  │ pss.service  │  │ notif.service  │  │      │
│  │  │ (proximity +  │ │ (admin/repair │  │ (PSS comp +  │  │ (web-push +    │  │      │
│  │  │  auto-verify) │ │  health scr)  │  │  alert trig) │  │  zone follow)  │  │      │
│  │  └──────────────┘  └───────────────┘  └──────────────┘  └────────────────┘  │      │
│  │  ┌──────────────┐  ┌───────────────┐  ┌──────────────┐  ┌────────────────┐  │      │
│  │  │ email.service│  │ deploymnt.svc │  │ alert.service│  │ analytic.svc   │  │      │
│  │  │ (Resend +    │  │ (resource     │  │ (municipal    │  │ (zone analytic)│  │      │
│  │  │  React Email)│  │  deployments) │  │  alerts CRUD) │  │               │  │      │
│  │  └──────────────┘  └───────────────┘  └──────────────┘  └────────────────┘  │      │
│  │  ┌──────────────┐  ┌───────────────┐  ┌──────────────┐                       │      │
│  │  │ auth.service │  │ storage.svc   │  │ gamif.svc    │                       │      │
│  │  │ (session     │  │ (Supabase     │  │ (XP/badges/  │                       │      │
│  │  │  cookie)     │  │  signed URLs) │  │  leaderboard)│                       │      │
│  │  └──────────────┘  └───────────────┘  └──────────────┘                       │      │
│  └─────────────────────────────────────────────────────────────────────────────┘      │
│                                                                                       │
└──────────────────────────────────────────────────────────────────────────────────────┘
                                          │
          ┌───────────────────────────────┼───────────────────────────────┐
          ▼                               ▼                               ▼
┌─────────────────────┐   ┌──────────────────────────┐   ┌──────────────────────────┐
│   PostgreSQL         │   │   Supabase Storage        │   │   External APIs           │
│   (Supabase via      │   │   (Issue + Resolution     │   │                          │
│    Prisma ORM)       │   │    Photos)                │   │  ● Google Maps JS API    │
│                      │   │                          │   │  ● Gemini 2.5 Flash/Pro  │
│   Tables:            │   │   Buckets:                │   │  ● Google AQI API        │
│   User, Account,     │   │   issue-photos            │   │  ● NASA FIRMS API        │
│   Session            │   │   resolution-photos       │   │  ● Firebase Auth         │
│   Category, Issue    │   │                          │   │  ● Resend (email)        │
│   Upvote,            │   │                          │   │                          │
│   StatusHistory      │   │                          │   │                          │
│   XPHistory, Badge,  │   │                          │   │                          │
│   UserBadge          │   │                          │   │                          │
│   Zone,              │   │                          │   │                          │
│   AirQualityReading  │   │                          │   │                          │
│   FireHotspot,       │   │                          │   │                          │
│   MunicipalAlert,    │   │                          │   │                          │
│   ResourceDeployment │   │                          │   │                          │
│   PushSubscription,  │   │                          │   │                          │
│   FollowedZone       │   │                          │   │                          │
└─────────────────────┘   └──────────────────────────┘   └──────────────────────────┘
```

---

## 5. Layer Architecture

### 5.1 Presentation Layer (`src/app/` + `src/components/`)

| Route Group | Path | Purpose | Render |
|-------------|------|---------|--------|
| Public | `/` | Fused map home page (heatmap + pins + overlays) | Client (SWR data) |
| Public | `/leaderboard` | Top reporters by XP, weekly/all-time, zone filter | Client (SWR data) |
| Protected | `/admin` | Stats grid, health scores, AI insights, user mgmt | Client (SWR + Actions) |
| Protected | `/repairer` | Overdue-first issue queue, claim/resolve | Client (SWR + Actions) |
| Protected | `/municipal` | Alerts, analytics charts, deployment mgmt | Client (SWR + Actions) |

**Key component hierarchy:**
```
RootLayout (AuthProvider + Geist fonts + globals.css)
  └─ MainLayout (UserMenu + Suspense boundary)
       ├─ HomePageClient (MapContainer + FilterChips + ReportFab)
       │    ├─ MapContainer (APIProvider + Map)
       │    │    ├─ DeckGlOverlay (HeatmapLayer + ScatterplotLayer)
       │    │    ├─ IssuePins (AdvancedMarker with status colors)
       │    │    ├─ FirmsOverlay (ScatterplotLayer for hotspots)
       │    │    └─ InfoWindowActions (verify/claim/resolve/reopen)
       │    ├─ ReportFlow (PhotoStep → ReviewStep → ConfirmStep)
       │    ├─ ZoneSummarySheet (zone analytics + follow button)
       │    └─ ComplaintLetterSheet (AI letter preview)
       ├─ AdminPage (AdminStatsGrid + CivicHealthScore + AIInsightsPanel + UserManagement)
       ├─ RepairerPage (RepairerQueueTable + ResolveSheet)
       └─ MunicipalPage (ExpandingAlertCard + DeploymentForm + Charts)
```

### 5.2 API Layer (`src/app/api/`)

| Endpoint | Method | Purpose | Auth |
|----------|--------|---------|------|
| `/api/heatmap` | GET | Weighted points for deck.gl heatmap (all statuses, age-weighted) | Public |
| `/api/issues` | GET | Issue list with optional `?cats=` category filter | Public |
| `/api/issues/nearby` | GET | Haversine proximity search (lat, lng, radius) | Public |
| `/api/zones` | GET | All zones with AQI data | Public |
| `/api/zones/[zoneId]/summary` | GET | Fused zone summary (AQI + issues + hotspots) | Public |
| `/api/zones/[zoneId]/pss` | GET | Pollution Severity Score computation | Public |
| `/api/zones/[zoneId]/analytics` | GET | AQI + report timeline data | Public |
| `/api/firms` | GET | FIRMS satellite hotspot data | Public |
| `/api/leaderboard` | GET | `?period=weekly|all-time&zone=` | Public |
| `/api/alerts/active` | GET | Active municipal alerts `?zoneId=` | Public |
| `/api/deployments` | GET | Resource deployments `?zoneId=` | Public |
| `/api/dashboard/admin` | GET | Admin stats + health scores | Admin |
| `/api/dashboard/repairer` | GET | Repairer queue `?zone=&sort=` | Repairer |
| `/api/users` | GET | List CITIZEN users for promotion | Admin |
| `/api/user/me` | GET | Current user profile + badges | Session |
| `/api/user/sync` | POST | Sync Firebase user to Prisma | Bearer token |
| `/api/user/followed-zones` | GET | User's followed zones | Session |
| `/api/auth/session` | POST | Create Firebase session cookie | Firebase token |
| `/api/auth/session` | DELETE | Destroy session cookie | Session |
| `/api/cron/fetch-aqi` | GET | Fetch & cache Google AQI (30min cron) | Bearer (CRON_SECRET) |
| `/api/cron/fetch-firms` | GET | Fetch & cache NASA FIRMS (3hr cron) | Bearer (CRON_SECRET) |
| `/api/cron/check-sla` | GET | SLA breach detection + push/email (every 15min) | Bearer (CRON_SECRET) |
| `/api/notifications` | POST | Create push subscription | Session |
| `/api/notifications` | DELETE | Remove push subscription | Session |

### 5.3 Server Actions (`src/app/actions/`)

| Action File | Key Actions | Purpose |
|-------------|-------------|---------|
| `issues.ts` | `createIssue` | Create issue with AI categorization, XP award |
| `verify.ts` | `upvoteIssue` | Server-validated proximity check + auto-verify |
| `status.ts` | `claimIssue`, `resolveIssue`, `unclaimIssue`, `reopenIssue`, `adminVerify` | Status state machine guarded transitions |
| `admin.ts` | `promoteToRepairer` | Role promotion (CITIZEN → REPAIRER) |
| `complaint.ts` | `generateComplaintLetter` | AI letter generation |
| `insights.ts` | `generateInsights` | AI civic analysis |
| `forecasts.ts` | `generateZoneRiskSummary`, `generateForecastNarrative`, `generateDeploymentRecommendation` | AI intelligence features |
| `alerts.ts` | `acknowledgeAlert`, `resolveAlert`, `createDeployment` | Alert lifecycle |
| `notifications.ts` | `subscribePush`, `unsubscribePush`, `followZone`, `unfollowZone` | Push + zone following |

### 5.4 Service Layer (`src/lib/services/`)

| Service | Key Functions | Purpose |
|---------|--------------|---------|
| `ai.service.ts` | `categorizePhoto`, `comparePhotos`, `generateComplaintLetter`, `generateInsights`, `generateZoneRiskSummary`, `generateForecastNarrative`, `generateDeploymentRecommendation` | All 7 Gemini AI integrations |
| `issue.service.ts` | `listIssues`, `createIssue`, `findNearbyIssues` | Issue CRUD + location queries |
| `status.service.ts` | `claimIssue`, `resolveIssue`, `unclaimIssue`, `reopenIssue`, `adminVerify` | State machine with guards |
| `verification.service.ts` | `upvoteIssue` | Proximity check + auto-transition |
| `gamification.service.ts` | `awardXPInTx`, `ensureBadgesSeeded`, `checkAndAwardBadgesInTx`, `getLeaderboard`, `getUserProfile` | XP, badges, leaderboard |
| `dashboard.service.ts` | `getRepairerQueue`, `getAdminStats`, `getCivicHealthScore`, `buildInsightSnapshot`, `promoteToRepairer` | Dashboard data aggregation |
| `sensor.service.ts` | `fetchAndCacheAQI`, `fetchAndCacheFIRMS`, `getLatestSensorData` | External sensor data |
| `pss.service.ts` | `computePss`, `checkAndTriggerAlert`, `normalizeAQI`, `normalizeFIRMS`, `normalizeCitizenDensity` | Pollution Severity Score |
| `alert.service.ts` | `getActiveAlerts`, `updateAlertStatus` | Municipal alert CRUD |
| `deployment.service.ts` | `getDeployments`, `createDeployment` | Resource deployment CRUD |
| `auth.service.ts` | `getCurrentUser` | Session cookie → Firebase verify → Prisma user |
| `email.service.ts` | `sendStatusChangeEmail`, `sendResolvedRepairerEmail`, `sendAQISpikeEmail` | Resend transactional emails |
| `notification.service.ts` | `sendPushToUser`, `sendPushToZoneFollowers` | Web Push API notifications |
| `storage.service.ts` | (Supabase signed URL upload) | Photo upload to S3-compatible storage |
| `analytics.service.ts` | Zone-specific AQI + report analytics | Chart data aggregation |
| `heatmap.service.ts` | `computeWeightedPoints` | Heatmap weight calculation |

### 5.5 Hook Layer (`src/hooks/`)

| Hook | SWR Key | Purpose |
|------|---------|---------|
| `useHeatmapData` | `/api/heatmap` | Poll heatmap weights every 30s |
| `useIssues` | `/api/issues?cats=` | Issue list with category filter |
| `useGeolocation` | N/A | Browser position + accuracy |
| `useZoneData` | `/api/zones` | Zone list with AQI data |
| `useZoneSummary` | `/api/zones/[id]/summary` | Fused zone detail |
| `useFirmsData` | `/api/firms` | Satellite hotspot positions |
| `useActiveAlerts` | `/api/alerts/active` | Active municipal alerts |
| `useAnalytics` | `/api/zones/[id]/analytics` | AQI + report charts |
| `useDeployments` | `/api/deployments` | Resource deployments |
| `useFollowedZones` | `/api/user/followed-zones` | User's followed zones |
| `useLayerToggles` | N/A | Local state for overlay toggles |
| `usePulseAnimation` | N/A | Pulse effect on active zones |
| `usePushSubscription` | N/A | Browser push subscription |
| `useWebGL2Detection` | N/A | Detect WebGL2 support for deck.gl |

---

## 6. Component Map

```
src/
├── app/
│   ├── (main)/                   # Authenticated route group
│   │   ├── layout.tsx            # Main layout (UserMenu + Suspense)
│   │   ├── page.tsx              # HomePageClient
│   │   ├── admin/page.tsx        # Admin dashboard
│   │   ├── repairer/page.tsx     # Repairer queue
│   │   ├── leaderboard/page.tsx  # Leaderboard
│   │   └── municipal/page.tsx    # Municipal operations
│   ├── layout.tsx                # Root layout (AuthProvider + fonts)
│   ├── page.tsx                  # Home page export
│   ├── HomePageClient.tsx        # Map orchestration client component
│   ├── actions/                  # Server Actions directory
│   ├── api/                      # API routes directory
│   └── globals.css               # Tailwind + CSS variables + dark theme
│
├── components/
│   ├── map/
│   │   ├── MapContainer.tsx      # APIProvider + Map + all overlays
│   │   ├── DeckGlOverlay.tsx     # GoogleMapsOverlay + HeatmapLayer + ScatterplotLayers
│   │   ├── IssuePins.tsx         # AdvancedMarker with status colors
│   │   ├── FirmsOverlay.tsx      # Fire hotspot scatterplot
│   │   ├── FirmsInfoWindow.tsx   # Hotspot detail popup
│   │   ├── InfoWindowActions.tsx # Verify/claim/resolve/reopen actions
│   │   ├── ResolveSheet.tsx      # Resolution photo upload sheet
│   │   ├── ZoneSummarySheet.tsx  # Zone detail bottom sheet
│   │   ├── OverdueBadge.tsx      # Red SLA overdue indicator
│   │   ├── AccuracyMiniMap.tsx   # Geolocation accuracy visualization
│   │   └── layers.ts             # Layer configuration + toggles
│   │
│   ├── report/
│   │   ├── ReportFab.tsx         # Floating action button (report)
│   │   ├── ReportFlow.tsx        # Orchestrator: photo → review → confirm
│   │   ├── PhotoStep.tsx         # Camera/gallery + client compression
│   │   ├── ReviewStep.tsx        # AI result + edit + form
│   │   ├── ConfirmStep.tsx       # Submit confirmation + animation
│   │   ├── ProgressDots.tsx      # Step indicator
│   │   ├── ScanningOverlay.tsx   # "AI analyzing..." animation
│   │   └── PulseRing.tsx         # Map pin drop animation
│   │
│   ├── dashboard/
│   │   ├── AdminStatsGrid.tsx    # 4 stat cards
│   │   ├── CivicHealthScore.tsx  # Per-zone health score table
│   │   ├── AIInsightsPanel.tsx   # Gemini-powered risk analysis
│   │   ├── ComplaintLetterSheet.tsx # AI letter preview sheet
│   │   ├── RepairerQueueTable.tsx # Overdue-first issue table
│   │   └── UserManagement.tsx    # Role promotion table
│   │
│   ├── municipal/
│   │   ├── ExpandingAlertCard.tsx   # Alert accordion card
│   │   ├── AlertActionButtons.tsx   # Acknowledge/resolve actions
│   │   ├── DeploymentForm.tsx       # Resource deployment form
│   │   ├── DeploymentList.tsx       # Deployment history list
│   │   ├── AQITrendChart.tsx        # 24h AQI rechart line
│   │   ├── CitizenReportChart.tsx   # Report timeline bar chart
│   │   ├── ForecastNarrative.tsx    # AI forecast display
│   │   └── ZoneRiskSummary.tsx      # AI risk summary card
│   │
│   ├── gamification/
│   │   ├── LeaderboardTable.tsx  # Ranked user table
│   │   └── BadgeIcon.tsx         # Badge display component
│   │
│   ├── notifications/
│   │   ├── PushManager.tsx       # Push subscription manager
│   │   └── FollowZoneButton.tsx  # Zone follow/unfollow toggle
│   │
│   ├── home/
│   │   └── HomeSidebar.tsx       # Home page left sidebar
│   │
│   ├── ui/                       # 14 shadcn/ui components
│   ├── FilterChips.tsx           # Category filter chips
│   ├── RoleChip.tsx              # User role badge
│   └── UserMenu.tsx              # Auth + XP + badge menu
│
├── lib/
│   ├── services/                 # 14 service modules (see §5.4)
│   ├── auth-context.tsx           # Firebase Auth React context
│   ├── db.ts                     # Prisma client singleton
│   ├── env.ts                    # @t3-oss/env-nextjs validation
│   ├── firebase.ts               # Firebase client SDK init
│   ├── firebase-admin.ts         # Firebase Admin SDK init
│   ├── geo.ts                    # Haversine distance (pure math)
│   ├── constants.ts              # Categories, zones, SLA config, badges, colors
│   ├── logger.ts                 # Structured error logging
│   ├── rate-limit.ts             # LRU cache rate limiter
│   └── utils.ts                  # cn() utility for Tailwind
│
├── hooks/                        # 14 custom hooks (see §5.5)
│
├── emails/                       # 3 React Email templates
│   ├── StatusChangeEmail.tsx
│   ├── ResolvedRepairerEmail.tsx
│   └── AQISpikeEmail.tsx
│
├── types/index.ts                # All shared TypeScript types
├── middleware.ts                  # Auth gate + public route bypass
└── app/api/layout.tsx            # force-dynamic + nodejs runtime
```

---

## 7. Data Models (Prisma Schema)

### Entity-Relationship Diagram (Text)

```
User ───1:N──→ Account           (NextAuth adapter)
User ───1:N──→ Session           (NextAuth adapter)
User ───1:N──→ Issue (reporter)  (reporterId FK)
User ───1:N──→ Issue (claimer)   (claimedById FK, nullable)
User ───1:N──→ Upvote            (userId FK)
User ───1:N──→ StatusHistory     (changedById FK)
User ───1:N──→ XPHistory         (userId FK)
User ───N:M──→ Badge             (through UserBadge)
User ───1:N──→ PushSubscription  (userId FK)
User ───N:M──→ Zone              (through FollowedZone)

Category ──1:N──→ Issue          (categoryId FK)

Issue ───1:N──→ Upvote          (issueId FK, @@unique[userId,issueId])
Issue ───1:N──→ StatusHistory    (issueId FK, full audit trail)
Issue ───1:N──→ XPHistory        (issueId FK, nullable)

Zone ───1:N──→ AirQualityReading (zoneId FK)
Zone ───1:N──→ FireHotspot       (zoneId FK)
Zone ───1:N──→ MunicipalAlert    (zoneId FK)
Zone ───1:N──→ FollowedZone      (zoneId FK)

MunicipalAlert ──1:N──→ ResourceDeployment (alertId FK)
```

### Core Models Detail

**User:**
```
id: String (cuid)
name: String?
email: String (unique)
emailVerified: DateTime?
image: String?
role: Role (CITIZEN | REPAIRER | ADMIN) — default CITIZEN
xp: Int (default 0)
createdAt: DateTime
```

**Issue:**
```
id: String (cuid)
title: String
description: String? (Text)
photoUrl: String? — Supabase Storage URL
severity: Int (1=Low, 2=Medium, 3=High)
status: IssueStatus (REPORTED | VERIFIED | IN_PROGRESS | RESOLVED)
lat: Float (not PostGIS — plain coordinate)
lng: Float
zone: String? — Mumbai neighborhood (Bandra, Andheri, etc.)
categoryId: String (FK → Category)
reporterId: String (FK → User)
createdAt: DateTime
resolvedAt: DateTime?
slaDeadline: DateTime? — computed from severity at creation
slaNotifiedAt: DateTime? — SLA breach notification dedup
claimedById: String? (FK → User) — who claimed it
claimedAt: DateTime?
resolutionPhotoUrl: String? — post-fix photo
```

**Key design decisions:**
- `OVERDUE` is NOT a stored status — it's a computed label (`status != RESOLVED && now > slaDeadline`)
- `lat`/`lng` are plain Float (not PostGIS) — Prisma has no PostGIS support
- `@@unique([userId, issueId])` on Upvote prevents duplicate verifications at DB level
- SLA deadlines computed via `computeSlaDeadline(severity)` in `constants.ts`
- Zone is a string neighborhood name, not a polygon — simplifies hackathon scope

### Phase 8+ Sensor Models

**Zone:**
```
id: String (cuid)
name: String (unique)
lat: Float (center point)
lng: Float
radius: Float (meters — for density calculations)
createdAt: DateTime
```

**AirQualityReading:**
```
id: String (cuid)
zoneId: String (FK)
aqi: Int (0-500 EPA scale)
createdAt: DateTime
— Indexed on [zoneId, createdAt] for time-series queries
```

**FireHotspot:**
```
id: String (cuid)
zoneId: String (FK)
lat: Float
lng: Float
intensity: Float? (brightness from FIRMS)
createdAt: DateTime
— Indexed on [zoneId, createdAt]
```

**MunicipalAlert:**
```
id: String (cuid)
zoneId: String (FK)
pssAtTrigger: Float (the PSS value that triggered it)
status: AlertStatus (TRIGGERED | ACKNOWLEDGED | DEPLOYING | RESOLVED)
createdAt: DateTime
resolvedAt: DateTime?
recommendation: Json? (AI deployment recommendation)
recommendationGeneratedAt: DateTime?
```

**ResourceDeployment:**
```
id: String (cuid)
alertId: String (FK)
resourceType: String (e.g., "Water Tanker", "Sweeping Crew")
status: DeploymentStatus (DISPATCHED | ON_SITE | COMPLETED)
notes: String? (Text)
dispatchedAt: DateTime
completedAt: DateTime?
```

---

## 8. AI Integration Architecture

Amend has **7 distinct AI integration points** across 3 Gemini models, all routed through a single `ai.service.ts` with shared patterns.

### 8.1 Shared AI Service Architecture

```
                              ┌─────────────────────────────────────┐
                              │        ai.service.ts                │
                              │                                     │
                              │  callGemini<T>()                    │
                              │    ├─ withRetry() (3 retries,       │
                              │    │   exponential backoff)         │
                              │    ├─ Gemini JSON Schema mode       │
                              │    │   (responseJsonSchema)         │
                              │    ├─ Zod validation of response    │
                              │    └─ Graceful fallback on failure  │
                              │                                     │
                              │  stripCodeFences() — sanitizes      │
                              │  markdown-wrapped JSON responses    │
                              └─────────────────────────────────────┘
                                          │
                    ┌─────────────────────┼─────────────────────┐
                    ▼                     ▼                     ▼
          ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
          │ Gemini 2.5 Flash  │  │ Gemini 2.5 Flash  │  │ Gemini 2.5 Pro   │
          │ (Vision)          │  │ (Text)            │  │ (Text)           │
          │                   │  │                   │  │                  │
          │ categorizePhoto   │  │ generateZoneRisk  │  │ generateComplaint│
          │ comparePhotos     │  │ Summary           │  │ Letter           │
          │                   │  │ generateForecast   │  │ generateInsights │
          │                   │  │ Narrative          │  │                  │
          │                   │  │ generateDeployment │  │                  │
          │                   │  │ Recommendation     │  │                  │
          └──────────────────┘  └──────────────────┘  └──────────────────┘
                    0.2 temperature             0.2-0.7 temperature
                    max 300-500 tokens          1500-2048 max tokens
```

### 8.2 AI Function Specifications

| # | Function | Model | Trigger | Input | Output | Temp | Max Tokens |
|---|----------|-------|---------|-------|--------|------|------------|
| 1 | `categorizePhoto` | Gemini 2.5 Flash (Vision) | User submits report photo | Base64 image + mime type | `{ category: "Pothole"|"Streetlight"|"Garbage"|"Water Leakage"|"Illegal Dumping"|"Damaged Signage", severity: "Low"|"Medium"|"High", description: string (≤200 chars) }` | 0.2 | default |
| 2 | `comparePhotos` | Gemini 2.5 Flash (Vision) | Repairer resolves issue | Two base64 images (before/after) | `{ match: boolean, confidence: "high"|"medium"|"low", explanation: string (≤300 chars) }` | 0.2 | default |
| 3 | `generateComplaintLetter` | Gemini 2.5 Pro | User clicks "Generate Letter" on verified issue | Issue details JSON + system prompt (Indian English) | `{ subject: string, body: string, formattedDate: string }` | 0.7 | 2048 |
| 4 | `generateInsights` | Gemini 2.5 Pro | Admin loads AI Insights panel | `InsightSnapshot` (byZone, byCategory, resolution times) | `{ topRiskZones: [...], recurringIssues: [...], responseTime: {...} }` | 0.2 | 1500 |
| 5 | `generateZoneRiskSummary` | Gemini 2.5 Flash | Municipal dashboard loads | PSS breakdown (citizen/AQI/FIRMS scores) | `{ summary: string, dominantSignal: "aqi"|"firms"|"citizen", operationalNote: string }` | 0.2 | 300 |
| 6 | `generateForecastNarrative` | Gemini 2.5 Flash | Municipal zone view loads | 24h AQI reading array | `{ summary: string, peakHour: string, peakAQI: number, trend: "improving"|"stable"|"worsening", notablePeriods: [...] }` | 0.2 | 500 |
| 7 | `generateDeploymentRecommendation` | Gemini 2.5 Flash | Alert triggers or manual action | Zone context (AQI, hotspot count, open issues, PSS) | `{ resourceType: string, rationale: string, estimatedPriority: "high"|"medium" }` | 0.2 | 500 |

### 8.3 AI Call Pattern

All 7 functions follow this exact pattern:

```
Client/Server
  │
  ▼
callGemini<T>(model, systemInstruction, geminiSchema, zodSchema, contents, fallback, temp?, maxTokens?)
  │
  ├─ withRetry(() => ai.models.generateContent({...}), 3)
  │    ├─ Attempt 1 → success? → parse JSON
  │    ├─ Fail? → wait 1-3s → Attempt 2 → success? → parse JSON
  │    ├─ Fail? → wait 2-6s → Attempt 3 → success? → parse JSON
  │    └─ All fail? → throw
  │
  ├─ stripCodeFences(response.text) — removes ```json ... ``` wrapping
  ├─ JSON.parse(cleaned)
  ├─ zodSchema.safeParse(parsed)
  │    ├─ Success → return typed data
  │    └─ Fail → logError + return fallback
  └─ catch → logError + return fallback (graceful degradation)
```

**Why this pattern matters for diagrams:**
- **Always returns data, never throws** — every function has a defined fallback
- **Zod validation** is the reliability layer — ensures structured output even when LLM hallucinates format
- **Exponential backoff** handles API rate limits transparently
- **JSON Schema mode** enforces structure at the API level

### 8.4 AI Model Rationale

| Model | Used For | Why |
|-------|----------|-----|
| **Gemini 2.5 Flash** | Vision tasks (categorize, compare photos) | Fast (1-2s), cheap, vision-native, sufficient reasoning for classification |
| **Gemini 2.5 Flash** | Short text generation (risk summary, forecast narrative, deployment reco) | Fast, sufficient for structured short outputs |
| **Gemini 2.5 Pro** | Long text generation (complaint letter, insights) | Better reasoning, higher quality prose, handles longer context |

### 8.5 Poll Severity Score (PSS) Algorithm

PSS fuses 3 data signals into a single 0-100 score:

```
PSS = (citizenNormalized × 0.50) + (aqiNormalized × 0.25) + (firmsNormalized × 0.25)

citizenNormalized = min(100, round(density × 97))
  where density = openIssueCount / (π × (zone.radius_km)²)

aqiNormalized:
  0-50   → aqi × 0.5
  51-100 → 25 + (aqi-50) × 0.5
  101-150 → 50 + (aqi-100) × 0.5
  >150   → min(100, 75 + (aqi-150) × (25/350))

firmsNormalized = min(100, round((hotspotCount × avgBrightness) / 18))

Alert Trigger: PSS > 65 AND count of elevated signals ≥ 2
  where elevated signals = (aqi > 100 ? 1:0) + (hotspots > 0 ? 1:0) + (openIssues > 5 ? 1:0)
```

### 8.6 AI Safety & Reliability

| Concern | Mitigation |
|---------|-----------|
| **Hallucination** | Zod validation rejects malformed output; fallback values used on parse failure |
| **API outage** | Exponential backoff (3 retries) + graceful fallback to defaults |
| **Slow response** | Categorization uses Flash model (<3s); long operations fire-and-forget (photo comparison) |
| **Prompt injection** | System instructions hardcoded; user input only in structured fields |
| **Data leakage** | All Gemini calls server-side via Server Actions; API key never exposed |
| **Biased output** | Complaint letter constrained to Indian English conventions; facts must come from provided data only |
| **Cost control** | Flash used for 5/7 functions; Pro reserved for 2 long-form tasks; all calls are on-demand, no polling |

---

## 9. Data Flow Diagrams

### 9.1 Issue Reporting Flow

```
┌──────────┐   1. Tap FAB     ┌──────────────┐   2. Photo    ┌──────────────┐
│  User    │ ───────────────► │  PhotoStep   │ ────────────► │  Supabase    │
│  (Map)   │                  │  (compress +  │               │  Storage     │
│          │                  │   preview)    │               │  (signed URL)│
└──────────┘                  └──────┬───────┘               └──────┬───────┘
                                     │ 3. Photo ready                │ Public URL
                                     ▼                               ▼
                              ┌───────────────────────────────────────────┐
                              │         ReviewStep (Client)               │
                              │   Shows AI result chip for confirmation   │
                              │   User edits category/severity if needed  │
                              │   Location pin is draggable               │
                              │   Optional description added              │
                              └──────────────────┬────────────────────────┘
                                                  │ 4. Submit (Server Action)
                                                  ▼
                              ┌───────────────────────────────────────────┐
                              │       createIssue Server Action           │
                              │                                          │
                              │   1. Resolve category name → ID           │
                              │   2. Map severity string → Int (1-3)      │
                              │   3. Compute SLA deadline from severity   │
                              │   4. Prisma $transaction:                 │
                              │      ├─ tx.issue.create({...REPORTED})    │
                              │      ├─ awardXPInTx(tx, +10, REPORT)      │
                              │      └─ checkAndAwardBadgesInTx(tx)       │
                              │   5. SWR revalidate (/api/heatmap)        │
                              └──────────────────────────────────────────┘
                                                  │
                                                  ▼
                              ┌───────────────────────────────────────────┐
                              │          Map Updates                      │
                              │   ● New pin appears (amber REPORTED)     │
                              │   ● Heatmap weight increases in zone     │
                              │   ● User sees +10 XP toast               │
                              └──────────────────────────────────────────┘
```

### 9.2 Photo Upload Flow (Avoiding Server Body Limits)

```
┌──────────┐   Select file    ┌──────────────┐   Server Action    ┌──────────────┐
│  Browser │ ───────────────► │  Client JS   │ ────────────────► │  Server:     │
│          │                  │  (compress    │                   │  Supabase    │
│          │                  │   via         │◄──────────────── │  Admin SDK   │
│          │                  │   browser-    │   Signed URL       │  generates   │
│          │                  │   image-      │   (expires 1hr)   │  signed URL  │
│          │                  │   compression)│                   │              │
│          │                  │              │                    └──────────────┘
│          │                  │              │   PUT file directly
│          │                  │              │ ─────────────────────────────────┐
│          │                  │              │                                  │
│          │                  │              │◄─────────────────────────────────┘
│          │                  │              │   Public URL returned
│          │                  └──────┬───────┘
│          │                         │ Include URL in createIssue action
│          │◄────────────────────────┘
└──────────┘
```

### 9.3 Community Verification Flow

```
┌──────────┐  Tap "Verify"   ┌──────────────┐
│  User    │ ───────────────►│  Client:      │
│  (nearby)│                  │  navigator.   │
└──────────┘                  │  geolocation  │
                              │  → get coords │
                              └──────┬───────┘
                                     │ Action: upvoteIssue(issueId, lat, lng)
                                     ▼
                              ┌───────────────────────────────────────────┐
                              │       Verification Service                │
                              │                                          │
                              │   1. Load issue → get lat/lng             │
                              │   2. haversineDistance(user, issue)       │
                              │      → >500m? RETURN "Move closer"        │
                              │   3. Prisma $transaction:                 │
                              │      ├─ tx.upvote.create(uniq constraint) │
                              │      │  → P2002? RETURN "Already voted"   │
                              │      ├─ Count upvotes for this issue      │
                              │      ├─ awardXPInTx(tx, +5, UPVOTE)       │
                              │      ├─ checkAndAwardBadgesInTx(tx)       │
                              │      └─ IF count ≥ 3 AND status=REPORTED: │
                              │           ├─ tx.issue.update(→VERIFIED)   │
                              │           ├─ tx.statusHistory.create()     │
                              │           ├─ awardXPInTx(reporter, +20)   │
                              │           └─ sendStatusChangeEmail()      │
                              │   4. SWR revalidate                       │
                              └──────────────────────────────────────────┘
                                                  │
                                                  ▼
                              ┌───────────────────────────────────────────┐
                              │          Map Updates                      │
                              │   ● Pin shifts amber → blue (VERIFIED)   │
                              │   ● User sees +5 XP toast                │
                              │   ● Reporter gets +20 XP + email         │
                              └──────────────────────────────────────────┘
```

### 9.4 Status State Machine (Full Lifecycle)

```
                    ┌──────────┐
         report     │ REPORTED │ ← All issues start here
         ────────►  │ (amber)  │
                    └────┬─────┘
                         │ 3 upvotes within 500m (auto)
                         ▼
                    ┌──────────┐
                    │ VERIFIED │ ◄──────────────────────┐
                    │ (blue)   │                         │
                    └────┬─────┘                         │ reopen
                         │ repairer claims                │
                         ▼                               │
                    ┌──────────────┐                      │
                    │ IN_PROGRESS  │                      │
                    │ (light blue) │                      │
                    └──┬───────┬──┘                      │
          ┌─────────────┤       ├──────────────┐         │
          ▼             ▼       ▼               ▼        │
     resolve      unclaim    admin-          reopen     │
     (AI photo     →VERIFIED  force          →VERIFIED  │
      compare)               →RESOLVED                  │
          │                                             │
          ▼                                             │
     ┌──────────┐                                        │
     │ RESOLVED │────────────────────────────────────────┘
     │ (green)  │  reopen (any authorized user)
     └──────────┘
```

**Transition guards:**
| From | To | Guard | Who |
|------|----|-------|-----|
| REPORTED | VERIFIED | `upvoteCount >= 3` | Auto (community) |
| REPORTED | VERIFIED | Admin can bypass | ADMIN |
| VERIFIED | IN_PROGRESS | Must be REPAIRER or ADMIN; issue unclaimed | Repairer claim |
| IN_PROGRESS | RESOLVED | Must be claimer or ADMIN; requires resolution photo | Claimer resolve |
| IN_PROGRESS | VERIFIED | Must be claimer or ADMIN | Unclaim |
| RESOLVED | VERIFIED | Must be reporter, previous claimant, or ADMIN | Reopen |

### 9.5 Heatmap Rendering Flow

```
Map mounts → useHeatmapData() fires SWR GET /api/heatmap (30s poll)
  │
  ▼
/api/heatmap route handler → computeWeightedPoints()
  │
  ├─ SELECT id, lat, lng, status, createdAt, slaDeadline from ALL issues
  │
  ├─ For each issue compute weight:
  │     weight = 1.0 (base)
  │            + min(ageDays/30, 1.0) × 2.0 (age factor, linear 0→2 over 30 days)
  │            + (REPORTED && ageDays > 7 ? 1.0 : 0) (aged unreported intensifies)
  │            + (slaDeadline passed && not RESOLVED ? 1.0 : 0) (overdue weight)
  │            - (RESOLVED ? 2.0 : 0) (cooling effect)
  │            → clamp [0.1, 5.0]
  │
  └─ Return WeightedPoint[]: [{ lng, lat, weight }]
  │
  ▼
DeckGlOverlay.tsx:
  └─ new HeatmapLayer({
       data: weightedPoints,
       getPosition: (d) => [d.lng, d.lat],
       getWeight: (d) => d.weight,
       radiusPixels: zoom-adaptive (30-60),
       intensity: 1.0,
       colorRange: amber gradient
     })
```

### 9.6 PSS + Municipal Alert Flow

```
Every 30 min: Vercel Cron → /api/cron/fetch-aqi
  │
  ├─ For each Zone: Google AQI API POST → store AirQualityReading
  │
  └─ For each Zone: if AQI crossed threshold → checkAndTriggerAlert()

Every 3 hours: Vercel Cron → /api/cron/fetch-firms
  │
  └─ For each Zone: NASA FIRMS API GET → store FireHotspot[]

              ▼
(Any read of zone data or page load)
  │
computePss(zoneId):
  │
  ├─ citizenNormalized = normalizeCitizenDensity(openIssues, radius)
  │     = min(100, round(openIssues / (π * (radius/1000)²) × 97))
  │
  ├─ aqiNormalized = normalizeAQI(latestAQI)
  │     (multi-segment linear mapping 0→100)
  │
  ├─ firmsNormalized = normalizeFIRMS(hotspots[24h])
  │     = min(100, round(hotspotCount × avgBrightness / 18))
  │
  ├─ PSS = citizenNormalized × 0.50 + aqiNormalized × 0.25 + firmsNormalized × 0.25
  │
  └─ triggered = PSS > 65 AND countElevatedSignals ≥ 2
       where elevated = (aqi>100?1:0) + (hotspots>0?1:0) + (openIssues>5?1:0)

IF triggered:
  ├─ Check no recent alert (same zone, 6h cooldown) → skip if exists
  ├─ Create MunicipalAlert(zoneId, pssAtTrigger: PSS, status: TRIGGERED)
  ├─ Push notification to zone followers
  └─ AI generates DeploymentRecommendation (async)
```

### 9.7 Image Upload + Resolve Flow

```
Repairer taps "Resolve" → ResolveSheet opens
  └─ Uploads resolution photo
       │
       ├─ Client compresses (browser-image-compression)
       ├─ Server Action → Supabase signed URL
       ├─ Client PUT to Supabase → gets public URL
       └─ Calls resolveIssue(issueId, userId, role, resolutionPhotoUrl)
            │
            ├─ Prisma $transaction:
            │    ├─ issue.update(status: RESOLVED, resolvedAt, resolutionPhotoUrl)
            │    ├─ StatusHistory.create(IN_PROGRESS→RESOLVED)
            │    ├─ awardXPInTx(tx, +30, RESOLVE)
            │    └─ checkAndAwardBadgesInTx(tx)
            │
            └─ Fires async (fire-and-forget):
                 comparePhotosAsync(issueId, beforeUrl, afterUrl)
                  ├─ fetch both photos → base64 encode
                  ├─ Gemini 2.5 Flash comparePhotos(before, after)
                  └─ update StatusHistory.metadata with AI result
```

---

## 10. Auth & Security Architecture

### 10.1 Authentication (Firebase, migrated from NextAuth)

```
Login Flow:
┌──────────┐    1. Google Sign-In    ┌────────────────┐
│  Browser │ ──────────────────────► │  Firebase Auth  │
│          │◄────────────────────────│  (onAuthState-  │
│          │  2. ID token            │   Changed)      │
└──────────┘                         └────────┬───────┘
          │                                    │
          │  3. POST /api/auth/session         │
          │     { idToken }                    │
          ▼                                    │
┌──────────────────────────────┐               │
│  API Route:                  │               │
│  ● Firebase Admin verifies    │               │
│    idToken                    │               │
│  ● Creates session cookie     │               │
│    (__session, httpOnly,      │               │
│     secure, sameSite=lax)     │               │
│  ● Upserts Prisma User        │               │
│    (auto-create on first      │               │
│     sign-in, role=CITIZEN)    │               │
└──────────────────────────────┘               │
          │                                    │
          ▼                                    ▼
┌──────────────────────────────────────────────────┐
│  Auth Context (auth-context.tsx)                  │
│  ● Wraps Firebase onAuthStateChanged             │
│  ● Creates/deletes session cookies               │
│  ● Provides user to React tree                   │
│  ● Pings /api/user/sync on mount                 │
└──────────────────────────────────────────────────┘
```

### 10.2 Session Validation (Every Request)

```
Incoming Request
  │
  ▼
middleware.ts:
  ├─ Public path? (/api/heatmap, /api/issues, etc.) → PASS
  ├─ Protected path?
  │    ├─ Read __session cookie
  │    ├─ Firebase Admin verifySessionCookie()
  │    │    ├─ Invalid/expired → 401 Unauthorized
  │    │    └─ Valid → add user info to headers
  │    └─ PASS
  │
  ▼
API Route / Server Action:
  ├─ auth.service.getCurrentUser()
  │    ├─ Read __session cookie
  │    ├─ Firebase Admin verifySessionCookie()
  │    ├─ Validate aud === firebase project ID
  │    └─ Return Prisma user (or null)
  │
  ├─ Role check (admin/repairer routes)
  │    ├─ user.role === required → continue
  │    └─ Wrong role → 403 Forbidden
  │
  └─ Execute business logic
```

### 10.3 Security Measures

| Measure | Implementation |
|---------|---------------|
| **Session cookies** | HttpOnly, Secure, SameSite=Lax, path=/, 14-day expiry |
| **Cross-project token reuse** | Validate `aud` claim matches Firebase project ID |
| **API rate limiting** | LRU cache per IP: 100 req/min on API routes, 20 req/min on auth |
| **Security headers** | CSP (restricts script sources to Google, Supabase), HSTS (1yr), X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy |
| **API key isolation** | Gemini/Supabase keys: server-side only (Server Actions) |
| **Google Maps key** | Restricted by domain (safe in client bundle) |
| **Input validation** | All Server Actions validate via Zod |
| **Photo upload** | Signed URL pattern (avoids server body limits, direct client→storage) |
| **Error handling** | Structured logger; sanitized error responses |
| **CSRF protection** | Server Actions have built-in CSRF via Next.js |
| **Cron job auth** | Bearer token (CRON_SECRET) for all /api/cron/* routes |

### 10.4 Middleware Protected Paths

```
Public (no auth required):
  /api/heatmap, /api/issues, /api/issues/nearby
  /api/zones, /api/zones/*, /api/firms
  /api/leaderboard, /api/alerts/active
  /api/deployments, /api/cron/*
  /api/auth/session (POST — creates session)

Session required:
  /api/user/*, /api/dashboard/repairer

Admin required:
  /api/dashboard/admin, /api/users

Public pages:
  /, /leaderboard (data API is public, UI shows accordingly)
```

---

## 11. Notification Architecture

### 11.1 Notification Channels

```
┌────────────────────────────────────────────────────────────┐
│                    Notification System                       │
│                                                             │
│  ┌────────────────────┐    ┌───────────────────────────┐    │
│  │  Email (Resend)     │    │  Web Push (Web Push API)  │    │
│  │                     │    │                           │    │
│  │  StatusChangeEmail  │    │  AQI Spike Alert          │    │
│  │  ResolvedRepairer   │    │  SLA Overdue Alert        │    │
│  │  AQISpikeEmail      │    │  PSS Trigger Alert        │    │
│  │                     │    │                           │    │
│  │  Templates via      │    │  VAPID keys for auth      │    │
│  │  React Email 4      │    │  Service Worker pushes    │    │
│  └────────────────────┘    └───────────────────────────┘    │
└────────────────────────────────────────────────────────────┘
```

### 11.2 Trigger Matrix

| Event | Channel | When | Trigger Source |
|-------|---------|------|---------------|
| Issue status change | Email | Status transitions (VERIFIED, IN_PROGRESS, RESOLVED) | status.service → email.service |
| Issue resolved for repairer | Email | Repairer marks RESOLVED | status.service → email.service |
| AQI spike | Email + Push | AQI crosses threshold (100) in followed zone | Cron (/api/cron/fetch-aqi) → email.service + notification.service |
| SLA breach | Push | Issue passes slaDeadline un-resolved | Cron (/api/cron/check-sla) → notification.service |
| PSS alert | Push | PSS > 65 with ≥2 elevated signals | pss.service.checkAndTriggerAlert() → notification.service |
| Push subscription | Browser | User grants notification permission + clicks "Subscribe" | PushManager component → /api/notifications |
| Zone following | Database | User clicks "Follow Zone" | FollowZoneButton → app/actions/notifications.ts |

### 11.3 Push Subscription Lifecycle

```
Browser: User clicks "Enable Notifications"
  → PushManager requests permission
  → navigator.serviceWorker.register('/sw.js')
  → registration.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: vapidPublicKey})
  → POST /api/notifications { endpoint, keys: { p256dh, auth } }
  → Prisma PushSubscription stored

Server: sendPushToUser(userId, payload)
  → Find all PushSubscription records for user
  → webpush.sendNotification(subscription, JSON.stringify(payload))
  → On 410 Gone / 404 Not Found: delete expired subscription

Cleanup: Unsubscribe / user agent change
  → DELETE /api/notifications (removes subscription from DB)
```

---

## 12. User Roles & Permissions

### 12.1 Role Hierarchy

```
                    ┌───────────┐
                    │   ADMIN   │  ● Everything below + manage roles + export
                    └─────┬─────┘
                          │
                    ┌─────┴─────┐
                    │  REPAIRER │  ● Everything below + claim/resolve issues
                    └─────┬─────┘
                          │
                    ┌─────┴─────┐
                    │  CITIZEN  │  ● Sign in, report, verify, leaderboard, letters
                    └───────────┘
```

### 12.2 Permissions Matrix

| Feature | Guest | Citizen | Repairer | Admin |
|---------|-------|---------|----------|-------|
| View map + heatmap | ✓ | ✓ | ✓ | ✓ |
| View issues | ✓ | ✓ | ✓ | ✓ |
| View leaderboard | ✓(read-only) | ✓ | ✓ | ✓ |
| Sign in/Register | — | ✓ | ✓ | ✓ |
| Report issue | — | ✓ | ✓ | ✓ |
| Verify nearby issue (upvote) | — | ✓ | ✓ | ✓ |
| Generate complaint letter | — | ✓ | ✓ | ✓ |
| Claim issue | — | — | ✓ | ✓ |
| Resolve claimed issue | — | — | ✓ | ✓ |
| Reopen resolved issue | — | Reporter only | Claimant only | ✓ |
| Unclaim issue | — | — | Claimant only | ✓ |
| View repairer dashboard | — | — | ✓ | ✓ |
| View admin dashboard | — | — | — | ✓ |
| View AI Insights | — | — | — | ✓ |
| Manage user roles | — | — | — | ✓ |
| View municipal dashboard | — | — | — | ✓ |
| Manage alerts/deployments | — | — | — | ✓ |
| Admin-verify issues (bypass) | — | — | — | ✓ |
| Export CSV | — | — | — | ✓ |
| Follow zones | — | ✓ | ✓ | ✓ |
| Push notifications | — | ✓ | ✓ | ✓ |

### 12.3 Role Assignments

| Role | Assignment |
|------|-----------|
| **CITIZEN** | Default for all new Google sign-ins (D-06) |
| **REPAIRER** | Promoted by ADMIN via admin dashboard |
| **ADMIN** | Seeded manually (DB seed script for hackathon) |

---

## 13. Feature Breakdown

### 13.1 🗺️ Fused Living Map (Hero Feature)
- Full-screen Google Map with 3 data layers:
  - **deck.gl HeatmapLayer** — issue density with amber intensity gradient (age/severity/overdue weighted)
  - **Advanced Markers** — individual issue pins colored by status (amber=REPORTED, blue=VERIFIED, light blue=IN_PROGRESS, green=RESOLVED, red=OVERDUE)
  - **deck.gl ScatterplotLayer** — AQI zone circles + FIRMS satellite fire hotspots
- Layer toggles: Issues / AQI Zones / FIRMS Hotspots / Heatmap
- Category filter chips: All / Pothole / Streetlight / Garbage / Water Leakage / Illegal Dumping / Damaged Signage
- Zone click → ZoneSummarySheet (civic health score + AQI + hotspot count + open issues)
- WebGL2 detection with fallback for unsupported devices
- Issue info window on pin click → role-aware action buttons (verify/claim/resolve/reopen)
- Map "cools" as issues resolve (weight subtraction in heatmap computation)

### 13.2 📸 AI-Powered Issue Reporting
- FAB button "Report Issue" → 3-step flow: Photo → Review → Confirm
- Camera capture or gallery upload with client-side compression (`browser-image-compression`)
- Photo → Supabase Storage via signed URL (avoids 1MB server limit)
- **Gemini 2.5 Flash Vision** categorizes: category + severity + description
- User confirms/edits AI result before submission
- Location auto-detected (browser geolocation) with draggable pin
- Issue goes live on map immediately in REPORTED status
- Reporter awarded +10 XP

### 13.3 ✅ Community Verification Chain
- 3 upvotes from users within 500m → auto-transition to VERIFIED
- Proximity check via server-side Haversine (never trust client-only)
- Duplicate detection via `@@unique([userId, issueId])` in Prisma
- Voter gets +5 XP per upvote
- Reporter gets +20 XP bonus on 3rd upvote + email notification
- Admin can bypass community verification for demo purposes

### 13.4 🔧 Status Lifecycle (ADR-0001, ADR-0002)
- Full state machine: REPORTED → VERIFIED → IN_PROGRESS → RESOLVED → VERIFIED (reopen)
- Guards on every transition (role, ownership, current status)
- Mandatory claim before resolve prevents fraudulent resolutions
- **AI photo comparison** (Gemini 2.5 Flash) fires async on resolve — compares before/after photos
- Full status history timeline with actor + timestamp + metadata
- Unclaim returns to VERIFIED; reopen preserves community verification history
- Resolver gets +30 XP

### 13.5 ⏱️ SLA & Issue Aging
- SLA deadline auto-computed per severity: Low=96h, Medium=72h, High=48h
- Configurable via `SLA_CONFIG` in constants
- OVERDUE badge on map pins (red, computed: `status != RESOLVED && now > slaDeadline`)
- Repairer dashboard sorts overdue-first
- Heatmap weight increases for overdue issues (+1.0 weight)
- SLA breach cron (`/api/cron/check-sla`) sends push notifications on breach
- `slaNotifiedAt` prevents duplicate breach notifications

### 13.6 🏆 Gamification
- **XP System:** Report(+10) → Verified(+20 bonus) → Verify others(+5) → Resolve(+30)
- **4 Badges:** Road Watcher (5 reports), Water Guardian (10 upvotes), Community Hero (50 XP), City Fixer (3 resolves)
- Separate CITIZEN and REPAIRER badge pools
- XP awarded atomically inside issue creation transactions
- Badge checks run after every XP-earning action
- **Leaderboard:** Weekly / All-time toggle, zone filter, top 20

### 13.7 📄 AI Complaint Letter Generator
- Available on any verified issue
- "Escalate → Generate Complaint Letter" button
- **Gemini 2.5 Pro** generates formal letter in Indian English
- Structured: Subject → Salutation → 2-3 paragraph body → Closing
- Constraint: must use ONLY provided issue data (no hallucinated details)
- User can copy or share

### 13.8 🔮 AI Insights Panel (Admin)
- **Gemini 2.5 Pro** analyzes aggregate issue data from DB
- Surfaces: Top 3 risk zones, recurring categories with trends, response time analysis
- Triggered on Admin dashboard page load
- Returns structured JSON: `topRiskZones[]`, `recurringIssues[]`, `responseTime{}`

### 13.9 📊 Civic Health Score
- Per-zone score: 0–100, computed on-read (never stored)
- Formula: `100 - openCount×5 - overdueCount×10 - avgSeverity×3`, clamped [0, 100]
- Labels: Good(80+), Adequate(60-79), Fair(40-59), Poor(0-39)
- Shown in Admin dashboard zone table and ZoneSummarySheet

### 13.10 🔔 Status Notification Emails
- Sent to reporter when issue status changes
- Powered by **Resend** + **React Email 4** templates
- Three templates: StatusChangeEmail, ResolvedRepairerEmail, AQISpikeEmail
- Non-blocking (never throws — logged on failure)

### 13.11 🔮 AI Forecasts & Intelligence (Municipal)
- **Zone Risk Summary** — Gemini 2.5 Flash analyzes PSS breakdown, identifies dominant risk driver (AQI/FIRMS/Citizen), provides operational advisory
- **24h Forecast Narrative** — Gemini 2.5 Flash describes past 24h AQI trend (no future prediction — only observed data), identifies peak hour, notable periods
- **Deployment Recommendation** — Gemini 2.5 Flash suggests one resource type for active alerts with rationale and priority

### 13.12 🌍 Sensor Data Pipeline
- **Google Air Quality API** — 30min cron fetches AQI per zone, stores time-series in `AirQualityReading`
- **NASA FIRMS** — 3hr cron fetches satellite fire hotspots per zone, stores in `FireHotspot`
- Both available as layers on the fused map
- AQI data feeds: PSS algorithm, AQI trend charts, AQI spike alerts

### 13.13 🏭 Pollution Severity Score (PSS)
- Three-signal fusion: citizen reports (50%), AQI (25%), FIRMS hotspots (25%)
- Normalization algorithms for each signal (see §8.5)
- Threshold-based alert triggering: PSS > 65 AND ≥2 elevated signals
- 6-hour cooldown between alerts per zone
- Creates MunicipalAlert → triggers push → optionally AI-generates deployment recommendation

### 13.14 🏛️ Municipal Operations Dashboard
- Desktop-first split-pane layout (sidebar + main)
- Live active alerts with expandable cards (acknowledge/resolve actions)
- Zone analytics charts (24h AQI trend line, report timeline bar)
- Resource deployment management (dispatch, track status)
- AI Zone Risk Summary + Forecast Narrative + Deployment Recommendation

### 13.15 📨 Push Notifications & Zone Following
- Web Push API via service worker (`sw.js`)
- Users can subscribe/unsubscribe browser notifications
- Users can follow/unfollow zones and receive alerts for them
- Three notification triggers: AQI spike, SLA breach, PSS municipal alert
- VAPID keys for web push authentication
- Cleanup of expired subscriptions (410 Gone detection)

---

## 14. User Flows

### Flow 1: Citizen Reports an Issue
```
Open Amend
  → Sign in (Google OAuth via Firebase)
  → Full-screen map loads with heatmap overlay
  → Tap FAB "Report Issue" (bottom right)
  → PhotoStep: take photo or upload from gallery
    → Client-side compression (browser-image-compression)
    → Upload to Supabase Storage via signed URL
  → ReviewStep:
    → Gemini 2.5 Flash analyzes photo (1-2s)
    → Shows: "AI detected: Road Damage — High Severity"
    → Pre-fills: category, severity, description (user can edit)
    → Location auto-filled (or drag pin on mini-map)
    → Add optional description
    → Tap "Submit"
  → Server Action: createIssue
    → Prisma: issue created (REPORTED, +10 XP)
    → SWR revalidates heatmap data
  → Confirmation: pin pulse animation on map
  → Map heatmap intensity increases in that zone
  → User sees "+10 XP" toast
```

### Flow 2: Citizen Verifies a Nearby Issue
```
Opens map → sees pin reports near current location
  → Taps pin → Issue info window slides up
  → Sees: Photo, Category, Description, Status: "Reported (2 verifications needed)"
  → Taps "Verify this Issue"
  → Browser requests geolocation permission (if not granted)
  → Server Action: upvoteIssue(issueId, lat, lng)
    → Haversine check: user within 500m? (reject if not, return error)
    → Already voted? (reject as duplicate, return error)
    → Create Upvote record (+5 XP for voter)
    → Count qualifying upvotes
    → If count >= 3:
      → Transition to VERIFIED
      → Award +20 XP to reporter
      → Send status change email to reporter
  → User sees "+5 XP" toast
  → If 3rd verification: pin shifts amber → blue ✅
  → Info window updates: "Status: Verified (3 verifications)"
```

### Flow 3: Repairer Resolves an Issue (with AI Photo Verification)
```
Logs in as Repairer
  → Sees Repairer Dashboard at /repairer
  → Queue sorted: Overdue (red) → Critical → High → Medium → Low
  → Clicks "Claim" on an issue
    → Server Action: claimIssue(issueId, userId, role)
    → Guard check: issue is VERIFIED, user is REPAIRER/ADMIN
    → Status → IN_PROGRESS, claimedById set
  → Goes to site, fixes the issue
  → Returns to app → taps "Resolve" on claimed issue
  → ResolveSheet opens → uploads resolution photo
    → Client-side compression
    → Upload to Supabase Storage via signed URL
    → Server Action: resolveIssue(issueId, userId, role, resolutionPhotoUrl)
      → Guard: status must be IN_PROGRESS, must be claimer or ADMIN
      → Transaction:
        → status → RESOLVED, resolvedAt set, +30 XP
        → StatusHistory recorded
      → Fires async: comparePhotosAsync()
        → Fetch before photo + after photo → base64
        → Gemini 2.5 Flash: "Has this issue been fixed?"
        → Store AI result in StatusHistory.metadata
  → Map pin turns green ✅
  → Zone heatmap slightly cools (weight -2)
  → Reporter gets email: "Your issue has been resolved!"
  → Reporter gets +30 XP
```

### Flow 4: Citizen Escalates via AI Complaint Letter
```
Views a Verified issue that is overdue (past SLA deadline)
  → Sees red "OVERDUE" badge on pin
  → Taps "Escalate → Generate Complaint Letter"
  → Server Action: generateComplaintLetter(issueData)
    → Gemini 2.5 Pro generates formal letter (2-3s)
    → Returns: subject, body, formattedDate
  → Bottom sheet previews the letter
  → User can copy text or share
```

### Flow 5: Admin Views AI Insights
```
Logs in as Admin
  → Sees Admin Dashboard at /admin
  → Stats cards: Total Open, Resolved This Week, Avg Resolution Time, Overdue Count
  → Civic Health Score table: all zones sorted worst-first
  → Clicks "AI Insights" tab
  → Server Action: generateInsights(snapshot)
    → Collects aggregated Issue data (byZone, byCategory, resolution times)
    → Gemini 2.5 Pro analyzes and returns structured insights
  → Panel shows:
    → Top 3 at-risk zones with counts
    → Recurring categories with trends (rising/stable/declining)
    → Response time trend (improving/worsening/stable)
  → Admin can promote CITIZEN to REPAIRER
  → Admin can export CSV of all open issues
```

### Flow 6: Municipal Operator Handles Alert
```
Logs in as Admin → visits /municipal
  → Split-pane dashboard: zone list (left) + detail (right)
  → Sees active alerts (if PSS triggered)
  → Clicks alert → ExpandingAlertCard:
    → PSS score, breakdown (citizen/AQI/FIRMS)
    → AI Zone Risk Summary card
    → AI Deployment Recommendation (resource type + rationale)
  → Acknowledges alert → status → ACKNOWLEDGED
  → Dispatches resource: "Water Tanker" + notes → status → DEPLOYING
  → Views 24h AQI trend chart + citizen report timeline
  → Resolves alert when situation handled → status → RESOLVED
```

---

## 15. Screen-by-Screen Breakdown

### 15.1 Landing / Login Page
- App name + tagline preview
- Google Sign-In button (Firebase Auth)
- Demo preview of city map (blurred for guests)

### 15.2 Main Map Screen (Home)
- Full-screen Google Map
- deck.gl Heatmap overlay (amber gradient, toggleable)
- Issue pins (colored by status: amber=REPORTED, blue=VERIFIED, light blue=IN_PROGRESS, green=RESOLVED, red=OVERDUE)
- AQI zone circles (ScatterplotLayer, colored by AQI level)
- FIRMS fire hotspot markers (ScatterplotLayer)
- Layer toggle buttons: Issues / AQI / FIRMS / Heatmap
- Category filter chips at top: All / Pothole / Streetlight / Garbage / Water Leakage / Illegal Dumping / Damaged Signage
- Floating "Report Issue" FAB (bottom right)
- User XP indicator (top right)
- Bottom nav: Map / Leaderboard / Profile (responsive)

### 15.3 Report Issue Sheet (3-Step Bottom Sheet)
- **PhotoStep:** Camera/gallery upload with live preview + client compression
- **ReviewStep:**
  - AI result chip: "Road Damage — High" (with Edit dropdowns)
  - Category selector (in case AI was wrong)
  - Severity selector (Low / Medium / High)
  - Map mini-view with draggable pin
  - Description text area (optional)
- **ConfirmStep:**
  - Summary of all data
  - Submit button
  - "AI Analyzing..." animation during processing

### 15.4 Issue Detail Info Window (Map Pin Click)
- Photo thumbnail + full-size expand
- Status badge + status history timeline (status transitions)
- Category + severity display
- "Verify this Issue" button (if nearby, not yet verified, status=REPORTED)
- "Claim" / "Resolve" / "Unclaim" / "Reopen" buttons (role-dependent)
- "Generate Complaint Letter" button (if Verified and Overdue)
- Reporter name + report date + days ago
- Overdue badge (if SLA breached)

### 15.5 Repairer Dashboard (/repairer)
- Queue of all VERIFIED and IN_PROGRESS issues
- Sorted: Overdue (red highlight) → High severity → Medium → Low
- Columns: Photo thumb, Category, Location, Age, SLA status, Claim/Resolve actions
- Zone filter dropdown
- Claim button (unclaimed issues) / Resolve button (claimed by current user)

### 15.6 Admin Dashboard (/admin)
- Stats cards: Total Open, Resolved This Week, Avg Resolution Time, Critical Issues
- Civic Health Score table (zone × score × label × open/overdue/resolved counts)
- AI Insights panel (Gemini Pro analysis with risk zones + trends)
- User management table (list CITIZEN users, promote to REPAIRER)
- CSV export button
- Tab navigation: Overview / AI Insights / Users

### 15.7 Municipal Dashboard (/municipal)
- Desktop split-pane layout (zone list sidebar + main content area)
- Zone list with active alert indicators
- Active alert expandable cards (acknowledge/dismiss actions)
- AI Zone Risk Summary card
- 24h AQI Trend Chart (recharts line chart)
- Citizen Report Timeline Chart (recharts bar chart)
- AI Forecast Narrative display
- Resource Deployment form + deployment history list

### 15.8 Leaderboard (/leaderboard)
- Weekly / All-time toggle
- Top 20 reporters ranked by XP
- Zone filter dropdown
- User's own rank highlighted if in top 20
- Each entry: rank, avatar, name, XP, badges

### 15.9 Profile (UserMenu dropdown)
- Avatar, name, email
- Role badge
- XP + level indicator
- Badges earned (grid of icons)
- Report count / Verification count / Resolve count

---

## 16. Tech Stack

### 16.1 Core Technologies

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **Next.js** | 14.2.25 | Full-stack React framework | App Router with RSC; security-patched for CVE-2025-29927 |
| **TypeScript** | ^5.5.0 | Type safety | Ships with Next.js 14; enables Prisma type generation |
| **React** | ^18.3.0 | UI library | Required by Next.js 14 |
| **Tailwind CSS** | ^3.4.0 | Utility-first CSS | Works with shadcn/ui; JIT mode, zero runtime cost |
| **shadcn/ui** | latest | Component library | Copy-paste components; 14 installed components |
| **Prisma** | ^6.19.3 | ORM + migrations | Type-safe queries with Supabase PostgreSQL |
| **@prisma/client** | ^6.19.3 | Database client | Auto-generated from schema |
| **Firebase Auth** | ^12.15.0 | Authentication | Migrated from NextAuth v5 beta; Google provider |
| **Firebase Admin** | ^14.1.0 | Server-side auth | Session cookie verification |
| **@google/genai** | ^2.10.0 | Gemini AI SDK | Unified SDK (replaces deprecated @google/generative-ai) |
| **@vis.gl/react-google-maps** | ^1.8.3 | Google Maps React wrapper | Official Google-sponsored component library |
| **deck.gl** | ^9.3.5 | Heatmap + scatterplot layers | Google's recommended replacement for deprecated HeatmapLayer |
| **@deck.gl/google-maps** | ^9.3.5 | deck.gl ↔ Google Maps bridge | GoogleMapsOverlay class |
| **@deck.gl/aggregation-layers** | ^9.3.5 | HeatmapLayer | Contains HeatmapLayer for density visualization |
| **SWR** | ^2.4.2 | Client data fetching | Stale-while-revalidate pattern |
| **Resend** | ^6.16.0 | Transactional email | Simple API, Vercel-native |
| **React Email** | ^6.6.5 | Email templates | JSX email authoring with Tailwind support |
| **Zod** | ^4.4.3 | Schema validation | Input validation + AI output parsing |
| **Supabase** | ^2.108.2 | Storage + DB hosting | Image storage + PostgreSQL hosting |

### 16.2 Supporting Libraries

| Library | Version | Purpose |
|---------|---------|---------|
| `@t3-oss/env-nextjs` | ^0.13.11 | Runtime env validation |
| `date-fns` | ^4.1.0 | Date arithmetic (SLA, resolution time) |
| `lucide-react` | ^1.21.0 | Icons (tree-shakeable) |
| `recharts` | ^3.9.2 | Charts (AQI trend, report timeline) |
| `sonner` | ^2.0.7 | Toast notifications |
| `nanoid` | ^5.1.6 | URL-safe ID generation |
| `lru-cache` | ^11.5.1 | Rate limiting |
| `browser-image-compression` | ^2.0.2 | Client-side photo compression |
| `sharp` | ^0.34.3 | Server-side image processing (env-only) |
| `web-push` | ^3.6.7 | Web Push API |
| `clsx` + `tailwind-merge` | latest | className utilities |
| `server-only` | latest | Server-only import guard |
| `@radix-ui/*` | (managed by shadcn) | Accessible component primitives |

### 16.3 Infrastructure

| Service | Usage | Free Tier |
|---------|-------|-----------|
| **Vercel** | Hosting + deployment + cron jobs | ✓ |
| **Supabase** | PostgreSQL + file storage | ✓ |
| **Firebase** | Authentication (Google provider) | ✓ |
| **Google Maps** | Maps JS API + Geocoding + Places + AQI API | $200/mo credit |
| **Gemini** | AI (Flash/Pro) via Google AI Studio | Free tier |
| **Resend** | Transactional email | 100/day free |
| **NASA FIRMS** | Satellite fire hotspot data | Free |

### 16.4 Architecture Decisions (ADRs)

| ADR | Decision | Location |
|-----|----------|----------|
| 0001 | Mandatory Claim + AI-verified Resolve | `docs/adr/0001-claim-resolve-lifecycle.md` |
| 0002 | Reopen → Verified (not Reported) | `docs/adr/0002-reopen-resolved-issues.md` |

### 16.5 Avoid

| Technology | Why Not |
|-----------|---------|
| Redux / Zustand | Overkill; Server Components + SWR handles state |
| Docker | Unnecessary for Vercel deploy |
| Raw SQL | Prisma handles all queries with type safety |
| `@google/generative-ai` | EOL August 2025; use `@google/genai` unified SDK |
| Google Maps HeatmapLayer | Deprecated May 2025, removed May 2026; use deck.gl |
| MongoDB | Project uses PostgreSQL (Supabase) |
| Tailwind v4 | Not stable at project start; v3.4 is battle-tested |

---

## 17. Scope Contract

### 17.1 IN SCOPE (shipped)
- [x] Firebase Auth with Google provider
- [x] Report issue with photo + AI categorization (Gemini 2.5 Flash Vision)
- [x] Map with deck.gl heatmap + pins + fused overlays (AQI, FIRMS)
- [x] Community verification (upvote, 3 required within 500m, server-validated)
- [x] Status management: REPORTED → VERIFIED → IN_PROGRESS → RESOLVED → VERIFIED (reopen)
- [x] Mandatory claim before resolve + AI photo comparison
- [x] Issue aging / SLA breach detection (overdue badge + notifications)
- [x] Complaint letter generation (Gemini 2.5 Pro)
- [x] XP system (report, verify, resolve, verified-bonus)
- [x] 4 badges (citizen + repairer pools)
- [x] Leaderboard (weekly/all-time, zone filter)
- [x] Repairer dashboard (overdue-first sorting)
- [x] Status change email notifications (Resend)
- [x] AQI spike email notifications
- [x] Civic Health Score per zone (0-100, color-coded)
- [x] Admin dashboard with AI Insights panel (Gemini 2.5 Pro)
- [x] NASA FIRMS satellite hotspot integration
- [x] Google AQI API integration (30min cron)
- [x] Pollution Severity Score (PSS) with municipal alert triggers
- [x] Municipal Operations Dashboard (desktop split-pane)
- [x] AI Zone Risk Summary (Gemini 2.5 Flash)
- [x] AI 24h Forecast Narrative (Gemini 2.5 Flash)
- [x] AI Deployment Recommendation (Gemini 2.5 Flash)
- [x] Web Push notifications (VAPID, service worker)
- [x] Zone following + AQI spike alerts
- [x] SLA breach push notifications (with dedup)
- [x] Security headers (CSP, HSTS, etc.)
- [x] Rate limiting (LRU cache)
- [x] Session cookie auth (Firebase Admin)
- [x] Deployed on Vercel with cron jobs

### 17.2 STRETCH (if time allows)
- Full real-time map updates via Supabase Realtime
- Heatmap zone click → zone stats popup
- PDF download for complaint letter
- Anonymous reporting option
- Mobile PWA manifest
- Multi-city support

### 17.3 OUT OF SCOPE (explicitly)
- Real government API integration
- SMS notifications
- Native mobile app (iOS/Android)
- Multi-language support
- Complex role-based permission middleware
- Image compression CDN
- Offline mode
- Dark mode (the app IS dark mode)
- Real-time chat
- Video posts

---

## 18. Milestone Map & Phase Architecture

### 18.1 Development Phases (Complete)

```
Phase 1 — Foundation + Map Core
  ✓ Firebase Auth (migrated from NextAuth)
  ✓ Prisma schema + database
  ✓ deck.gl heatmap on Google Maps
  ✓ Issue pins with status colors
  ✓ Category filter chips

Phase 2 — AI + Issue Reporting
  ✓ Gemini 2.5 Flash photo categorization
  ✓ Supabase Storage signed URL upload
  ✓ 3-step report flow (photo → review → confirm)
  ✓ Client-side image compression
  ✓ Report FAB + map integration

Phase 3 — Verification + Status Lifecycle
  ✓ Community verification chain (3 within 500m)
  ✓ Haversine server-side proximity check
  ✓ Full state machine (report → verify → claim → resolve → reopen)
  ✓ AI photo comparison on resolve (async)
  ✓ Status history audit trail

Phase 4 — SLA + Gamification
  ✓ SLA deadlines per severity (96h/72h/48h)
  ✓ XP system (report, upvote, verify, resolve)
  ✓ 4 badges (citizen + repairer)
  ✓ Leaderboard (weekly/all-time, zone filter)

Phase 5 — Dashboards + AI Features
  ✓ Repairer dashboard (overdue-first queue)
  ✓ Admin dashboard (stats + health scores)
  ✓ AI Insights panel (Gemini 2.5 Pro)
  ✓ Complaint letter generator (Gemini 2.5 Pro)
  ✓ Resend email notifications

Phase 6 — Polish + Deploy
  ✓ Loading/error states
  ✓ Seed data for all roles
  ✓ Demo script
  ✓ Vercel deployment

Phase 7 — Fix Config + Auth + Security
  ✓ Auth hardening (session cookies + middleware)
  ✓ Security headers + rate limiting
  ✓ Input validation (Zod on all Server Actions)
  ✓ Clean build + lint fixes
  ✓ Migrated from NextAuth to Firebase Auth

Phase 8 — Data Pipeline & Sensor Integration
  ✓ Google AQI API (30min cron fetching per zone)
  ✓ NASA FIRMS API (3hr cron fetching per zone)
  ✓ AirQualityReading + FireHotspot models
  ✓ Fetch-with-backoff for external APIs

Phase 9 — Fused Map & Visualization
  ✓ AQI zone circles (deck.gl ScatterplotLayer)
  ✓ FIRMS hotspot markers (deck.gl ScatterplotLayer)
  ✓ Layer toggle controls
  ✓ Zone summary sheet (fused data display)
  ✓ Zone analytics API endpoint

Phase 10 — Pollution Severity Score
  ✓ PSS algorithm (citizen 50% + AQI 25% + FIRMS 25%)
  ✓ Normalization functions for all 3 signals
  ✓ Alert trigger logic (PSS > 65 AND ≥2 elevated)
  ✓ MunicipalAlert creation + cooldown
  ✓ PSS calculation API endpoint

Phase 11 — Municipal Operations Dashboard
  ✓ Desktop split-pane layout with zone list
  ✓ Active alert cards with lifecycle actions
  ✓ Resource deployment form + history
  ✓ AQI trend chart + citizen report chart
  ✓ Zone analytics (API + hooks)

Phase 12 — AI Forecasts & Intelligence
  ✓ AI Zone Risk Summary (PSS breakdown analysis)
  ✓ AI 24h Forecast Narrative (AQI trend description)
  ✓ AI Deployment Recommendation (resource suggestion)
  ✓ All using Gemini 2.5 Flash (fast, cheap)
  ✓ Integrated into municipal dashboard

Phase 13 — Advanced Notifications & Push
  ✓ Web Push API subscription (VAPID keys)
  ✓ Push notification delivery + expired cleanup
  ✓ Zone following/unfollowing
  ✓ AQI spike push/email alerts
  ✓ SLA breach push notifications (with dedup)
  ✓ Notification center UI
  ✓ Cron triggers: AQI spike check, SLA breach check
```

### 18.2 Branch Architecture

```
master (production)
  └─ develop
       ├─ phase-1-foundation-map-core
       ├─ phase-2-ai-issue-reporting
       ├─ phase-3-verification-status-lifecycle
       ├─ phase-4-sla-gamification
       ├─ phase-5-dashboards-ai-features
       ├─ phase-6-polish-deploy
       ├─ phase-7-fix-config-auth-security
       ├─ phase-8-data-pipeline
       ├─ phase-9-visualization
       ├─ phase-10-triggers
       ├─ phase-11-municipal-operations-dashboard
       ├─ phase-12-ai-forecasts-intelligence
       └─ * phase-13-notifs (current active branch)
```

---

## 19. Demo Flow (Judge's View)

> 60-90 seconds. One story. No dead ends.

```
1. Open Amend on screen
   → City map visible, amber heatmap glowing on hotspots
   → "This is your city's civic intelligence — in real time"
   → Toggle layers: AQI circles, FIRMS hotspots visible

2. Click a red hotspot (pre-seeded data)
   → Zone popup: "11 open issues, 3 overdue — Civic Health: 22/100"
   → AQI: 156 (Unhealthy), 2 fire hotspots detected

3. Tap "Report Issue" FAB
   → Upload a pothole photo
   → Gemini returns in 1-2s: "Garbage — High Severity" (or correct category)
   → Confirm → Submit → pin appears on map instantly

4. Switch to second tab (different user logged in)
   → Tap pin → "Verify this Issue" → tap → 3rd verification → ✅ Verified
   → Pin shifts amber → blue

5. Switch to Repairer view (/repairer)
   → Dashboard shows overdue issues at top in red
   → Tap "Claim" → status → IN_PROGRESS
   → Tap "Resolve" → upload resolution photo → status → RESOLVED

6. Back to map
   → Pin turns green ✅
   → Heatmap intensity in that zone slightly cools

7. Show AI Insights (Admin → AI Insights tab)
   → "Zone 3 has had 8 drainage issues this month — HIGH priority"
   → Recurring: Garbage (rising), Pothole (stable)
   → Response time: 3.2 days avg (improving)

8. Show Complaint Letter (tap overdue issue → "Generate Letter")
   → Gemini generates formal letter in 2s
   → Shows preview with subject, body, date

9. (If time) Show Municipal Dashboard
   → Active alert card with PSS: 72 — Triggered
   → AI Risk Summary: "AQI is dominant risk driver"
   → AI Recommendation: "Deploy water tanker for dust suppression"

Total time: ~60-90 seconds
```

### 19.1 Fallback Strategy

| Risk | Fallback |
|------|----------|
| Gemini API rate limited | Server returns cached/fallback data; show "AI unavailable" gracefully |
| Google Maps fails to load | Show "Map unavailable" message with issue list fallback |
| Firebase Auth down | Session cookie still valid for current session |
| Supabase storage slow | Use placeholder images; show "Photo unavailable" |
| No geolocation permission | Manual pin placement on map |
| WebGL2 unsupported | Show basic markers without heatmap overlay |

---

## 20. Pitch Structure

### Slide 1 — The Problem (10 sec)
> "Every city has civic issues. Most go unresolved — not because nobody cares, but because there's no intelligent system connecting citizens, data, and action."

### Slide 2 — The Product (show, don't tell)
> Live demo of the fused map + report + resolve flow (60s)

### Slide 3 — The AI
- Gemini 2.5 Flash: Real-time photo categorization (<2s)
- Gemini 2.5 Pro: Complaints + insights (reasoning-heavy)
- AI photo comparison: Prevention of fraudulent resolutions
- PSS Algorithm: Fusing citizen + satellite + sensor data
- AI Forecasts: Risk summaries, narratives, recommendations

### Slide 4 — The Tech
- Next.js 14 + Supabase + Firebase Auth
- deck.gl on Google Maps (heatmap + scatterplot layers)
- NASA FIRMS + Google AQI API integration
- Resend email + Web Push notifications
- 7 Gemini integration points
- Deployed on Vercel with cron jobs

### Slide 5 — What's Novel
- **Fused intelligence layer** — not just citizen reports, but satellite and sensor data too
- **Community verification chain** with server-validated geofencing
- **Pollution Severity Score** — multi-signal municipal alert system
- **Living heatmap** — heals in real time as issues resolve
- **AI at every layer** — from photo categorization to deployment recommendations

### Slide 6 — The Vision
> "Amend starts as a civic intelligence demo. It ends as the OS for every ward officer in India."

---

*Document version: 3.0 | Project: Amend | Last updated: 2026-07-08 | Status: 13/13 phases complete, Phase 13 active*
