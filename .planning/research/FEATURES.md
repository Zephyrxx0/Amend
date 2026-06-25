# Feature Research

**Domain:** Hyperlocal Civic Issue Tracker
**Researched:** 2026-06-25
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

| Feature | Why Expected | Complexity | Notes |
|---------|-------------|-----------|-------|
| Map-based issue reporting | FixMyStreet/SeeClickFix established this as standard; users expect pin-drop location selection | Medium | Google Maps with markers; location auto-detect via GPS |
| Photo attachment | Visual proof is expected for civic issues; all major platforms require it | Low | Single photo minimum; Supabase Storage |
| Issue categorization | Users expect structured categories (pothole, streetlight, garbage, etc.) for routing and filtering | Low | AI-assisted via Gemini Vision makes this zero-friction |
| Status lifecycle tracking | SeeClickFix's "4 pillars" include visible service delivery; users need to know what's happening | Low | Reported → Verified → In Progress → Resolved |
| Email notifications on status changes | "It Alerts You" pattern from Code for America; users won't revisit without push | Low | Resend integration; critical for retention |
| User authentication | Required for accountability, spam prevention, and notification delivery | Low | Google OAuth via NextAuth.js |
| Issue detail view | Title, description, photo, location, status, timestamp — standard CRUD | Low | Core data model display |
| Search/filter issues | Users need to find issues by category, status, or area | Medium | Filter panel + map bounds filtering |
| Responsive/mobile web | 60%+ of civic reports happen on-the-go; must work on phone browser | Medium | Tailwind responsive; camera access for photos |
| Duplicate detection/awareness | FixMyStreet shows nearby existing reports before submission; reduces noise | Medium | Show existing pins within radius before confirming new report |

### Differentiators (Competitive Advantage)

| Feature | Value Proposition | Complexity | Notes |
|---------|------------------|-----------|-------|
| Living heatmap (civic health visualization) | No competitor shows aggregate civic health as a real-time heat layer; the map IS the product | High | Google Maps heatmap layer; density = issue concentration; resolution cools the map |
| Community verification chain (3 upvotes within 500m) | Crowdsourced validation builds trust without government involvement; proximity requirement prevents brigading | Medium | Geofenced voting; only nearby residents can verify |
| AI photo categorization (Gemini Vision) | Zero-friction reporting — snap a photo, AI handles the rest; SeeClickFix requires manual category selection | Medium | Gemini 1.5 Flash for real-time classification |
| Mandatory Claim + AI resolution verification | Prevents fraudulent "I fixed it" claims that plague SeeClickFix; before/after photo comparison | High | Gemini Vision compares claim photo to original; trust mechanism |
| Civic Health Score per zone | Quantified neighborhood health (0-100) gives politicians/media a concrete metric; no competitor does this | Medium | Computed from open/resolved ratio, age, severity |
| XP/badge system with dual pools (citizen + repairer) | Research shows gamification increases civic reporting by 27%+; separating pools prevents role confusion | Medium | Points for reports, verifications, resolutions |
| AI complaint letter generation | Turns frustration into formal action; bridges gap between reporting and advocacy | Low | Gemini Pro text generation from issue data |
| Issue aging / SLA breach detection | Visible accountability — overdue badges create social pressure without requiring gov integration | Low | Time-based computation; visual urgency indicators |
| Repairer dashboard with overdue-first sorting | Dedicated UX for fixers (not just reporters); prioritizes what matters | Medium | Role-based view; filtered/sorted issue queue |
| Reopen mechanism (→ Verified, not Reported) | Preserves community verification effort; faster return to repair queue than re-reporting | Low | State machine design; ADR-0002 |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|--------------|-----------------|-------------|
| Anonymous reporting | Privacy concerns; fear of retaliation | Enables spam/abuse; no accountability; impossible to notify on updates; FixMyStreet found 40% resolution rate partly due to low-quality anonymous reports | Pseudonymous profiles (display name ≠ real name); OAuth ensures one-account-per-person |
| Real-time chat / comments section | "Community discussion" sounds engaging | Becomes toxic/spam-filled fast; requires heavy moderation; "Civic CMS" anti-pattern from Code for America | Structured upvote/verify actions only; no free-text comments in v1 |
| Government API integration | "Route directly to the right department" | No reliable municipal APIs exist for most cities; creates dependency on systems you don't control; promises you can't keep | AI complaint letter that citizen sends themselves; display contact info |
| SMS notifications | "Reach people without smartphones" | False assumption about target users; high cost; complex delivery; regulatory burden (TCPA) | Email + PWA push notifications cover 95%+ of users |
| Downvoting / "not an issue" | "Let community filter false reports" | Creates negativity; discourages reporting; power dynamics (wealthy neighborhoods downvote reports from poorer areas) | Only positive verification (upvotes); issues expire naturally via aging |
| Full social network features (profiles, follows, DMs) | "Build community" | Scope explosion; "Civic CMS" anti-pattern; nobody wants another social network | Leaderboard + badges provide social layer without social network overhead |
| Dark mode | "Accessibility" / "modern feel" | Not a differentiator; development time; no impact on civic engagement | Ship without; add in v2 if demanded |
| Bounty system (pay to fix) | "Incentivize repairs" | Legal liability; payment processing complexity; attracts wrong motivations; equity issues | XP/reputation rewards; community recognition |
| Video uploads | "Show the problem better" | Storage costs; bandwidth; processing pipeline; a photo is sufficient evidence | Single high-quality photo + text description |
| Multi-language support | "Serve diverse communities" | i18n complexity; translation maintenance; scope explosion for hackathon | English-only v1; internationalize structure for future |

