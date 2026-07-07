# Requirements: Amend

**Defined:** 2026-06-25
**Core Value:** The living city heatmap that visually reflects civic health — every report heats the map, every resolution cools it.

## v1 Requirements

### Authentication

- [ ] **AUTH-01**: User can sign in with Google OAuth
- [ ] **AUTH-02**: User session persists across browser refresh (JWT strategy)
- [ ] **AUTH-03**: User role (citizen/repairer/admin) is available in session and middleware
- [ ] **AUTH-04**: Admin can promote citizen to repairer via dashboard

### Map & Visualization

- [ ] **MAP-01**: Full-screen Google Map renders as the home screen
- [ ] **MAP-02**: deck.gl HeatmapLayer overlay shows issue density weighted by severity and age
- [ ] **MAP-03**: Issue pins colored by status (orange=Reported, blue=Verified, green=Resolved, red=Overdue)
- [ ] **MAP-04**: Category filter chips toggle pin visibility
- [ ] **MAP-05**: Heatmap intensity decreases as issues in a zone are resolved
- [ ] **MAP-06**: WebGL2 fallback visualization for devices without GPU aggregation support

### Issue Reporting

- [ ] **REPT-01**: User can report an issue by uploading a photo
- [ ] **REPT-02**: Location auto-detected via browser geolocation (or manual pin drag)
- [ ] **REPT-03**: Gemini Vision auto-categorizes photo into category + severity
- [ ] **REPT-04**: User can edit AI-suggested category and severity before submit
- [ ] **REPT-05**: Issue appears on map immediately after submission
- [ ] **REPT-06**: Photos compressed client-side before upload to Supabase Storage
- [ ] **REPT-07**: Duplicate awareness — show existing nearby pins before confirming new report

### AI Integration

- [ ] **AI-01**: Gemini Flash categorizes issue photo → category + severity + description (JSON)
- [ ] **AI-02**: Structured output mode with Zod validation and graceful fallback on parse failure
- [ ] **AI-03**: Request queue with exponential backoff for rate limit handling
- [ ] **AI-04**: Gemini Pro generates formal complaint letter from issue data
- [ ] **AI-05**: Gemini Pro generates AI Insights summary from aggregated issue history
- [ ] **AI-06**: AI compares resolution photo against original to verify fix before allowing Resolved status

### Community Verification

- [ ] **VERF-01**: User can upvote a nearby issue to verify it
- [ ] **VERF-02**: Upvote requires user to be within 500m (Haversine check, server-side)
- [ ] **VERF-03**: Geolocation accuracy check — reject if accuracy > 500m, offer manual pin
- [ ] **VERF-04**: 3 upvotes from unique users auto-transitions issue to Verified status
- [ ] **VERF-05**: Admin can manually promote an issue to Verified (bypass upvote requirement)

### Status Lifecycle

- [ ] **STAT-01**: Issue status flow: Reported → Verified → In Progress → Resolved
- [ ] **STAT-02**: Repairer must Claim an issue before it transitions to In Progress
- [ ] **STAT-03**: Only one repairer can claim an issue at a time
- [ ] **STAT-04**: Repairer can Unclaim, reverting issue from In Progress to Verified
- [ ] **STAT-05**: Resolve requires resolution photo + AI verification (ADR-0001)
- [ ] **STAT-06**: Resolved issues can be Reopened back to Verified (ADR-0002)
- [ ] **STAT-07**: Status history timeline recorded with changedBy and timestamp

### SLA & Aging

- [ ] **SLA-01**: SLA deadline computed per issue from category + severity config
- [ ] **SLA-02**: Issues past SLA deadline marked as Overdue (red on map, badge in UI)
- [ ] **SLA-03**: All timestamps stored as UTC; display converted to local time

### Gamification

- [ ] **GAME-01**: XP awarded for actions (report +10, verified +20 bonus, verify +5, resolved +30)
- [ ] **GAME-02**: Badges earned at milestones (separate pools for citizens and repairers)
- [ ] **GAME-03**: At least 4 badges implemented (Road Watcher, Water Guardian, Community Hero, City Fixer)
- [ ] **GAME-04**: Leaderboard page showing top reporters by XP (weekly / all-time toggle)
- [ ] **GAME-05**: Zone-filtered leaderboard

### Dashboards

- [ ] **DASH-01**: Repairer dashboard shows Verified + In Progress issues sorted by overdue-first, then severity
- [ ] **DASH-02**: Admin dashboard shows stats (total open, resolved this week, avg resolution time)
- [ ] **DASH-03**: Admin AI Insights panel shows risk zones and recurring patterns
- [ ] **DASH-04**: Civic Health Score displayed per zone (0-100, color-coded green/yellow/orange/red)

### Notifications

- [ ] **NOTF-01**: Email sent to reporter when their issue status changes
- [ ] **NOTF-02**: Email powered by Resend with clean templates

### Infrastructure

- [ ] **INFR-01**: Deployed on Vercel with production build passing
- [ ] **INFR-02**: PostgreSQL on Supabase with Prisma ORM
- [ ] **INFR-03**: Photo storage on Supabase Storage with signed URLs
- [ ] **INFR-04**: Environment variables validated via @t3-oss/env-nextjs

## v2 Requirements

### Data Pipeline & External APIs

- [ ] **DATA-01**: Google Air Quality API integration (real-time AQI per zone, cached 30m)
- [ ] **DATA-02**: NASA FIRMS integration (fetch fire/hotspot detections every 3h)
- [ ] **DATA-03**: Background cron jobs for data refreshing (Vercel Cron)
- [ ] **DATA-04**: Pollution Severity Score (PSS) computation algorithm

