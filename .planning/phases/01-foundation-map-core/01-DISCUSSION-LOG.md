# Phase 1: Foundation + Map Core - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-27
**Phase:** 1-Foundation + Map Core
**Areas discussed:** Landing experience, Auth role bootstrap, Demo city + seed richness, Heatmap color story, Filter chip behavior, WebGL2 fallback UX

---

## Landing experience

| Option | Description | Selected |
|--------|-------------|----------|
| Public map, sign-in to act | Full-screen live heatmap for everyone; actions trigger sign-in. Best for "map is the product" story. | ✓ |
| Auth-gated home, map behind login | First visit = /login. Simpler middleware but delays heatmap "wow" moment. | |
| Public map with floating "Sign in" CTA | Persistent top-right Google sign-in button. No redirect, no wall. | |

**User's choice:** Public map, sign-in to act.
**Notes:** The "wow" moment matters for the 60-90s demo; an OAuth round-trip before the heatmap is risky.

### Follow-up: Auth flow for actions

| Option | Description | Selected |
|--------|-------------|----------|
| Inline button morph | "Sign in to verify" → NextAuth → original action. Requires deferred-intent plumbing. | ✓ |
| Full redirect to /login | Heavier UX, simpler implementation. | |
| Sign-in dialog (modal) | shadcn Dialog, no navigation, no lost context. | |

**User's choice:** Inline button morph.

### Follow-up: Auth UI delta

| Option | Description | Selected |
|--------|-------------|----------|
| Just the "Report" CTA appears | Single primary CTA for logged-in users. Logged-out users see the morph. | |
| Full user menu (avatar + role chip) | Avatar + name in top-right, dropdown menu. | ✓ |
| Minimal — only session-detectable affordances | No avatar, no user menu. | |

**User's choice:** Full user menu (avatar + role chip).

### Follow-up: Minimum user menu contents

| Option | Description | Selected |
|--------|-------------|----------|
| Avatar + sign out | Lean; no role-specific items in Phase 1. | |
| Avatar + XP chip + sign out | Adds gamification flavor early (XP = 0 placeholder). | |
| Avatar + role chip + sign out | Future-proofs the UI even though all users are Citizen in Phase 1. | ✓ |

**User's choice:** Avatar + role chip + sign out.

### Follow-up: First-time sign-in UX

| Option | Description | Selected |
|--------|-------------|----------|
| Drop on the map | No interstitial. The map IS the welcome. | ✓ |
| Welcome card with map preview | One-time "Welcome to Amend" card. | |
| Guided tour overlay | 3-step overlay. Significant Phase 1 scope. | |

**User's choice:** Drop on the map.

---

## Auth role bootstrap

| Option | Description | Selected |
|--------|-------------|----------|
| All users start as Citizen; promote by email match | Schema has `role` enum; seed script promotes hardcoded emails. | ✓ |
| First signed-in user auto-becomes Admin | Race condition risk; no email list to maintain. | |
| No role concept yet; ship only Citizen | Skip `role` field. Cleanest but contradicts the role chip already chosen. | |

**User's choice:** All users start as Citizen; promote by email match.

### Follow-up: Role chip behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Informational only | Read-only chip. Becomes interactive in later phases. | ✓ |
| Chip links to future dashboard placeholders | Scaffolds future nav with placeholder routes. | |
| Chip shows role-specific map affordances | Phase 1 ships role-aware UI even though features come later. | |

**User's choice:** Informational only.

---

## Demo city + seed richness

| Option | Description | Selected |
|--------|-------------|----------|
| Mumbai | Project already references IST. Real neighborhoods, recognizable landmarks. | ✓ |
| San Francisco | Generic US city; more universally familiar. | |
| Generic / no specific city | Avoids cultural bias; heatmap looks fake. | |

**User's choice:** Mumbai.

### Follow-up: Seed richness

| Option | Description | Selected |
|--------|-------------|----------|
| Rich seed: 30-50 issues | Mixed status, time spread, neighborhood variety. | ✓ |
| Lean seed: 10-15 issues | Quick to seed; heatmap looks sparse. | |
| Demo seed: 100+ issues | Heavy to seed; requires pagination research. | |

**User's choice:** Rich seed: 30-50 issues.

### Follow-up: Seed user mix

| Option | Description | Selected |
|--------|-------------|----------|
| 3-5 users per role | 5 Citizens, 3 Repairers, 1 Admin. | ✓ |
| Minimal: 1 user per role | Bare minimum. | |
| Many: 20+ users | Convincing leaderboard for Phase 4. | |

**User's choice:** 3-5 users per role.

### Follow-up: Seed issue photos

| Option | Description | Selected |
|--------|-------------|----------|
| Stock JPEGs in Supabase Storage | Real photos = realistic pin thumbnails. | ✓ |
| No photos on seed issues | Pin info windows look empty. | |
| Generate placeholder SVG tiles per category | No real photos but pin info windows aren't empty. | |

