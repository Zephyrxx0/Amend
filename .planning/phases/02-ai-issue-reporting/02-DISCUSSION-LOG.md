# Phase 2: AI + Issue Reporting - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-29
**Phase:** 2-AI + Issue Reporting
**Areas discussed:** Report flow surface, AI processing UX, Duplicate awareness UX, Photo + location capture

---

## Report Flow Surface

| Option | Description | Selected |
|--------|-------------|----------|
| Bottom sheet | Slides up from bottom, covering ~50-70% of screen. Map remains partially visible. shadcn Sheet/drawer patterns. | ✓ |
| Full-page overlay | New page/route slides over map entirely. Clean separation but hides the map. | |
| Inline panel | Panel on left/right (desktop) with bottom sheet variant on mobile. Responsive split. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Fixed FAB + multi-step sheet | FAB (amber, bottom-right/bottom-center) opens bottom sheet with 2-3 steps. Always visible for logged-in users. | ✓ |
| Top bar button + single-page sheet | Button near filter chips. All inputs in one scrollable page. | |
| Contextual pin-drop trigger | Long-press map drops a pin, then sheet opens at that location. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Discard with confirmation + pin on map | Dismiss shows "Discard report?" confirmation. On submit: sheet closes, map auto-pans to pin, pin animates in (scale-up + amber pulse). | ✓ |
| Silent discard + success screen | No confirmation on dismiss. After submit, separate success screen. | |
| Auto-save draft + pin with toast | Draft saved to sessionStorage. Pin appears, small toast confirms. | |

| Option | Description | Selected |
|--------|-------------|----------|
| 3 visible steps with progress dots | Photo → Review → Confirm. Progress dots with labels. Active step filled amber. Can go back, can't skip ahead. | ✓ |
| 2 steps: Photo + Review/Confirm combined | Step 1: Photo. Step 2: Review + Confirm on one screen. | |
| 4 steps: Photo → Location → Review → Confirm | Separate location step with mini-map. | |

**Notes:** Bottom sheet keeps the map involved. FAB matches the action-first CTA pattern from Phase 1 (D-01). The 3-step flow mirrors the natural progression: capture → verify AI → confirm.

---

## AI Processing UX

| Option | Description | Selected |
|--------|-------------|----------|
| Photo preview + scanning animation | Photo fills sheet with amber scanning overlay. Below photo, skeleton placeholders pulse for fields. Map visible above. | ✓ |
| Plain spinner with "Analyzing..." | Simple spinner + text. | |
| Optimistic pre-fill from client heuristic | Show photo immediately in Review with placeholder text. AI results stream in and replace. | |

| Option | Description | Selected |
|--------|-------------|----------|
| All fields editable + quiet retry on failure | Category, severity, description all editable. On failure: fields default empty/"Unknown", no error message. Graceful degradation. | ✓ |
| Category/severity editable + retry button | Category/severity are dropdowns, description read-only. Failure shows retry button + warning. | |
| Nothing editable + AI failure blocks | Only Confirm/Cancel. AI results final. Failure blocks flow. | |

| Option | Description | Selected |
|--------|-------------|----------|
| One-line summary + skip button | Gemini generates short one-line description. "Skip AI & fill manually" link after 2s. | ✓ |
| Multi-sentence description, no skip | Detailed description. No skip option. | |
| No AI description, only category + severity | Gemini only returns category and severity. Description always manual. | |

| Option | Description | Selected |
|--------|-------------|----------|
| 3 levels: Low/Medium/High, photo above fields | Severity 1-3. Review: small photo thumbnail (~120px) top-left, fields vertically below. | ✓ |
| 5 levels: Very Low → Critical, photo background | More granular. Photo as hero image with overlaid fields. | |
| 3 levels + urgency tag, collapsible photo | Low/Med/High + auto-generated "urgency tag". Photo in collapsible section. | |

**Notes:** The scanning animation makes the wait feel active. Graceful AI failure is key — the flow must never break. The skip button respects impatient users while keeping AI fast for everyone else.

---

## Duplicate Awareness UX

