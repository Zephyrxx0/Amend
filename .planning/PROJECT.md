# Amend

## Current Milestone: v2.0 CleanAir & Clear Streets

**Goal:** Fuse satellite fire data (NASA FIRMS), live sensor readings (Google Air Quality API), and citizen reports into a single intelligence layer to compute a Pollution Severity Score and direct municipal resources.

**Target features:**
- NASA FIRMS satellite fire detection integration
- Google Air Quality API (real-time AQI, 96h forecasts, heatmap tiles)
- Pollution Severity Score (PSS) and municipal alert triggers
- Desktop-first Municipal Operations Dashboard (split-pane layout)
- Enhanced AI integration (Zone Risk Summary, 24h Forecast Narrative, Deployment Recommendations)

## What This Is

A hyperlocal civic issue tracker where citizens report problems with photos, AI categorizes and verifies them, the community upvotes to validate, and repairers resolve them — all surfaced through a living city heatmap showing civic health in real time.

## Core Value

The living city heatmap that visually reflects civic health — every report heats the map, every resolution cools it. The map IS the product.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Google OAuth login
- [ ] Report issue with photo + AI categorization (Gemini Vision)
- [ ] Live heatmap with issue pins and density overlay
- [ ] Community verification chain (3 upvotes within 500m → Verified)
- [ ] Status lifecycle: Reported → Verified → In Progress → Resolved
- [ ] Mandatory Claim before Resolve with AI photo verification
- [ ] Reopen resolved issues (back to Verified)
- [ ] Issue aging / SLA breach detection (overdue badge)
- [ ] AI complaint letter generation (Gemini)
- [ ] XP system + badges (citizen and repairer pools)
- [ ] Leaderboard (weekly/all-time, zone-filtered)
- [ ] Repairer dashboard with overdue-first sorting
- [ ] Status change email notifications (Resend)
- [ ] Civic Health Score per zone (0-100, color-coded)
- [ ] Admin dashboard with AI Insights panel
- [ ] Deployed on Vercel

### Out of Scope

- Real government API integration — no municipal APIs available for hackathon
- SMS notifications — email sufficient for demo
- Native mobile app — web-first, PWA stretch goal only
- Multi-city / multi-language — single city demo scope
- Complex RBAC middleware — role stored in user profile, simple checks
- Image compression / CDN — direct Supabase storage sufficient
- Offline mode — connected-only for hackathon
- Dark mode — not a differentiator
- Real-time chat — high complexity, not core
- Video posts — storage/bandwidth overhead

## Context

- **Hackathon:** Vibe2Ship — ~5 days async, judges see 60-90s demo
- **Domain:** Civic tech, hyperlocal community platform
- **Users:** Citizens (report/upvote), Repairers (claim/resolve), Admins (manage/insights)
- **AI requirement:** Gemini integration is mandated by hackathon rules
- **Google Maps:** Required for heatmap visualization (core differentiator)
- **ADR-0001:** Mandatory Claim + AI-verified Resolve prevents fraudulent resolutions
- **ADR-0002:** Reopen to Verified (not Reported) preserves community verification history

## Constraints

- **Timeline**: ~5 days hackathon — Day 5 is polish only, no new features
- **Tech stack**: Next.js 14 (App Router), TypeScript, Tailwind + shadcn/ui, Prisma, PostgreSQL (Supabase)
- **AI**: Gemini 1.5 Flash (vision/categorization), Gemini 1.5 Pro (letters/insights)
- **Maps**: Google Maps JS API with heatmap layer, @vis.gl/react-google-maps
- **Auth**: NextAuth.js with Google Provider
- **Storage**: Supabase Storage for photos
- **Email**: Resend for transactional notifications
- **Deploy**: Vercel (free tier)
- **Avoid**: Redux/Zustand (use React state + SWR), Docker, raw SQL

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Mandatory Claim + AI photo verify for Resolve | Prevents fraudulent resolutions, builds trust in heatmap data | — Pending |
| Reopen → Verified (not Reported) | Preserves community verification, gets issue back in repair queue faster | — Pending |
| 3 upvotes within 500m for verification | Prevents spam, ensures local relevance, builds data trust | — Pending |
| Civic Health Score computed not stored | Zones derive from issue data, no stale state | — Pending |
| Gemini Flash for categorization, Pro for text generation | Flash is fast/cheap for vision, Pro has better reasoning for letters | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-06-25 after initialization*