## Feature Dependencies

```
Authentication (Google OAuth)
├── Report Issue (requires user identity)
│   ├── AI Categorization (requires photo from report)
│   ├── Photo Upload (requires authenticated user)
│   └── Notifications (requires user email)
├── Upvote/Verify (requires user identity + location)
│   └── Community Verification Chain (requires 3 upvotes within 500m)
│       └── Status: Verified (requires verification chain)
│           └── Claim Issue (requires Verified status + repairer role)
│               └── Resolve with AI Verification (requires claim + new photo)
│                   └── Reopen (requires Resolved status)
├── XP System (requires tracked actions from auth'd users)
│   ├── Badges (requires XP thresholds)
│   └── Leaderboard (requires XP data)
└── Admin Dashboard (requires admin role check)

Google Maps API
├── Pin-drop location selection (report creation)
├── Issue markers on map (issue browsing)
├── Heatmap layer (density visualization)
│   └── Civic Health Score (requires heatmap data + zone boundaries)
└── Proximity check for upvotes (geofencing)

Issue Lifecycle (state machine)
├── Reported → Verified (community verification)
├── Verified → In Progress (claim)
├── In Progress → Resolved (AI-verified resolution)
├── Resolved → Verified (reopen)
└── SLA/Aging (time-based on any non-resolved state)

Gemini AI
├── Flash: Photo categorization (report creation)
├── Flash: Resolution verification (resolve flow)
├── Pro: Complaint letter generation (user action)
└── Pro: Admin insights panel (admin dashboard)
```

## MVP Definition

### Launch With (v1)

Core loop: Report → Verify → Claim → Resolve — all on a living heatmap.

1. **Google OAuth login** — gate everything behind auth
2. **Report issue with photo + AI categorization** — the core input
3. **Map with issue pins** — browsable issue list on a map
4. **Heatmap layer** — the differentiator visualization
5. **Community upvote/verification** (3 within 500m → Verified) — trust mechanism
6. **Status lifecycle** (Reported → Verified → In Progress → Resolved) — the state machine
7. **Claim + AI resolution verification** — trust in resolution
8. **Basic XP awards** (report = 10xp, verify = 5xp, resolve = 25xp) — engagement seed
9. **Email notifications on status changes** — retention hook
10. **Civic Health Score per zone** — the "so what" metric

### Add After Validation (v1.x)

11. **Leaderboard** (weekly/all-time, zone-filtered) — social proof
12. **Badge system** (citizen and repairer pools) — achievement layer
13. **AI complaint letter generation** — advocacy tool
14. **Issue aging / SLA breach badges** — accountability pressure
15. **Repairer dashboard** with overdue-first sorting — role-specific UX
16. **Admin dashboard with AI Insights** — management layer
17. **Reopen mechanism** — quality assurance loop
18. **Duplicate detection** (show nearby before submit) — noise reduction

### Future Consideration (v2+)