**User's choice:** Stock JPEGs in Supabase Storage.

---

## Heatmap color story

| Option | Description | Selected |
|--------|-------------|----------|
| Single-hue intensity (one committed color) | Matches DESIGN.md "Committed" rule strictly. | ✓ |
| Civic-health gradient (red→yellow→green) | Familiar; slightly violates the rule. | |
| Two-color gradient | Distinctive; UI accent remains the committed color. | |

**User's choice:** Single-hue intensity.

### Follow-up: Hue choice

| Option | Description | Selected |
|--------|-------------|----------|
| Amber | Warm, action-oriented. Pairs well with off-white. | ✓ |
| Deep red | Most "civic alarm" feel; can feel aggressive. | |
| Electric blue | Cleaner, more "civic tech". | |
| Lime / electric green | "Growth" vibe; doesn't intuitively mean "issue density". | |

**User's choice:** Amber.

### Follow-up: Intensity curve

| Option | Description | Selected |
|--------|-------------|----------|
| Subtle buildup, dramatic peak | Non-linear. Low density understated, high density full saturation. | ✓ |
| High contrast from low density | Heatmap dominates the map view. | |
| Linear / uniform ramp | Predictable, less punchy. | |

**User's choice:** Subtle buildup, dramatic peak.

### Follow-up: Heatmap vs pins — progressive disclosure

| Option | Description | Selected |
|--------|-------------|----------|
| Progressive disclosure | City zoom = heatmap, street zoom = pins. | ✓ |
| Both visible at all zoom levels | More information density, visually busy. | |
| Toggle in the UI to switch views | Adds a control and requires user choice. | |

**User's choice:** Progressive disclosure.

---

## Filter chip behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Multi-select chips, "All" by default | Any subset; URL state for shareability. | ✓ |
| Single-select with "All" chip | One category at a time. | |
| Toggle chips, no "All" option | Hardest to communicate. | |

**User's choice:** Multi-select chips, "All" by default.

### Follow-up: Category list

| Option | Description | Selected |
|--------|-------------|----------|
| 6 categories, Mumbai-tuned | Pothole, Streetlight, Garbage, Water Leakage, Illegal Dumping, Damaged Signage. | ✓ |
| 4 broad categories | Roads, Lighting, Waste, Water. | |
| 8+ categories | Richer filter, more visual clutter. | |

**User's choice:** 6 categories, Mumbai-tuned.

### Follow-up: Chip layout

| Option | Description | Selected |
|--------|-------------|----------|
| Top horizontal scrollable row | Pinned below the top; scrolls on mobile. | ✓ |
| Bottom sheet (mobile-first) | Collapsed by default; expands on tap. | |
| Floating dropdown | Cleanest map view, hides filter state. | |

**User's choice:** Top horizontal scrollable row.

### Follow-up: Empty filter state

| Option | Description | Selected |
|--------|-------------|----------|
| Empty map + small inline message | "No issues match these filters" + "Clear filters" button. | ✓ |
| Modal dialog with suggestions | More attention-grabbing, more friction. | |
| Toast notification | Easy to miss. | |

**User's choice:** Empty map + small inline message.

---

## WebGL2 fallback UX

| Option | Description | Selected |
|--------|-------------|----------|
| ScatterplotLayer fallback | Amber dots per issue, opacity = density. | ✓ |
| Banner + pins only (no density overlay) | Non-blocking banner + pins only. | |
| Hard block to "unsupported browser" page | Cleanest messaging, worst UX. | |

**User's choice:** ScatterplotLayer fallback.

### Follow-up: Visual cue for fallback

| Option | Description | Selected |
|--------|-------------|----------|
| No cue — seamless fallback | Lowest friction; matches "action first" principle. | ✓ |
| Subtle "Simplified view" badge | Honest about the limitation. | |
| One-time dismissable banner | Doesn't repeat. | |

**User's choice:** No cue — seamless fallback.

---

## the agent's Discretion

- Exact amber shade (Tailwind amber scale) — recommended `#F59E0B`, alternatives `#FB923C` (orange-amber) or `#EAB308` (yellow-amber).
- Heatmap `radiusPixels`, `intensity`, `threshold` tuning for deck.gl `HeatmapLayer`.
- Role chip component choice (shadcn `Badge` vs custom pill).
- Filter chip default scroll position.
- Map idle behavior (no auto-pan to user location in Phase 1).
- WebGL2 detection library (`webgl-detect` vs inline `canvas.getContext('webgl2')` check).

## Deferred Ideas

None — discussion stayed within phase scope. All adjacent capabilities (Report flow, AI, Verify chain, Claim/Resolve, XP/badges, Leaderboard, Dashboards, Notifications, Polish/Deploy) were recognized as future-phase work and not proposed for Phase 1.