### Map & Visualization (Enhanced)

- [ ] **MAP-10**: Render Google AQI heatmap tiles as the base layer
- [ ] **MAP-11**: Render NASA FIRMS satellite hotspots as interactive pulsing markers
- [ ] **MAP-12**: Map layer toggles (Sensor / Satellite / Citizen)
- [ ] **MAP-13**: Zone click opens detailed zone summary panel

### Municipal Operations Dashboard

- [ ] **MUNI-01**: Desktop-first split-pane layout (60% Map / 40% Data Panel)
- [ ] **MUNI-02**: Live Alerts tab with incoming/acknowledged/deploying/resolved workflow
- [ ] **MUNI-03**: Zone Analytics tab with 24h AQI chart and citizen report timeline
- [ ] **MUNI-04**: Resource Deployment tab for logging and tracking deployments
- [ ] **MUNI-05**: Auto-trigger Municipal Alerts when PSS > 65 with multi-signal validation

### Enhanced AI Features

- [ ] **AI-10**: Gemini Pro generates Zone Risk Summary from fused data signals
- [ ] **AI-11**: Gemini Pro generates 24h AQI Forecast Narrative for operators
- [ ] **AI-12**: Gemini Flash suggests Resource Deployment Recommendations based on alerts

### Notification System

- [x] **NOTF-10**: Web Push API integration for browser notifications
- [x] **NOTF-11**: Air quality spike alerts sent to users with saved locations in affected zones
- [x] **NOTF-12**: SLA breach and new municipal alert trigger notifications


## Out of Scope

| Feature | Reason |
|---------|--------|
| Real government API integration | No reliable municipal APIs; creates uncontrollable dependency |
| SMS notifications | High cost, regulatory burden (TCPA); email sufficient for demo |
| Native mobile app (iOS/Android) | Web-first; responsive design covers mobile use case |
| Multi-city / multi-language | Scope explosion; single city English-only for hackathon |
| Complex RBAC middleware | Simple role field on user; three roles sufficient |
| Image compression/CDN | Client-side compression + Supabase direct storage sufficient |
| Offline mode | Connected-only for hackathon; PWA stretch goal |
| Dark mode | Not a differentiator; zero impact on civic engagement |
| Real-time chat / comments | Heavy moderation needed; structured verify/upvote actions instead |
| Video uploads | Storage/bandwidth costs; single photo + text sufficient |
| Bounty/payment system | Legal liability; equity issues; XP/reputation rewards instead |
| Downvoting | Creates negativity; discourages reporting; issues expire via aging |
| PostGIS geospatial types | Prisma has no native support; Haversine in raw SQL sufficient |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 | Pending |
| AUTH-02 | Phase 1 | Pending |
| AUTH-03 | Phase 1 | Pending |
| AUTH-04 | Phase 5 | Pending |
| MAP-01 | Phase 1 | Pending |
| MAP-02 | Phase 1 | Pending |
| MAP-03 | Phase 1 | Pending |
| MAP-04 | Phase 1 | Pending |
| MAP-05 | Phase 1 | Pending |
| MAP-06 | Phase 1 | Pending |
| REPT-01 | Phase 2 | Pending |
| REPT-02 | Phase 2 | Pending |
| REPT-03 | Phase 2 | Pending |
| REPT-04 | Phase 2 | Pending |
| REPT-05 | Phase 2 | Pending |
| REPT-06 | Phase 2 | Pending |
| REPT-07 | Phase 2 | Pending |
| AI-01 | Phase 2 | Pending |
| AI-02 | Phase 2 | Pending |
| AI-03 | Phase 2 | Pending |
| AI-04 | Phase 5 | Pending |
| AI-05 | Phase 5 | Pending |
| AI-06 | Phase 3 | Pending |
| VERF-01 | Phase 3 | Pending |
| VERF-02 | Phase 3 | Pending |
| VERF-03 | Phase 3 | Pending |
| VERF-04 | Phase 3 | Pending |
| VERF-05 | Phase 3 | Pending |
| STAT-01 | Phase 3 | Pending |
| STAT-02 | Phase 3 | Pending |
| STAT-03 | Phase 3 | Pending |
| STAT-04 | Phase 3 | Pending |
| STAT-05 | Phase 3 | Pending |
| STAT-06 | Phase 3 | Pending |
| STAT-07 | Phase 3 | Pending |
| SLA-01 | Phase 4 | Pending |
| SLA-02 | Phase 4 | Pending |
| SLA-03 | Phase 4 | Pending |
| GAME-01 | Phase 4 | Pending |
| GAME-02 | Phase 4 | Pending |
| GAME-03 | Phase 4 | Pending |
| GAME-04 | Phase 4 | Pending |
| GAME-05 | Phase 4 | Pending |
| DASH-01 | Phase 5 | Pending |
| DASH-02 | Phase 5 | Pending |
| DASH-03 | Phase 5 | Pending |
| DASH-04 | Phase 5 | Pending |
| NOTF-01 | Phase 5 | Pending |
| NOTF-02 | Phase 5 | Pending |
| INFR-01 | Phase 6 | Pending |
| INFR-02 | Phase 1 | Pending |
| INFR-03 | Phase 2 | Pending |
| INFR-04 | Phase 1 | Pending |

**Coverage:**
- v1 requirements: 48 total
- Mapped to phases: 48
- Unmapped: 0 ✓

---
*Requirements defined: 2026-06-25*
*Last updated: 2026-06-25 after initial definition*
