---
phase: 1
slug: foundation-map-core
status: approved
shadcn_initialized: false
preset: none
created: 2026-06-29
approved: 2026-06-29
---

# Phase 1 — UI Design Contract

> Visual and interaction contract for frontend phases. Generated for Phase 1 (Foundation + Map Core). Pre-populated from `01-CONTEXT.md` (22 locked decisions) and `01-RESEARCH.md` (stack).

---

## Design System

| Property | Value |
|----------|-------|
| Tool | shadcn/ui (latest, copy-paste components) — **not yet initialized, will run `npx shadcn init` in Wave 0 of execution** |
| Preset | none — use shadcn defaults (`default` style, `neutral` base color) and override with amber accent via `tailwind.config.ts` |
| Component library | Radix (managed by shadcn — do not install `@radix-ui/*` directly) |
| Icon library | lucide-react (latest, tree-shakeable) — default for shadcn/ui |
| Font | **Inter (variable, all weights)** via `next/font/google` — body + display share the same family, weight contrast (400 / 500 / 600 / 700) carries hierarchy. Rationale: "action first" + "flat and direct" + the map is the product — chrome stays quiet. The "Editorial script + heavy bold sans" character from DESIGN.md is reserved for a future marketing/landing surface, not the map UI. |

### Pre-Populated From

| Source | Decisions Used |
|--------|---------------|
| `01-CONTEXT.md` | 22 locked decisions: amber committed color, near-white background, top horizontal chip row, full-screen map, user menu (avatar + role chip + sign out), 6 categories, etc. |
| `01-RESEARCH.md` | Stack: Next.js 14.2.25, Tailwind 3.4, shadcn/ui, lucide-react, @vis.gl/react-google-maps, deck.gl 9.3.0 |
| `PRODUCT.md` | Anti-references: no nested cards, no gradients, no bureaucratic chrome. Action first. The map is the product. |
| `DESIGN.md` | "Committed" color rule (30-60% of surface in one saturated color), flat layouts, choreographed motion. |
| `REQUIREMENTS.md` | MAP-03 pin colors (orange Reported, blue Verified, green Resolved, red Overdue) — interpreted as "amber-family" Reported to align with the committed color (see Color section). |

---

## Spacing Scale

Declared values (multiples of 4). Phase 1's chrome is intentionally sparse so the spacing scale is used defensively.

| Token | Value | Usage in Phase 1 |
|-------|-------|------------------|
| xs | 4px | Icon-to-label gap inside chips and buttons |
| sm | 8px | Compact padding inside chip rows, button-to-button gap |
| md | 16px | Default padding inside popovers, info windows, dialog content |
| lg | 24px | Section padding inside user menu, info window sections |
| xl | 32px | Layout gap between filter chip row and map (top offset) |
| 2xl | 48px | Reserved — no use in Phase 1 |
| 3xl | 64px | Reserved — no use in Phase 1 |

**Touch targets:** All interactive elements (chips, buttons, menu items, pin tap targets) have a **minimum 44×44 px** tap area per Apple HIG, even when the visual element is smaller. Achieved with `min-h-11 min-w-11` or `p-2` padding around 24px icons.

