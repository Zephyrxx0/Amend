# Amend — Civic Issue Tracker
> *A hyperlocal platform where communities report, verify, and track civic issues — powered by AI and visualized through a living city map.*

---

## Table of Contents
1. [Vision & Problem Statement](#1-vision--problem-statement)
2. [Core Concept](#2-core-concept)
3. [User Roles & Permissions](#3-user-roles--permissions)
4. [Feature Breakdown](#4-feature-breakdown)
5. [User Flows](#5-user-flows)
6. [Screen-by-Screen Breakdown](#6-screen-by-screen-breakdown)
7. [AI Integration Points](#7-ai-integration-points)
8. [Google Technologies Used](#8-google-technologies-used)
9. [Data Models](#9-data-models)
10. [Tech Stack](#10-tech-stack)
11. [Scope Contract](#11-scope-contract)
12. [Milestone Map](#12-milestone-map)
13. [Demo Flow (Judge's View)](#13-demo-flow-judges-view)
14. [Pitch Structure](#14-pitch-structure)

---

## 1. Vision & Problem Statement

Civic issues — potholes, broken streetlights, waterlogging, garbage — go unreported or unresolved because:
- There's no easy way to report them
- No accountability after reporting
- No visibility into whether anyone else cares or if anything is being done

**Amend** fixes this. It's a community-first civic platform where citizens report issues with a photo and location, AI instantly categorizes and assesses them, the community verifies them through upvotes, and repairers close the loop by updating status.

The product's heart is a **living city heatmap** — a real-time visualization of civic health by zone, where issue density and severity determine the intensity of each region. At a glance, you see where your city is suffering.

---

## 2. Core Concept

> **The map IS the product.**

Not a form that happens to have a map. Not a list with a map sidebar. A heatmap that shows the civic pulse of the city, with every report, verification, and resolution reflected in real time.

**The loop:**
```
Citizen reports → AI categorizes + assesses → Community verifies → Repairer acts → Map heals
```

---

## 3. User Roles & Permissions

### 3.1 Citizen (Default)
- Register with email/Google
- Report issues (photo + description + auto-location)
- Upvote/verify nearby issues
- Track status of their own reports
- Earn XP and badges through participation
- Generate complaint letters for their reports
- View the full public map and all issue details

### 3.2 Repairer / Field Agent
- All Citizen permissions
- Change issue status: `Reported → Verified → In Progress → Resolved`
- Add resolution notes and photos
- Claim issues to signal active work
- View personal "assigned issues" dashboard
- See overdue/SLA-breached issues flagged in red

### 3.3 Admin
- All Repairer permissions
- Manage user roles (promote Citizens to Repairers)
- View full analytics dashboard
- Access AI Insights panel (predictive risk zones)
- Configure SLA thresholds per category
- Moderate/remove spam reports
- Export reports as CSV

> **Auth note:** Role is stored in the user profile. Admin role is seeded manually for the hackathon demo. Repairer role can be assigned by Admin in the dashboard.

---

## 4. Feature Breakdown

### 4.1 🗺️ Live Heatmap (Hero Feature)
- City map with issue density rendered as a color heatmap overlay
- Intensity = weighted score of: open issue count + severity + issue age
- Hotspots pulse/glow for zones with 5+ open issues
- Layer toggles: All Issues / By Category / Overdue Only / Resolved
- Clicking a zone opens a panel: "14 issues in this area — 3 critical"
- Map "cools down" visually as issues in a zone get resolved
- Powered by **Google Maps JavaScript API** with heatmap layer

### 4.2 📸 Issue Reporting
- Tap "Report Issue" → camera/upload prompt
- Photo upload → Gemini Vision auto-categorizes (see AI section)
- Location auto-detected via browser geolocation (or drag pin on map)
- User can edit AI-suggested category/severity before submitting
- Report goes live on map immediately in "Reported" status

### 4.3 🤖 AI Categorization (Gemini Vision)
- Photo analyzed by Gemini to detect issue type
- Returns: Category, Severity (Low/Medium/High/Critical), Short Description
- Output pre-fills the report form — user confirms or edits
- Shown as: `"AI detected: Road Damage — High Severity"`

### 4.4 ✅ Community Verification Chain
- An issue needs **3 upvotes from users within 500m** to change to "Verified" status
- Proximity check via browser geolocation
- Users see "Verify this issue" CTA when viewing nearby reports
- Prevents spam and makes the data trustworthy
- Verified issues get a ✅ badge on the map marker

### 4.5 🏆 Gamification
- **XP System:**
  - Report an issue: +10 XP
  - Report gets verified: +20 XP bonus
  - Verify someone else's issue: +5 XP
  - Issue you reported gets resolved: +30 XP
- **Badges:**
  - 🛣️ Road Watcher — 5 road issues reported
  - 💧 Water Guardian — 5 drainage issues reported
  - 🌟 Community Hero — 50 verifications
  - 🏙️ City Fixer — First issue resolved in your area
- **Leaderboard:** Top reporters by zone (weekly / all-time)
- Shown on Profile page + a public City Leaderboard page

### 4.6 ⏱️ Issue Aging & SLA Tracker
- Every issue has a "reported X days ago" timestamp
- Admin configures SLA per category (e.g., Critical = 48h, Low = 14 days)
- Issues past SLA turn **red** on the map and get an "OVERDUE" badge
- Repairer dashboard surfaces overdue issues at the top
- Creates accountability pressure without needing real govt integration

### 4.7 📄 AI Complaint Letter Generator
- Available on any verified issue
- "Escalate → Generate Complaint Letter" button
- Gemini generates a formal complaint letter with:
  - Issue details, location, duration, photo description
  - Addressed to: Municipal Corporation / Ward Officer (configurable)
  - Professional tone, ready to send
- User can copy or download as PDF
- Works as a standalone feature that's instantly demo-able

### 4.8 🔮 AI Insights Panel (Predictive Risk — Admin Only)
- Gemini analyzes issue history from the DB
- Surfaces patterns like: "MG Road has had 6 drainage issues in 30 days — monsoon risk flagged"
- Shows: Top 3 at-risk zones, Most recurring issue categories, Month-over-month trend
- Displayed as a sidebar panel on the Admin dashboard
- Not real-time — runs on page load with a summarized prompt to Gemini

### 4.9 📊 Civic Health Score
- Each zone (grid cell on the map) gets a score: 0–100
- Formula: `100 - (open_issues × severity_weight + overdue_penalty)`
- Color coding: Green (80–100), Yellow (50–79), Orange (20–49), Red (0–19)
- Shown in the zone popup and Admin dashboard
- Makes the impact of resolutions visually satisfying

### 4.10 🔔 Status Notifications
- Email sent to reporter when their issue status changes
- Powered by **Resend** (free tier, dead simple)
- Template: "Your issue at [Location] has been updated to: In Progress"

---

## 5. User Flows

### Flow 1: Citizen Reports an Issue
```
Open Amend
  → Sign in (Google OAuth)
  → Tap "Report Issue" (FAB button on map)
  → Upload photo or take one
  → Gemini Vision analyzes → shows: "Road Damage — High Severity"
  → User confirms category (or edits)
  → Location auto-filled (or drag pin)
  → Add optional description
  → Submit
  → Pin appears on map immediately
  → User gets +10 XP notification
  → Map heatmap intensity increases in that zone
```

### Flow 2: Citizen Verifies a Nearby Issue
```
Opens map → sees pin near current location
  → Taps pin → Issue detail panel slides up
  → Sees: Photo, Category, Description, Status: "Reported (2 verifications needed)"
  → Taps "Verify this Issue"
  → System checks: is user within 500m? → Yes
  → Verification added → User gets +5 XP
  → If 3rd verification: Issue auto-upgrades to "Verified" ✅
  → Reporter gets email: "Your issue has been verified by the community!"
```

### Flow 3: Repairer Resolves an Issue
```
Logs in as Repairer
  → Sees Repairer Dashboard (list of Verified issues sorted by: Overdue first, then Severity)
  → Clicks "Claim" on an issue → status → "In Progress"
  → Goes to site, fixes it
  → Returns to app → "Mark as Resolved" → uploads resolution photo + note
  → Status → "Resolved"
  → Map pin changes to green ✅ → zone heatmap cools
  → Reporter gets email: "Your issue has been resolved!"
  → Reporter gets +30 XP
```

### Flow 4: Citizen Escalates via Complaint Letter
```
Views a Verified issue that has been open > SLA threshold
  → Sees "OVERDUE" badge
  → Taps "Escalate → Generate Complaint Letter"
  → Gemini generates formal letter in 2–3 seconds
  → User sees preview with: issue details, location, duration, AI description
  → Taps "Copy" or "Download PDF"
  → Optional: shares on social with #Amend
```

### Flow 5: Admin Views Insights
```
Logs in as Admin
  → Sees Admin Dashboard: total open issues, resolved this week, avg resolution time
  → Clicks "AI Insights" tab
  → Gemini analysis loads: "Zone 4 (Civil Lines) — 8 drainage issues this month. Monsoon risk HIGH."
  → Admin sees Top 3 at-risk zones highlighted on a mini-map
  → Downloads CSV of all open issues filtered by zone
```

---

## 6. Screen-by-Screen Breakdown

### 6.1 Landing / Login Page
- App name + tagline: *"See the problem. Report it. Watch it get fixed."*
- Google Sign-In button
- Preview of the city heatmap (blurred/demo mode for guests)

### 6.2 Main Map Screen (Home)
- Full-screen Google Map
- Heatmap overlay (toggleable)
- Issue pins (colored by status: Orange=Reported, Blue=Verified, Green=Resolved, Red=Overdue)
- Category filter chips at top: All / Road / Water / Lighting / Waste / Other
- Floating "Report Issue" button (bottom right)
- User XP indicator (top right)
- Bottom nav: Map / My Reports / Leaderboard / Profile

### 6.3 Report Issue Sheet (Bottom Sheet / Modal)
- Photo upload area (camera or gallery)
- AI result chip: "Road Damage — High" (with Edit option)
- Category selector (if AI was wrong)
- Severity selector (Low / Medium / High / Critical)
- Map mini-view with draggable pin
- Description text area (optional)
- Submit button

### 6.4 Issue Detail Panel (Bottom Sheet)
- Photo(s) — reporter + resolution
- Status badge + status history trail (timeline)
- Upvote / Verify button (if nearby and not yet verified)
- "Generate Complaint Letter" button (if Verified and Overdue)
- Reporter info (anonymous option)
- Comments / notes from Repairer

### 6.5 My Reports Page
- List of all issues reported by the user
- Status indicators + age
- Notification dot if status changed recently

### 6.6 Leaderboard Page
- Weekly / All-time toggle
- Top 10 reporters by XP
- Filter by zone
- User's own rank highlighted

### 6.7 Profile Page
- Avatar, username, joined date
- XP + level
- Badges earned
- Report count / Verification count

### 6.8 Repairer Dashboard
- List view of all Verified + In Progress issues
- Sorted: Overdue → Critical → High → Medium → Low
- Claim / Update Status / Resolve actions
- Overdue issues highlighted red

### 6.9 Admin Dashboard
- Stats cards: Total Open, Resolved This Week, Avg Resolution Time, Critical Issues
- Zone-level Civic Health Score table
- AI Insights panel (Gemini summary)
- User management table (promote to Repairer)
- CSV export

---

## 7. AI Integration Points

| Feature | Model | Prompt Type | Input | Output |
|---|---|---|---|---|
| Issue Categorization | Gemini 1.5 Flash (Vision) | Image + text | Photo | Category, Severity, Short Description |
| Complaint Letter | Gemini 1.5 Pro | Text | Issue details, location, duration | Formal letter text |
| AI Insights | Gemini 1.5 Pro | Text | Aggregated issue data from DB | Natural language risk summary |
| Seasonal Predictor | Gemini 1.5 Pro | Text | 30-day issue history | Zone risk flags |

### Categorization prompt (example):
```
Analyze this image of a civic issue. Return JSON with:
- category: one of [road_damage, waterlogging, streetlight, garbage, other]
- severity: one of [low, medium, high, critical]
- description: one sentence describing what you see

Return ONLY valid JSON, no markdown.
```

### Complaint Letter prompt (example):
```
Write a formal complaint letter to the Municipal Corporation.
Issue: {category} at {location}
Reported: {date} ({days_ago} days ago)
Description: {description}
Current status: {status}
Verified by {verification_count} community members.

Use formal tone. Address to: The Municipal Commissioner.
Keep it under 250 words. Include a clear request for resolution within 7 days.
```

---

## 8. Google Technologies Used

| Technology | Usage | Scoring Relevance |
|---|---|---|
| **Google Maps JS API** | Main map, heatmap layer, pin markers, zone visualization | Primary — core of the product |
| **Google Maps Geocoding API** | Convert lat/lng to human-readable address on reports | Supporting |
| **Google Maps Places API** | Location search / address autocomplete in report form | Supporting |
| **Gemini API (via AI Studio)** | Image categorization, complaint letter, AI insights | Primary — mandated by hackathon |
| **Google OAuth** | User authentication | Supporting |
| **Firebase / Firestore** (optional) | Real-time DB + file storage if going serverless | Optional |

---

## 9. Data Models

### Issue
```typescript
{
  id: string
  title: string
  description: string
  category: 'road_damage' | 'waterlogging' | 'streetlight' | 'garbage' | 'other'
  severity: 'low' | 'medium' | 'high' | 'critical'
  status: 'reported' | 'verified' | 'in_progress' | 'resolved'
  location: { lat: number, lng: number, address: string }
  photoUrl: string
  resolutionPhotoUrl?: string
  resolutionNote?: string
  reportedBy: userId
  claimedBy?: userId
  verifications: userId[]          // list of users who verified
  verificationCount: number
  slaDeadline: Date                // computed from severity + admin config
  isOverdue: boolean
  createdAt: Date
  updatedAt: Date
  statusHistory: StatusEvent[]
}
```

### StatusEvent
```typescript
{
  status: IssueStatus
  changedBy: userId
  note?: string
  timestamp: Date
}
```

### User
```typescript
{
  id: string
  name: string
  email: string
  avatarUrl: string
  role: 'citizen' | 'repairer' | 'admin'
  xp: number
  badges: string[]
  reportCount: number
  verificationCount: number
  createdAt: Date
}
```

### Zone (computed, not stored)
```typescript
{
  gridId: string                  // lat/lng grid cell key
  center: { lat, lng }
  openIssueCount: number
  civicHealthScore: number        // 0–100
  dominantCategory: string
  hasOverdueIssues: boolean
}
```

---

## 10. Tech Stack

### Frontend
- **Next.js 14 (App Router)** — Full-stack, fast, Vercel-native
- **TypeScript** — Type safety across models
- **Tailwind CSS + shadcn/ui** — Fast, clean UI components
- **Google Maps JS API** — Map + heatmap visualization
- **@vis.gl/react-google-maps** — React wrapper for Google Maps

### Backend
- **Next.js API Routes** — All server logic co-located
- **Prisma ORM** — Type-safe DB queries
- **PostgreSQL (Supabase)** — Primary database + file storage for photos

### AI
- **Gemini 1.5 Flash** — Image categorization (fast, cheap, vision-capable)
- **Gemini 1.5 Pro** — Complaint letter + insights (better reasoning)
- **Google AI SDK for JS** (`@google/generative-ai`)

### Auth
- **NextAuth.js** with Google Provider

### Notifications
- **Resend** — Transactional email for status updates

### Storage
- **Supabase Storage** — Issue photos and resolution photos

### Deployment
- **Vercel** — One-click deploy, zero config, free tier sufficient

### Dev Tools
- **ESLint + Prettier** — Code quality
- **Prisma Studio** — DB inspection during dev

### Avoid
- **Redux / Zustand** — Overkill for this app; use React state + SWR
- **Docker** — Unnecessary complexity for a hackathon deploy
- **Raw SQL** — Use Prisma instead

---

## 11. Scope Contract

### IN SCOPE (must ship)
- Google OAuth login
- Report issue with photo + AI categorization (Gemini Vision)
- Map with live pins + heatmap overlay
- Community verification (upvote, 3 required)
- Status management: Reported → Verified → In Progress → Resolved
- Issue aging / SLA breach (overdue badge)
- Complaint letter generation (Gemini)
- XP system (report, verify, resolved)
- Badges (at least 3)
- Leaderboard (basic)
- Repairer dashboard
- Status change email notification
- Civic Health Score per zone
- Admin dashboard with AI Insights panel
- Deployed on Vercel

### STRETCH (if time allows)
- Full real-time map updates via Supabase Realtime
- Heatmap zone click → shows zone stats popup
- Seasonal/monsoon predictor in AI Insights
- PDF download for complaint letter
- Anonymous reporting option
- Mobile PWA manifest
- Category-level filtering on map

### OUT OF SCOPE (explicitly)
- Real government API integration
- SMS notifications
- Native mobile app (iOS/Android)
- Multi-city / multi-language support
- Complex role-based permission middleware
- Image compression / CDN optimization
- Offline mode
- Dark mode

---

## 12. Milestone Map

> Assumes ~5 days of async hackathon work. Adjust if timeline differs.

```
Day 1 — Foundation
  ✓ Repo setup, Next.js + Tailwind + Prisma
  ✓ Google OAuth working
  ✓ Database schema + Supabase connected
  ✓ Google Maps rendering on screen
  ✓ Basic issue pin placement working

Day 2 — Core Features
  ✓ Report Issue flow (photo upload → Gemini Vision → form submit → pin on map)
  ✓ Issue detail panel
  ✓ Verification / upvote logic (3 verifications → Verified status)
  ✓ Repairer status update flow

Day 3 — AI + Heatmap
  ✓ Heatmap overlay live on map (Google Maps heatmap layer)
  ✓ Civic Health Score computed + shown in zone popups
  ✓ Complaint letter generation (Gemini)
  ✓ SLA logic + overdue badge

Day 4 — Engagement + Admin
  ✓ XP system + badge assignment
  ✓ Leaderboard page
  ✓ Admin dashboard + AI Insights panel
  ✓ Resend email notifications

Day 5 — Polish + Demo Prep
  ✓ End-to-end demo flow rehearsed
  ✓ Seed data for all 3 user roles
  ✓ UI polish, loading states, error states
  ✓ README + submission form
  ✓ Nothing new — fixes only
```

**Golden rule:** App must be fully demo-able by end of Day 4. Day 5 is polish and prep only.

---

## 13. Demo Flow (Judge's View)

> 60 seconds. One story. No dead ends.

```
1. Open Amend on screen
   → City map visible, glowing with orange/red hotspots
   → "This is your city's civic health — in real time"

2. Click a red hotspot (pre-seeded data)
   → Zone popup: "11 open issues, 3 overdue — Civic Health: 22/100"

3. Tap "Report Issue"
   → Upload a pothole photo
   → Gemini returns in 2s: "Road Damage — High Severity"
   → Submit → pin appears on map instantly

4. Switch to a second tab (different user logged in)
   → Verify the issue → 3rd verification → status upgrades to Verified ✅

5. Switch to Repairer view
   → Dashboard shows the overdue issues at top in red
   → Click "Resolve" → add note → status changes to Resolved ✅

6. Back to map
   → Pin turns green
   → Heatmap intensity in that zone slightly cools

7. Show AI Insights (Admin tab)
   → "Zone 3 has had 8 drainage issues this month — monsoon risk HIGH"

8. Show Complaint Letter
   → "Escalate" on an overdue issue → Gemini generates formal letter in 2s

Total time: ~60–90 seconds
```

---

## 14. Pitch Structure

### Slide 1 — The Problem (10 sec)
> "Every city has civic issues. Most go unresolved — not because nobody cares, but because there's no system that connects citizens, accountability, and action."

### Slide 2 — The Product (show, don't tell)
> Live demo of the map + report + resolve flow

### Slide 3 — The Tech
- Next.js + Supabase for full-stack speed
- Gemini Vision for instant AI categorization
- Google Maps heatmap as the core visualization
- Deployed on Vercel

### Slide 4 — What's Novel
- Community verification chain creates trusted, spam-free data
- Civic Health Score makes impact measurable
- AI Complaint Letter bridges citizen and government
- The map heals in real time as issues get resolved

### Slide 5 — The Vision
> "Amend starts as a hackathon demo. It ends as the OS for every ward officer in India."

---

*Document version: 1.0 | Project: Amend | Hackathon: Vibe2Ship*