- PWA with push notifications and offline report drafts
- Multi-city support with city selector
- Public API for data journalists / researchers
- Government department integration (when APIs exist)
- Multi-language support
- Advanced analytics (trend prediction, seasonal patterns)
- Neighborhood watch zones (subscribe to area)
- Integration with local news outlets

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|-----------|-------------------|----------|
| Map with issue pins | 🔴 Critical | Medium | P0 |
| Report issue with photo | 🔴 Critical | Low | P0 |
| Google OAuth | 🔴 Critical | Low | P0 |
| AI photo categorization | 🟠 High | Medium | P0 |
| Heatmap layer | 🟠 High | Medium | P0 |
| Community verification (3 upvotes/500m) | 🟠 High | Medium | P0 |
| Status lifecycle | 🟠 High | Low | P0 |
| Claim + AI resolution verify | 🟠 High | High | P1 |
| Email notifications | 🟠 High | Low | P1 |
| Basic XP system | 🟡 Medium | Low | P1 |
| Civic Health Score | 🟡 Medium | Medium | P1 |
| Leaderboard | 🟡 Medium | Low | P2 |
| Badge system | 🟡 Medium | Medium | P2 |
| AI complaint letter | 🟡 Medium | Low | P2 |
| Issue aging / SLA badges | 🟡 Medium | Low | P2 |
| Repairer dashboard | 🟡 Medium | Medium | P2 |
| Admin dashboard + AI insights | 🟡 Medium | High | P2 |
| Reopen mechanism | 🟢 Low | Low | P2 |
| Duplicate detection | 🟢 Low | Medium | P3 |

**Priority Key:**
- **P0** = Must ship in demo (core loop + differentiator)
- **P1** = Should ship (trust + retention)
- **P2** = Nice to have for demo (depth + polish)
- **P3** = Cut if time-pressed

## Key Insights from Research

### What Makes Civic Platforms Trustworthy
1. **Transparency of process** — visible status changes, not black holes (FixMyStreet's 40% resolution rate frustrated users because they couldn't see what happened)
2. **Proximity-based verification** — only locals can validate (prevents coordinated manipulation)
3. **AI verification of resolution** — before/after photo comparison prevents gaming
4. **Accountability without bureaucracy** — XP reputation creates social accountability

### Map UX Patterns That Work
1. **Cluster markers at zoom levels** — prevents overwhelming pin density
2. **Heatmap at city-wide zoom, pins at street zoom** — progressive disclosure
3. **Location auto-detect + manual adjust** — speed + precision
4. **Show existing nearby issues before submit** — reduces duplicates

### Gamification That Works in Civic Context
1. **Points tied to real civic outcomes** (not arbitrary actions) — report confirmed = value created
2. **Dual reward pools** (citizen vs repairer) — prevents unfair comparison
3. **Weekly resets on leaderboard** — new users can compete; prevents permanent hierarchies
4. **Badges for milestones, not streaks** — civic engagement isn't daily; streaks punish real life
5. **Research shows 27% increase in report submission** with points-based systems (Accenture 2024)

### AI Patterns for Civic Platforms
1. **Confidence thresholds** — auto-categorize above 0.8, suggest below; never silently miscategorize
2. **Human-in-the-loop for moderation** — AI flags, humans decide on edge cases
3. **Transparent AI decisions** — show "AI suggests: Pothole (92% confidence)" not just "Pothole"
4. **Resolution verification as comparison** — is the after-photo meaningfully different from before?

## Sources

1. **FixMyStreet** (mysociety.org) — Open source map-based reporting platform; established the category; 2M+ reports over 10 years; 40% resolution rate; deployed in 40+ countries
2. **SeeClickFix / CivicPlus 311 CRM** — Commercial civic platform; "4 pillars: Request Management, Work Management, Engagement, Data Analysis"; now enterprise SaaS for municipalities
3. **Code for America: Civic Tech Patterns** (github.com/codeforamerica/civic-tech-patterns) — Design patterns and anti-patterns catalog; "Games that aren't actually games", "Civic CMS", "It Alerts You" pattern
4. **MIT GOV/LAB** — "Don't Build It" guide for civic tech practitioners; sustainability is the #1 failure mode
5. **Harvard Ash Center** — "Transparency is insufficient"; civic tech fails when it ignores power and collective action
6. **Springer (2021)** — "Gamification-less: may gamification really foster civic participation?" — controlled experiment showing gamified civic app generates better UX and engagement
7. **Accenture (2024)** — Points-based civic systems increase report submission by 27%; residents 2x more likely to report with gamification
8. **IJERT (2026)** — "Smart Civic Issue Reporting System with Hybrid AI Classification and Geospatial Analytics" — validates AI categorization approach for civic issues
9. **IJERT (2026)** — "LLM-Driven Semantic Understanding and Automatic Categorization of Public Issue Reports in Smart Cities" — confirms LLM-based categorization viability
10. **Société Numérique (France, 2019)** — Analysis of urban problem reporting apps; fragmentation of platforms is a key failure; resolution rate and processing time are critical UX metrics
11. **ACM Interactions (2024)** — "What Does 'Failure' Mean in Civic Tech?" — discontinuation and sustainability analysis
12. **ESRI** — "Civic Engagement Apps Fall into Seven Categories" — taxonomy: Public Reporting, Citizen as Sensor, Volunteerism