| Option | Description | Selected |
|--------|-------------|----------|
| Confirm step — warning before submit | Check nearby issues after AI and user edits. Advisory nudge, not early gate. | ✓ |
| After photo capture — before AI runs | Early check saves API call. Warns before AI investment. | |
| Both places — early hint + final warning | Subtle hint on Photo step, full list on Confirm. Two-stage nudge. | |

| Option | Description | Selected |
|--------|-------------|----------|
| 100m radius, pins on map + list in sheet | 100m check. Existing pins highlight on map. Compact list in sheet with category + title + relative time. | ✓ |
| 50m radius, list only in sheet | Stricter radius, fewer false positives. List only. | |
| 250m radius, overlay on map only | Wider radius. Map highlights only, no sheet list. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Always allow submit, show all categories | Submit never blocked. Show all nearby categories, sort same-category first. Advisory text: "3 issues nearby (1 same category). Still report yours?" | ✓ |
| Block submit if same-category nearby | Only same-category. Stronger warning, disabled submit button, "Report anyway" bypass. | |
| Show nearby without filtering, dismissible banner | No category filtering. Simple dismissible banner. One-tap dismiss. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Temporary pulse rings on existing pins | Existing pins within 100m get amber pulse ring (2s anim), then fade. Pins remain slightly larger with subtle glow. Tapping opens info window. | ✓ |
| Existing pins stay as-is | No visual change. User relies on sheet list only. | |
| Draw 100m radius circle on map | Translucent amber circle. Pins inside glow. Fades after 3s. | |

**Notes:** The Confirm step placement respects the user's investment in the flow — they've already taken a photo and seen AI results. The 100m radius is wide enough to catch true duplicates without flooding the list. Pulse rings keep the map involved and draw attention spatially.

---

## Photo + Location Capture

| Option | Description | Selected |
|--------|-------------|----------|
| Camera first + gallery fallback, compress before upload | Camera viewfinder fills ~70% of sheet. "Choose from gallery" button below. Native camera on mobile, file picker on desktop. Compression runs immediately. | ✓ |
| Gallery picker only | No camera. User always picks from library. | |
| Camera only on mobile, file picker on desktop | Platform-adaptive: full camera on mobile, drag-and-drop on desktop. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-detect on sheet open + map pin visible above | Immediate geolocation request. Pin on map above sheet. Draggable. Reverse-geocoded label. Part of Step 1. | ✓ |
| Separate location step | Photo Step 1, Location Step 2, Review Step 3. Mini-map in sheet. | |
| Auto-detect only, no manual adjustment | Geolocation only. No drag. Default to map center if denied. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Default to current map center + neighborhood label | On denial: pin at current map center. Reverse-geocoded neighborhood label (e.g., "Bandra West") via Google Maps Geocoding API. Falls back to "Mumbai". | ✓ |
| Default to Mumbai center + no label | Always Mumbai center (19.076, 72.877). No address label. | |
| "Enable location" prompt, don't proceed | Prompt re-triggers browser permission. Can't proceed without grant. | |

| Option | Description | Selected |
|--------|-------------|----------|
| Target <500KB JPEG, preview replaces viewfinder | browser-image-compression targets ~500KB, max 1920px. After capture, compressed preview replaces viewfinder. "Retake" button below. Compression shows "Optimizing..." overlay (~1s). Blob held in memory, uploaded on Confirm. | ✓ |
| Target <1MB, original shown in viewfinder | More generous. Compression during AI call. | |
| No client compression, server-side sharp only | Upload raw, compress server-side. | |

**Notes:** Camera-first makes the flow feel immediate — snap and go. Geolocation auto-detect with manual drag gives both speed and precision. Client-side compression before upload is REQUIRED (REPT-06) and prevents slow uploads on mobile.

---

## the agent's Discretion

- Exact FAB position (bottom-right vs bottom-center on mobile)
- Bottom sheet snap points per step (Photo step taller, Review/Confirm shorter)
- Scanning animation implementation (CSS keyframes, canvas, or shader)
- "Skip AI" link exact copy and placement
- Reverse geocoding debounce interval
- Compression quality vs size tradeoff (0.7-0.8 range)
- Whether FAB hides during sheet presentation

## Deferred Ideas

None — discussion stayed within phase scope.