**Map chrome layout (the only layout that matters in Phase 1):**
- Filter chip row: `top-4 left-4 right-4` (16px margin on all sides)
- User menu trigger: `top-4 right-4` (sits to the right of the chip row's right edge, or above it on narrow screens)
- Chip row height: `h-11` (44px touch target); chip label is centered vertically with `px-3 py-1.5`
- Mobile (< 640px): chip row scrolls horizontally with `overflow-x-auto`, snaps left-aligned

---

## Typography

Three sizes, two weights. Size contrast carries hierarchy; weight is reserved for emphasis (Body 400 + Heading 600). The Display role is deferred to a later phase when it's actually needed (e.g., hero text on a marketing page, or a large numeric in a dashboard).

| Role | Size | Weight | Line Height | Tailwind Class | Usage in Phase 1 |
|------|------|--------|-------------|----------------|------------------|
| Body | 14px | 400 | 1.5 | `text-sm font-normal leading-normal` | Button labels, info window body, popover descriptions, dialog content |
| Label | 12px | 400 | 1.4 | `text-xs font-normal leading-tight` | Filter chip labels, role chip, user menu items, category badges |
| Heading | 16px | 600 | 1.3 | `text-base font-semibold leading-snug` | Info window title, dialog title, popover header |

**Anti-pattern guardrails:**
- No font sizes between the declared steps. No 13px, 15px, 18px.
- No more than 2 weights total across the entire UI (400 + 600). Anything that looks like a "label" gets a smaller size, not a heavier weight.
- No `italic` style. No `underline` (use color contrast + chip background for emphasis).

---

## Color

**The Committed rule (from DESIGN.md): one saturated color carries 30-60% of the surface. In Phase 1, that color is amber `#F59E0B` and it shows up on the heatmap, the active filter chip, the primary CTA, the focus ring, and the Reported status pin.**

### Surface palette (60/30/10)

| Role | Value | Tailwind Class | Usage |
|------|-------|----------------|-------|
| Dominant (60%) | `#FAFAF9` | `bg-stone-50` | Page background (behind the map — visible during the brief moment before tiles load) |
| Secondary (30%) | `#FFFFFF` | `bg-white` | Filter chip row surface, user menu popover, info windows, dialog/sheet content |
| Accent (10%) | `#F59E0B` | `bg-amber-500` / `text-amber-500` / `border-amber-500` | **Reserved for: heatmap intensity · active filter chip background · primary CTA (Report issue) · Reported status pin · focus ring (2px amber outline on keyboard focus)** |
| Destructive | `#DC2626` | `bg-red-600` / `text-red-600` | Destructive actions only (Sign out button hover state, future resolve/reject actions) |

### Status pin colors (semantic, not part of 60/30/10)

Per REQUIREMENTS.md MAP-03, but reinterpreted to align with the committed color: Reported uses **amber** (same as the heatmap, distinguishable by point-vs-area shape), the others are clearly different.

| Status | Pin Color | Tailwind Class | Distinguishing Factor |
|--------|-----------|----------------|------------------------|
| Reported | `#F59E0B` (amber-500) | `bg-amber-500` | Point (pin) vs area (heatmap) — same hue, different geometry |
| Verified | `#2563EB` (blue-600) | `bg-blue-600` | Cool blue, clearly distinct from amber |
| Resolved | `#16A34A` (green-600) | `bg-green-600` | Saturated green, "done" semantic |
| Overdue | `#DC2626` (red-600) | `bg-red-600` | Red, "alarm" semantic |

**Anti-pattern guardrail:** No status pin uses a gradient. Each is a solid circle (8-12px diameter) with a 1px white border for visibility against the amber heatmap.

### Focus ring

All interactive elements (chips, buttons, menu items, pins): `focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2`. The offset is `bg-white` so the ring is visible on both the map and white popovers.

### Text on accent

`#F59E0B` (amber-500) is too light for body text on white. Rules:
- Text on amber background: use `#FFFFFF` (e.g., "Report issue" button label)
- Amber text on white: use `#B45309` (amber-700) for readable contrast (e.g., amber link/hover state)
- Body text: `#0A0A0A` (stone-950) for AAA contrast on white
- Secondary text (descriptions, captions): `#57534E` (stone-600)

---

## Copywriting Contract

Every piece of user-facing text in Phase 1. The planner and executor MUST use these exact strings.

| Element | Copy |
|---------|------|
| Primary CTA (logged in) | "Report issue" |
| Sign-in morph (logged out, primary action) | "Sign in to report" |
| Sign-in morph (logged out, future Verify) | "Sign in to verify" |
| Sign-in menu item | "Sign in with Google" |
| User menu · sign out | "Sign out" |
| Sign out confirmation dialog title | "Sign out of Amend?" |
| Sign out confirmation body | "You can sign back in anytime with your Google account." |
| Sign out confirm button | "Sign out" |
| Sign out cancel button | "Stay signed in" |
| Filter chip labels (6) | "Pothole" · "Streetlight" · "Garbage" · "Water Leakage" · "Illegal Dumping" · "Damaged Signage" |
| Filter empty state heading | "No issues match these filters" |
| Filter empty state body | "Try selecting different categories or zoom out to see the whole city." |
| Filter empty state action | "Clear filters" |
| Map loading state (first paint) | "Loading map..." |
| Map error state | "Couldn't load the map. Check your connection and refresh." |
| Sign-in error state | "Sign-in failed. Try again or use a different Google account." |
| Role chip · Citizen | "Citizen" |
| Role chip · Repairer | "Repairer" |
| Role chip · Admin | "Admin" |
| Pin info window · reported timestamp | `Reported {n} days ago` (use `date-fns/formatDistanceToNow`) |
| Pin info window · verified timestamp | `Verified {n} days ago` |
| Pin info window · resolved timestamp | `Resolved {n} days ago` |
| Pin info window · overdue badge | "Overdue" |
| Toast · success | Reserved for future phases. None in Phase 1. |
| Toast · error | "{Error description}. {Next step}." (e.g., "Couldn't load the heatmap. Refresh the page.") |

**Anti-pattern guardrails:**
- No exclamation marks in UI text. No "Hey!", "Oops!", "Whoops!".
- No emoji in body text (per developer policy). UI icons only.
- No "Please" in empty states or error messages (sounds apologetic). Direct copy: "Try X" not "Please try X".
- No all-caps body text. Use sentence case. Display caps only for the (unused) 24px display size.
- Truncation: long descriptions truncated with `…` (single Unicode ellipsis character), max 2 lines (`line-clamp-2`).

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | Button, Card, Dialog, Badge, Toast, Sheet, ToggleGroup, DropdownMenu, Avatar, Popover, Tooltip | not required |
| Third-party | **none** | n/a — no third-party blocks declared |

**Phase 1 component inventory** (shadcn official only, installed via `npx shadcn add <name>`):
- `Button` — primary CTA, sign-in/out buttons, dialog actions
- `Badge` — role chip, status badges in info windows
- `ToggleGroup` — filter chip row (multi-select)
- `DropdownMenu` — user menu popover
- `Dialog` — sign out confirmation
- `Toast` — future use; component installed but no Phase 1 consumer
- `Avatar` — user menu trigger (Google profile image with fallback initials)
- `Card` — reserved for info windows if needed; or use plain divs (Phase 1 chrome is flat, no card chrome)
- `Popover` — reserved for future filter popover; not used in Phase 1
- `Tooltip` — reserved for future icon button tooltips; not used in Phase 1
- `Sheet` — reserved for mobile bottom sheet; not used in Phase 1 (chip row scrolls horizontally on mobile)

**Registry safety note:** No third-party blocks means no `npx shadcn view --registry <url>` runs needed. The shadcn init flow in Wave 0 will use the default config (`components.json` with `"style": "default"`, `"baseColor": "neutral"`, `"cssVariables": true`); the planner overrides `baseColor: neutral` → `baseColor: amber` via `tailwind.config.ts` color extension to keep the committed color rule.

---

## Motion

DESIGN.md says "Choreographed" but Phase 1's map-first UX means motion is **deliberately restrained**. The map owns the screen real estate; chrome motion is functional, not decorative.

| Trigger | Motion | Duration | Easing |
|---------|--------|----------|--------|
| Chip hover (mouse over) | Background opacity 0 → 50% (amber-500 at 50% on stone-50) | 150ms | ease-out |
| Chip active (selected) | Instant — no transition. The chip is now part of the data state. | 0ms | — |
| Button hover | Background opacity 0 → 90% | 150ms | ease-out |
| User menu popover open | Opacity 0 → 1, scale 0.95 → 1.0, translate-y -2px → 0 | 100ms | ease-out |
| User menu popover close | Reverse of open | 80ms | ease-in |
| Dialog open | Opacity 0 → 1, scale 0.95 → 1.0 | 150ms | ease-out |
| Dialog close | Reverse of open | 100ms | ease-in |
| Toast enter | translate-x-full → 0, opacity 0 → 1 | 200ms | ease-out |
| Toast exit | Reverse | 150ms | ease-in |
| Focus ring | opacity 0 → 1 | 100ms | ease-out |
| Filter chip row scroll-snap | `scroll-snap-type: x mandatory` on the row container, `scroll-snap-align: start` on each chip | instant | — |
| Map zoom/pan | Handled by deck.gl/Google Maps; no app-level motion. | (vendor default) | — |
| Heatmap data update | Weight interpolation between old and new value | 300ms | ease-in-out |
| Page entrance | None. Drop on map per D-05. No fade-in, no slide-in. | — | — |

**Anti-pattern guardrails:**
- No parallax. No bouncing. No spring physics. No `transition-all` (always specify the property).
- No animation that runs longer than 200ms for chrome (the 300ms heatmap interpolation is the only exception, and only because data has changed).
- No motion that depends on user scroll position.
- `prefers-reduced-motion: reduce` honored — all transitions collapse to `0ms` (the `motion-reduce:transition-none` Tailwind variant).

---

## Layout

### Desktop (≥ 1024px)

```
┌────────────────────────────────────────────────────────────────┐
│  [Map fills viewport]                                          │
│                                                                │
│  ┌──────────────────────────────────────────┐  ┌────────────┐  │
│  │ [Pothole] [Streetlight] [Garbage] ...  │  │ [Avatar ▼] │  │  ← top: 16px, horizontal gap: 16px
│  └──────────────────────────────────────────┘  └────────────┘  │
│                                                                │
│                                                                │
│                                                                │
│                                  ┌─────────────┐               │
│                                  │ Pin info    │               │  ← info window: appears on pin click, anchored to pin
│                                  │ window      │               │
│                                  └─────────────┘               │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

- Filter chip row: `position: fixed; top: 16px; left: 16px; right: 88px;` (88px = 16px gap + 56px user menu width + 16px right margin)
- User menu trigger: `position: fixed; top: 16px; right: 16px;`
- Z-index stack: `z-0` (map) · `z-10` (chip row + user menu) · `z-20` (info window) · `z-50` (dialog, toast)

### Tablet (640-1023px)

Same as desktop, but chip row scrolls horizontally (`overflow-x-auto`) when content exceeds available width. The user menu stays in the top-right at 16px.

### Mobile (< 640px)

```
┌────────────────────────┐
│  [Map fills viewport]  │
│                        │
│  ┌─────────────────┐  │
│  │ [Pothole] [St..│ →│  ← chip row scrolls horizontally, snap-left
│  └─────────────────┘  │
│                  [👤]  │  ← user menu collapses to avatar only
│                        │
│                        │
│                        │
│  ┌──────────────┐      │
│  │ Pin info     │      │  ← info window: bottom-anchored sheet pattern (full width, max-h: 60vh)
│  │ window       │      │
│  └──────────────┘      │
│                        │
└────────────────────────┘
```

- Chip row: `top: 16px; left: 16px; right: 56px;` (56px = 40px avatar + 16px margin)
- User menu: avatar only, `right: 16px;`
- Info window on mobile: full-width sheet anchored to bottom, `max-height: 60vh; overflow-y: auto;` — uses shadcn `Sheet` component (Phase 1 installs the component but the info window may inline this pattern rather than using the full Sheet API to keep things simple).

---

## Information Architecture

### Pin info window (the only popover that matters in Phase 1)

Triggered by tapping a pin. Anchored to the pin on desktop, bottom-anchored on mobile.

```
┌──────────────────────────────────────┐
│ [Status badge]  [Category icon]      │  ← header row: status badge + category icon
│                                      │
│ Pothole on SV Road                   │  ← title: 16px semibold, category + street
│ Bandra West, Mumbai                  │  ← subtitle: 12px, stone-600
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ [Photo thumbnail]                │ │  ← 16:9, rounded-md, object-cover
│ │                                  │ │
│ └──────────────────────────────────┘ │
│                                      │
│ Reported 3 days ago · 2 upvotes      │  ← metadata: 12px, stone-600
│                                      │
│ ─────────────────────────────────    │
│ [Sign in to verify]   [View on map]  │  ← action row: button morph + secondary action
└──────────────────────────────────────┘
```

**Phase 1 has no detail page** (`/issues/[id]`). Tapping a pin shows the info window. The "View on map" button just centers the map on the pin (no-op if already centered).

**Logged-out users see "Sign in to verify" in place of any phase-3 action buttons.** This is the inline button morph pattern from D-02.

### User menu (top-right)

Triggered by clicking the avatar. Dropdown, anchored bottom-left of the avatar.

```
┌────────────────────────────────┐
│ [Avatar] John Citizen          │  ← header: avatar + name
│          john@example.com      │  ← email: 12px, stone-600
│          [Citizen]             │  ← role chip
│ ───────────────────────────    │
│ Sign out                       │  ← destructive action
└────────────────────────────────┘
```

The role chip is informational (D-04) — no click action, no nested menu in Phase 1.

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS

**Approval:** approved 2026-06-29
