---
phase: 2
slug: ai-issue-reporting
status: draft
shadcn_initialized: true
preset: base-nova (neutral base, cssVariables, lucide icons)
created: 2026-06-29
---

# Phase 2 — UI Design Contract

> Visual and interaction contract for Phase 2 (AI + Issue Reporting). Pre-populated from `02-CONTEXT.md` (22 locked decisions), `02-RESEARCH.md` (stack), and `01-UI-SPEC.md` (inherited Phase 1 design system).

---

## Design System

| Property | Value |
|----------|-------|
| Tool | shadcn/ui (initialized — `base-nova` style, `neutral` base color, CSS variables) |
| Preset | `base-nova` — amber accent injected via `tailwind.config.ts` |
| Component library | Radix (managed by shadcn — do not install `@radix-ui/*` directly) |
| Icon library | lucide-react (latest, tree-shakeable) |
| Font | **Inter (variable, all weights)** via `next/font/google` — inherited from Phase 1 |

### Pre-Populated From

| Source | Decisions Used |
|--------|---------------|
| `02-CONTEXT.md` | 22 locked decisions: bottom sheet report flow, 3-step progress dots, amber FAB, scanning overlay, AI silent degradation, 100m duplicate check, camera-first photo capture, compression specs, pin drag with geocoding |
| `02-RESEARCH.md` | Stack: @google/genai ^2.10.0, browser-image-compression ^2.0.2, sharp ^0.34.3, shadcn Sheet component. Architecture: Server Actions for writes, SWR for nearby queries, 300ms geocoding debounce, 0.75 compression quality |
| `01-UI-SPEC.md` | Inherited: spacing scale, typography system (14/12/16 @ 400/600), color contract (60/30/10), motion rules, layout patterns, all Phase 1 copywriting. Phase 2 extends — does not override. |
| `tailwind.config.ts` | Existing amber palette (#F59E0B with 50-950 scale), Inter font, shadcn CSS variables (neutral base, `--radius: 0.625rem`) |
| `components.json` | Confirmed: `base-nova` style, `lucide` icons, CSS variables enabled, `src/` aliases |
| `PRODUCT.md` | Anti-references: no nested cards, no gradients, no bureaucratic chrome, action first |
| `DESIGN.md` | Committed color rule, choreographed motion, flat layouts |

---

## Spacing Scale

Inherited from Phase 1 (multiples of 4). Phase 2 adds form-dense interactions inside the bottom sheet.

| Token | Value | Usage in Phase 2 |
|-------|-------|------------------|
| xs | 4px | Icon-to-label gap in progress dots, category icon padding in duplicate list |
| sm | 8px | Step label gap, form field gap, nearby issue list item spacing, "Skip AI" link margin |
| md | 16px | Sheet content padding, form field spacing, camera viewfinder padding, submit button padding |
| lg | 24px | Sheet header-to-content gap, step content section breaks |
| xl | 32px | Sheet snap handle area, photo-to-fields gap in Review step |
| 2xl | 48px | Reserved — no use in Phase 2 |
| 3xl | 64px | Reserved — no use in Phase 2 |

**Touch targets (inherited + extended):** All interactive elements have minimum **44x44 px** tap area. Phase 2 additions:
- FAB: `h-14 w-14` (56px) on mobile, `h-12 min-w-[120px]` (48px height) on desktop — generous for the primary action
- Sheet close handle: 32x4 px drag bar, tap region expands to 44x44 px with transparent padding
- Form controls (Select trigger, Textarea): `min-h-11` (44px) — matches existing chip row
- "Skip AI" link: 44px min tap height via `py-2` padding
- Back/Next buttons: 44px min height via `h-11`
- Nearby issue list items: 44px min height per row via `py-2`

**Sheet chrome layout:**
- Sheet handle (drag indicator): centered, 32px wide x 4px tall, rounded-full, `mx-auto mt-3`, bg-stone-300
- Progress dots row: `pt-4 pb-2`, centered horizontally
- Step content: `px-4` (16px side padding), `pb-6` (24px bottom — accounts for mobile safe area)
- Sheet height: `h-[68vh]` for Photo step (needs room for camera viewfinder + map pin preview), `h-[55vh]` for Review/Confirm steps (compact form)
- Sheet border radius: `rounded-t-2xl` (matches `--radius: 0.625rem` theme)

---

## Typography

Phase 1's 3-size, 2-weight system is preserved. No new sizes or weights introduced. Phase 2's form fields and multi-step labels use existing roles.

| Role | Size | Weight | Line Height | Tailwind Class | Usage in Phase 2 |
|------|------|--------|-------------|----------------|------------------|
| Body | 14px | 400 | 1.5 | `text-sm font-normal leading-normal` | Form field text, description textarea content, nearby issue list items, category/severity dropdown values, "Skip AI" link |
| Label | 12px | 400 | 1.4 | `text-xs font-normal leading-tight` | Step labels ("Photo", "Review", "Confirm"), severity badge, compression "Optimizing..." overlay, neighborhood label, nearby issue timestamps, form field labels ("Category", "Severity") |
| Heading | 16px | 600 | 1.3 | `text-base font-semibold leading-snug` | Step title ("Take a photo", "Review details", "Confirm report"), "Discard report?" dialog title, submit button label |

**Anti-pattern guardrails (inherited):**
- No font sizes between the declared steps. No 13px, 15px, 18px.
- No more than 2 weights total across the entire UI (400 + 600).
- No `italic` style. No `underline` (use color contrast for "Skip AI" link — `text-amber-600` with no underline, underline only on hover/focus).
- Form placeholder text: `text-stone-400` at body size (14px) — distinct from filled value.
- Severity selector: uses shadcn `Select` with `text-sm` trigger, dropdown items at `text-sm`.
- Category dropdown: uses shadcn `Select` with `text-sm` trigger, 6 options with category icons.

**Progress dot step labels:**
- Active step: `text-xs font-semibold text-amber-600` (Label size, Heading weight — single allowed exception for active state emphasis)
- Inactive step: `text-xs font-normal text-stone-400`
- Completed step (prior to active): `text-xs font-normal text-stone-500`

---

## Color

**Inherits Phase 1's 60/30/10 contract.** Phase 2 introduces no new colors. The amber committed color (#F59E0B) extends to the FAB, progress dots, scanning overlay, and pulse rings.

### Surface palette (60/30/10)

| Role | Value | Tailwind Class | Usage |
|------|-------|----------------|-------|
| Dominant (60%) | `#FAFAF9` | `bg-stone-50` | Page background behind the map — inherited from Phase 1, unchanged |
| Secondary (30%) | `#FFFFFF` | `bg-white` | Bottom sheet surface, form fields, "Discard report?" dialog, nearby issue list cards |
| Accent (10%) | `#F59E0B` | `bg-amber-500` / `text-amber-500` / `border-amber-500` | **Reserved for: FAB · active progress dot · scanning overlay (15-25% opacity) · pulse ring on nearby pins · focus ring · active form control border · "Submit report" button · heatmap (Phase 1 carry-forward)** |
| Destructive | `#DC2626` | `bg-red-600` / `text-red-600` | **"Discard report" confirm button only** — no other destructive actions in Phase 2 |

### Amber opacity variants for Phase 2 surfaces

| Surface | Value | Tailwind | Purpose |
|---------|-------|----------|---------|
| FAB background | `#F59E0B` (100%) | `bg-amber-500` | Solid amber — most prominent element after heatmap |
| FAB hover | `#D97706` (100%) | `hover:bg-amber-600` | Darker on hover |
| FAB shadow | `#F59E0B` at 25% | `shadow-amber-500/25` | Subtle amber glow beneath FAB |
| FAB hover shadow | `#F59E0B` at 40% | `hover:shadow-amber-500/40` | Stronger glow on hover |
| Active progress dot | `#F59E0B` (100%) | `bg-amber-500` | Solid amber dot — active step |
| Inactive progress dot | `#D6D3D1` | `bg-stone-300` | Neutral dot — inactive/completed steps |
| Scanning overlay peak | `rgba(245,158,11,0.25)` | inline style | Peak opacity of the sweeping band center |
| Scanning overlay base | `rgba(245,158,11,0.15)` | inline style | Shoulders of the sweeping gradient |
| Pulse ring border | `#F59E0B` at 60% opacity | `border-amber-500/60` | Initial ring — fades to 0% over 2s |
| Focus ring | `#F59E0B` (100%) | `ring-amber-500` | 2px solid ring on keyboard focus |
| "Skip AI" link | `#D97706` | `text-amber-600` | Readable amber on white sheet surface |
| "Skip AI" link hover | `#B45309` | `hover:text-amber-700` | Darker on hover |
| Submit button | `#F59E0B` (100%) | `bg-amber-500 text-white` | Solid amber — primary action |
| Submit button hover | `#D97706` (100%) | `hover:bg-amber-600` | Darker on hover |
| Form field focus border | `#F59E0B` (100%) | `focus:border-amber-500` | Amber border on focused inputs/selects |
| Skeleton pulse (AI loading) | `#FDE68A` to `#FEF3C7` | `bg-amber-200 animate-pulse` | Amber-tinted skeleton for category/severity/description placeholders |
| Back button (secondary) | `#0A0A0A` at 100% | `text-stone-950` | Text-only secondary action |
| Next button (secondary) | `#0A0A0A` at 100% | `text-stone-950` | Text-only, right-aligned |
| Photo thumbnail border | `#E7E5E4` | `border-stone-200` | Subtle border separating photo from fields |

### Text color rules (inherited from Phase 1)

- Body text on white: `text-stone-950` (#0A0A0A) for AAA contrast
- Secondary text (timestamps, neighborhood labels): `text-stone-600` (#57534E)
- Placeholder text: `text-stone-400` (#A8A29E)
- Text on amber background: `text-white` (#FFFFFF) for FAB, submit button, active chips
- No amber text on white at 500 level — always use amber-600 or darker for readable contrast

### Status pin colors (Phase 1 carry-forward — unchanged)

| Status | Pin Color | Tailwind Class |
|--------|-----------|----------------|
| Reported | `#F59E0B` (amber-500) | `bg-amber-500` |
| Verified | `#2563EB` (blue-600) | `bg-blue-600` |
| In Progress | `#60A5FA` (blue-400) | `bg-blue-400` |
| Resolved | `#16A34A` (green-600) | `bg-green-600` |
| Overdue | `#DC2626` (red-600) | `bg-red-600` |

---

## Copywriting Contract

Every piece of user-facing text in Phase 2. The planner and executor MUST use these exact strings. Phase 1 copywriting is inherited; only new strings are listed.

### FAB

| Element | Copy |
|---------|------|
| FAB label (logged in) | "Report issue" |
| FAB label (logged out) | "Sign in to report" |
| FAB aria-label | Same as visible label |

### Progress dots + step headers

| Element | Copy |
|---------|------|
| Step 1 label | "Photo" |
| Step 2 label | "Review" |
| Step 3 label | "Confirm" |
| Step 1 title | "Take a photo" |
| Step 2 title | "Review details" |
| Step 3 title | "Confirm report" |

### Step 1: Photo

| Element | Copy |
|---------|------|
| Camera button | "Take photo" |
| Gallery button | "Choose from gallery" |
| "Optimizing..." overlay | "Optimizing..." |
| Photo preview "Retake" button | "Retake" |
| Next button | "Next" |
| Location label prefix | "Location: " |
| Neighborhood fallback (unnamed area) | "Mumbai" |
| Geolocation denied/timed out (no UI) | — silent: pin defaults to map center per D-21 |

### Step 2: Review

| Element | Copy |
|---------|------|
| Category field label | "Category" |
| Severity field label | "Severity" |
| Description field label | "Description" |
| Description placeholder | "Describe the issue briefly" |
| Category dropdown options (6) | "Pothole" · "Streetlight" · "Garbage" · "Water Leakage" · "Illegal Dumping" · "Damaged Signage" |
| Severity options (3) | "Low" · "Medium" · "High" |
| "Skip AI" link (appears after 2s) | "Skip AI & fill manually" |
| AI fallback category (silent degradation) | "Unknown" — display as "Select a category" placeholder |
| AI fallback severity (silent degradation) | "Medium" — default selection |
| AI fallback description (silent degradation) | Empty string — shows placeholder text |
| Back button | "Back" |
| Next button | "Next" |
| Scanning overlay (no text) | — visual-only amber sweeping animation |

### Step 3: Confirm

| Element | Copy |
|---------|------|
| Nearby issues heading (when duplicates found) | "Issues nearby" |
| Nearby issues empty (no issues within 100m) | "No issues nearby. You're the first to report here." |
| Nearby warning (same-category duplicates) | "{count} issues nearby ({sameCount} same category). Still report yours?" |
| Nearby warning (no same-category, but issues exist) | "{count} issues nearby. Still report yours?" |
| Submit button | "Submit report" |
| Submitting state | "Submitting..." (button disabled, shows spinner) |
| Back button | "Back" |
| Nearby list item format | "[Category icon] [Title] · Reported {relative time}" |
| Nearby list item tap action | Opens pin info window above the sheet (existing Phase 1 info window) |
| Nearby pulse ring (no text) | — visual-only: 2s amber pulse ring on map pins |

### Discard report confirmation

| Element | Copy |
|---------|------|
| Dialog title | "Discard report?" |
| Dialog body | "Your photo and details will not be saved." |
| Discard button (destructive) | "Discard" |
| Cancel button | "Keep editing" |

### New pin animation

| Element | Copy |
|---------|------|
| No text — visual-only: map auto-pans to new pin, pin animates in (scale-up + amber pulse), heatmap updates. The map IS the confirmation per D-05. |

### Error states (non-blocking per D-08)

| Element | Copy |
|---------|------|
| No error messages for AI failure | — per D-08: Gemini failure is silent. Fields default empty. User proceeds manually. |
| Compression failure | Fall back to original file — no UI message. Compression is best-effort. |

### Anti-pattern guardrails (inherited from Phase 1)

- No exclamation marks in UI text. No "Hey!", "Oops!", "Whoops!".
- No emoji in body text (per developer policy). UI icons only.
- No "Please" in empty states or error messages. Direct copy: "Still report yours?" not "Please consider if this is a duplicate."
- No all-caps body text. Use sentence case.
- Truncation: nearby issue titles truncated with `...` (single Unicode ellipsis), max 1 line (`truncate`).
- Dynamic values ({count}, {sameCount}, {relative time}) computed at runtime.

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | Sheet, Button, Dialog, Textarea, Select, Skeleton, Avatar, Badge | not required |
| Third-party | **none** | n/a — no third-party blocks declared |

### Phase 2 component inventory

**Newly installed (Phase 2 only):**

| Component | Install Command | Purpose | Already Installed? |
|-----------|----------------|---------|-------------------|
| Sheet | `npx shadcn add sheet` | Bottom sheet for 3-step report flow (D-01) | No — must install in Wave 0 |
| Select | `npx shadcn add select` | Category dropdown + severity selector on Review step (D-07, D-11) | No — must install in Wave 0 |
| Textarea | `npx shadcn add textarea` | Description text field on Review step (D-07) | No — must install in Wave 0 |

**Carry-forward from Phase 1 (already installed):**

| Component | Purpose in Phase 2 |
|-----------|-------------------|
| Button | Submit button, Back/Next buttons, "Discard" dialog action |
| Dialog | "Discard report?" confirmation dialog (D-04) |
| Skeleton | AI loading placeholders for category/severity/description fields (D-06) |
| Avatar | User menu — unchanged from Phase 1 |
| Badge | Severity display badge (Low / Medium / High) in confirm step |
| ToggleGroup | Unchanged — filter chips from Phase 1 |

**Not used in Phase 2 (carry-forward only):**
- Popover, DropdownMenu, Tooltip, Separator, Card, Toast — installed but no Phase 2 consumer

**Registry safety note:** All components are from the shadcn official registry (`@shadcn`). No third-party registries or blocks are used. The Sheet, Select, and Textarea components are standard shadcn/ui components with Radix primitives underneath — same trust profile as Phase 1 components (Button, Dialog, etc.). No `npx shadcn view --registry <url>` runs needed.

---

## Motion

DESIGN.md says "Choreographed" — Phase 2 adds motion for the report flow while keeping Phase 1's map motion rules intact. Sheet entrance/exit, AI scanning animation, pin pulse, and submission animation are the key choreographed moments.

### Phase 2 motion triggers

| Trigger | Motion | Duration | Easing |
|---------|--------|----------|--------|
| **Sheet open** | Slide up from bottom: `translateY(100%)` → `translateY(0)`, opacity 0 → 1 | 300ms | `cubic-bezier(0.32, 0.72, 0, 1)` — Apple-style sheet spring |
| **Sheet close** | Slide down: `translateY(0)` → `translateY(100%)`, opacity 1 → 0 | 200ms | ease-in |
| **Sheet swipe dismiss** | Tracks finger position; if velocity > threshold or offset > 30% → close; else snap back | 200ms | ease-out (snap back) / ease-in (dismiss) |
| **Sheet backdrop** | Opacity 0 → 0.5 (black), backdrop blur 0 → 4px | 300ms (sync with sheet open) | ease-out |
| **Step transition (forward)** | Content slides left → out, new content slides right → in. 16px horizontal shift. Opacity crossfade. | 250ms | ease-out |
| **Step transition (backward)** | Content slides right → out, new content slides left → in. Reverse of forward. | 250ms | ease-out |
| **Progress dot active** | Scale 1 → 1.3 → 1, amber fill instant | 200ms | ease-out (scale bounce) |
| **Scanning overlay (AI categorizing)** | Gradient band sweeps top → bottom, loop. CSS `background-position` animation. | 1.8s per cycle | linear (continuous loop) |
| **"Skip AI" link appear** | Opacity 0 → 1, translateY 4px → 0 | 200ms | ease-out |
| **Skeleton placeholders (AI loading)** | Standard shadcn pulse: opacity 100% ↔ 50% | 1.5s per cycle | ease-in-out (loop) |
| **Nearby pulse ring (map pins)** | Ring expands: `scale(1)` → `scale(2.5)`, opacity 0.6 → 0. One-shot, no loop. | 2s | ease-out |
| **Pulse ring glow** | Pin glow: `box-shadow` 0 0 0 0 amber → 0 0 12px 4px amber/40. Fades with ring. | 2s | ease-out |
| **Nearby pin size** | Pin scale: 1 → 1.15 (stays slightly larger after pulse ends until sheet closes) | 300ms | ease-out |
| **Submit → pin animation** | Pin scales 0 → 1.1 → 1 (scale-up bounce), amber glow flash: opacity 0.8 → 0 | 400ms | `cubic-bezier(0.34, 1.56, 0.64, 1)` (overshoot bounce) |
| **Submit → map auto-pan** | Map pans to center on new pin location. Google Maps `panTo()` with default easing. | ~500ms (Maps default) | (vendor default) |
| **Sheet close after submit** | Sheet slides down with 100ms delay (after pin animation starts). Pin animates first, then sheet closes. | 200ms (sheet), 400ms (pin) | ease-in (sheet), bounce (pin) |
| **FAB hide (sheet open)** | Scale 1 → 0, opacity 1 → 0 | 200ms | ease-in |
| **FAB show (sheet close)** | Scale 0 → 1, opacity 0 → 1 | 250ms | ease-out |
| **FAB hover** | Background darkens: `bg-amber-500` → `bg-amber-600`, shadow intensifies | 150ms | ease-out |
| **Button hover (submit, back, next)** | Background or text opacity shift | 150ms | ease-out |
| **"Optimizing..." overlay** | Opacity 0 → 1, slight scale 0.98 → 1 on photo preview | 150ms | ease-out |
| **"Discard report?" dialog** | Same as Phase 1 Dialog: opacity 0 → 1, scale 0.95 → 1.0 | 150ms | ease-out |
| **Dialog close** | Reverse of open | 100ms | ease-in |
| **Form field focus** | Border stone-200 → amber-500, subtle shadow 0 0 0 1px amber-500/20 | 150ms | ease-out |

### Inherited Phase 1 motion (unchanged)

All Phase 1 motion rules carry forward: filter chip hover/active, user menu open/close, toast enter/exit, focus ring, heatmap data update interpolation, page entrance (none). See `01-UI-SPEC.md` Motion section for complete reference.

### Anti-pattern guardrails (inherited + extended)

- No parallax. No bouncing (except the deliberate pin scale-in overshoot — the only bounce in the app).
- No spring physics (use cubic-bezier for all transitions).
- No `transition-all` — always specify the property being animated (`transition-transform`, `transition-opacity`).
- No animation that runs longer than 400ms (pin submission is the maximum at 400ms; most are 150-300ms).
- `prefers-reduced-motion: reduce` honored — all transitions collapse to `0ms`. Scanning overlay and skeleton pulse become static. Pulse ring omitted entirely. Pin animation becomes instant scale-to-1. Use Tailwind `motion-reduce:transition-none` and `motion-reduce:animate-none` variants.
- No motion that depends on user scroll position.
- Sheet swipe-dismiss uses the shadcn Sheet's built-in Radix gesture handling — no custom gesture code.

---

## Layout

### Desktop (>= 1024px)

```
+====================================================================+
|  [Map fills viewport]                                              |
|                                                                    |
|  +----------------------------------------+  +------------------+  |
|  | [Pothole] [Streetlight] [Garbage] ... |  | [Avatar v]       |  |  <- Phase 1 chrome, unchanged
|  +----------------------------------------+  +------------------+  |
|                                                                    |
|                                                                    |
|                                                    +-----------+  |
|                                                    | [+ Report]|  |  <- FAB: bottom-right, z-20
|                                                    +-----------+  |
|                                                                    |
|  +~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~+  |
|  | . . .                                          <- sheet handle  |  |
|  |  O---O---O    Photo / Review / Confirm        <- progress dots  |  |
|  |                                                                |  |
|  |  [Step content — varies by step]                               |  |
|  |                                                                |  |
|  |  Step 1 (Photo): camera viewfinder + pin preview + "Next"      |  |
|  |  Step 2 (Review): photo thumb + category + severity + desc     |  |
|  |  Step 3 (Confirm): nearby issues list + submit button          |  |
|  |                                                                |  |
|  +~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~+  |
|  <- bottom sheet: slides up, h-[65vh], rounded-t-2xl, z-30          |
+====================================================================+
```

- FAB: `fixed bottom-8 right-8 z-20` — hides (scale → 0) when sheet is open
- Sheet: `fixed bottom-0 left-0 right-0 z-30`, `h-[65vh]` (height adapts per step), `rounded-t-2xl`
- Map remains fully visible above the sheet, occupying the remaining viewport height
- Phase 1 chrome (filter chips, user menu) stays at `z-10` above the map, below the FAB and sheet
- Z-index stack: `z-0` (map) -> `z-10` (chip row + user menu) -> `z-20` (FAB) -> `z-30` (bottom sheet) -> `z-50` (dialog, toast)

### Tablet (640-1023px)

Same as desktop with narrower FAB (icon-only or shorter label) and narrower sheet content padding.

- FAB: `fixed bottom-6 right-6`, may collapse to icon-only (`h-12 w-12`) with label visible on hover
- Sheet: same height rules, content padding `px-6`

### Mobile (< 640px)

```
+=========================+
|  [Map fills viewport]   |
|                         |
|  +-------------------+  |
|  | [Pothole] [Str..|->|  |  <- chip row scrolls horizontally
|  +-------------------+  |
|                    [Av] |  <- user menu: avatar only
|                         |
|        +--------+       |
|        | [+ Rep] |      |  <- FAB: bottom-center, z-20
|        +--------+       |
|                         |
|  +~~~~~~~~~~~~~~~~~~~~~+|
|  | . . .    <- handle   ||
|  | O-O-O  Photo/Rev/Cf  ||
|  |                      ||
|  | [Step content]       ||
|  |                      ||
|  +~~~~~~~~~~~~~~~~~~~~~+|
+=========================+
```

- FAB: `fixed bottom-6 left-1/2 -translate-x-1/2 z-20` — centered horizontally, `h-12 px-5`
- Sheet: `h-[70vh]` for Photo step (mobile screens are shorter, need more relative space), `h-[60vh]` for Review/Confirm. `rounded-t-2xl`, full width.
- Phase 1 chrome positions preserved (chip row: top-4 left-4 right-16, user menu: top-4 right-4)
- On mobile, the sheet content uses `px-4` (16px) side padding with `pb-safe` (env(safe-area-inset-bottom))

### FAB position decision (agent's discretion)

The FAB is positioned **bottom-right on all screen sizes** (`fixed bottom-6 right-6` on mobile, `bottom-8 right-8` on desktop). Rationale:
- Right-side placement avoids conflict with the left-swipe-to-go-back gesture on iOS
- Consistent position across breakpoints — no repositioning during resize
- Bottom-center would overlap with the bottom sheet handle on mobile screens
- The "Report issue" label (text + Plus icon) reads left-to-right naturally anchored on the right

### Sheet snap points (agent's discretion)

The sheet height varies by step using dynamic height classes (not snap points):
- **Photo step**: `h-[70vh]` mobile / `h-[68vh]` desktop — tallest: needs room for camera viewfinder (~280px) + location pin preview on map above sheet
- **Review step**: `h-[60vh]` mobile / `h-[55vh]` desktop — medium: photo thumbnail + 3 form fields
- **Confirm step**: `h-[55vh]` mobile / `h-[50vh]` desktop — shortest: nearby list (scrollable) + fixed submit button

The sheet uses a single fixed position (bottom-anchored), not snap points. Height transitions between steps use `transition-[height] duration-250 ease-out`.

### Sheet dismiss behavior

- Swipe down on handle: if velocity > 0.5 or offset > 30% of sheet height -> trigger dismiss
- Tap backdrop: triggers dismiss
- Back button (Android): triggers dismiss
- All dismiss paths show the "Discard report?" confirmation dialog (D-04)

---

## Information Architecture

This section documents every UI surface Phase 2 creates or modifies. Layout is described top-to-bottom within each surface.

---

### Surface 1: FAB (Report Issue Button)

**Location:** Fixed, bottom-right on all breakpoints. `z-20`.

**States:**
- **Logged in, sheet closed:** Solid amber pill, `bg-amber-500 text-white`. Label: "Report issue" with Plus icon. `shadow-lg shadow-amber-500/25`. Full visibility.
- **Logged in, sheet open:** Hidden — `scale-0 opacity-0`. Prevents double-sheet bug.
- **Logged out:** Same pill, label: "Sign in to report". Tapping triggers NextAuth Google sign-in flow (Phase 1 D-02 inline button morph pattern).
- **Hover:** `bg-amber-600`, shadow intensifies to `shadow-amber-500/40`.
- **Focus-visible:** `ring-2 ring-amber-500 ring-offset-2`.
- **Loading (sign-in in progress):** Button disabled, Plus replaced with spinner (`Loader2` icon, `animate-spin`).

**Markup skeleton:**
```
<button>
  [Plus icon 20px] [Label: "Report issue" / "Sign in to report"]
</button>
```

**Implementation note:** FAB renders inside the same client component that mounts the sheet. When sheet `open` state is true, FAB receives the hide classes.

---

### Surface 2: Bottom Sheet (Report Flow Container)

**Location:** Anchored to bottom of viewport, slides up. `z-30`. Uses shadcn `Sheet` with `side="bottom"`.

**States:**
- **Closed:** Not rendered (sheet unmounts on close to reset flow state).
- **Opening:** Slides up with backdrop fade (see Motion section).
- **Open (Photo step):** `h-[70vh]` mobile / `h-[68vh]` desktop.
- **Open (Review step):** `h-[60vh]` mobile / `h-[55vh]` desktop.
- **Open (Confirm step):** `h-[55vh]` mobile / `h-[50vh]` desktop.
- **Dismissing:** "Discard report?" dialog appears. If confirmed, sheet closes and state resets. If cancelled, sheet stays open at current step.

**Layout structure (top to bottom):**

```
+--------------------------------------------------+
| [---]              <- drag handle (32x4px, stone-300, rounded-full, mx-auto mt-3)
|                                                    |
|  (O)---(O)---(O)  <- progress dots (3 circles, 8px diameter, 12px gap)
|  Photo  Review  Confirm  <- step labels (12px, stone-400 / amber-600 active)
|                                                    |
|  +----------------------------------------------+  |
|  |                                              |  |
|  |  Step-specific content                       |  |
|  |  (varies — see surfaces 3, 4, 5 below)       |  |
|  |                                              |  |
|  +----------------------------------------------+  |
|                                                    |
+--------------------------------------------------+
```

**Progress dots specification:**

Each dot is an 8px diameter circle. Three dots in a horizontal row, centered, 12px gap between centers.

| State | Fill | Border | Scale |
|-------|------|--------|-------|
| Active (current step) | `bg-amber-500` | none | 1.3 (slightly enlarged, animates from 1) |
| Completed (before active) | `bg-stone-500` | none | 1.0 |
| Inactive (after active) | `bg-stone-300` | none | 1.0 |

Dots are connected by an invisible line (no visual connector). The step label below each dot is the source of state communication.

**Step labels:**
- Active dot label: `text-xs font-semibold text-amber-600`
- Completed dot label: `text-xs font-normal text-stone-500`
- Inactive dot label: `text-xs font-normal text-stone-400`

---

### Surface 3: Photo Step (Step 1 of 3)

**Purpose:** Capture or select photo, auto-detect location with draggable pin.

**Layout (top to bottom):**

```
+--------------------------------------------------+
|  [Camera Viewfinder / Photo Preview]              |
|  +----------------------------------------------+|
|  |                                               ||
|  |  (camera stream or selected photo)             ||
|  |  Video: object-cover, rounded-lg, bg-stone-100 ||
|  |  Photo preview: object-contain, rounded-lg     ||
|  |                                               ||
|  |  If showing preview:                           ||
|  |  "Optimizing..." overlay (centered, 12px)      ||
|  +----------------------------------------------+|
|                                                    |
|  [Take photo]  [Choose from gallery]  [Retake]     |
|  (camera mode)  (camera mode)         (preview only)|
|                                                    |
|  +----------------------------------------------+  |
|  | Location: Bandra West                         |  |
|  | [MapPin icon] [neighborhood label, 12px]      |  |
|  +----------------------------------------------+  |
|  (pin on map above sheet is draggable; label      |
|   updates on drag via reverse geocoding)           |
|                                                    |
|  +----------------------------------------------+  |
|  |                              [Next]           |  |
|  |  (grayed out until photo selected)             |  |
|  +----------------------------------------------+  |
+--------------------------------------------------+
```

**States:**

1. **Initial (no photo):**
   - Camera viewfinder visible (mobile: native camera via `<input capture="environment">`; desktop: file picker prompt area)
   - "Take photo" button: primary, `bg-amber-500 text-white`, camera icon
   - "Choose from gallery" button: secondary, `text-stone-600`, image icon, below camera button
   - "Next" button: disabled, `text-stone-400`
   - Location: requesting geolocation. Neighborhood label shows "Mumbai" as default while waiting for geolocation result.

2. **Geolocation requested:**
   - Browser permission dialog appears (native). No custom UI.
   - If granted: pin appears on map above sheet at user location. Neighborhood label updates.
   - If denied/timed out: pin defaults to current map center. Label shows "Mumbai". No error message (D-21).

3. **Photo captured/selected:**
   - Viewfinder replaced by compressed photo preview
   - "Retake" button appears (replaces "Take photo")
   - "Next" button becomes active: `bg-amber-500 text-white`
   - Brief "Optimizing..." overlay during compression (~1s, centered on photo preview, 12px label, stone-600 on white/80 backdrop)

4. **Pin dragging:**
   - User drags the pin on the map (above the sheet). The pin is a standard Google Maps marker (the existing AdvancedMarker from Phase 1, repurposed here as a draggable pin).
   - Neighborhood label updates via reverse geocoding with 300ms debounce.
   - Falls back to "Mumbai" if geocoding returns no named neighborhood.
   - Pin is always visible above the sheet — the map remains interactive.

**Camera vs gallery (D-17):**
- On mobile: `<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment">` opens native camera. Second button with `<input>` without `capture` opens gallery.
- On desktop: `<input type="file" accept="image/jpeg,image/png,image/webp">` opens file picker. Single button suffices.
- HEIC handling: `accept` attribute forces iOS to auto-convert HEIC to JPEG in the file picker (per RESEARCH.md Pitfall 2).

**Photo compression (D-18):**
- Runs immediately after file selection via `browser-image-compression`.
- Target: <500KB JPEG, max 1920px longest edge, quality 0.75.
- "Optimizing..." overlay shown during compression.
- Compression failure: use original file silently (best-effort). No error UI.

---

### Surface 4: Review Step (Step 2 of 3)

**Purpose:** Display AI categorization results with editable fields. User can modify or skip AI entirely.

**Layout (top to bottom):**

```
+--------------------------------------------------+
|  +------+  AI-suggested details                   |
|  |[thumb]|                                        |
|  | 120px |  [Category dropdown    v]              |
|  +------+  [Severity selector     v]              |
|             [Description textarea       ]          |
|             [___________________________]          |
|                                                    |
|  Skip AI & fill manually  <- appears after 2s       |
|                                                    |
|  +----------------------------------------------+  |
|  | [Back]                           [Next]       |  |
|  +----------------------------------------------+  |
+--------------------------------------------------+
```

**States:**

1. **AI processing (scanning):**
   - Photo preview fills the top portion of the step content area (not full sheet — map still visible above sheet).
   - Amber scanning overlay sweeps top-to-bottom over the photo (see Surface 6: Scanning Overlay).
   - Below photo: 3 skeleton placeholders pulse (category field ~200px wide, severity field ~120px wide, description field ~full width, 2 lines). All use `bg-amber-200 animate-pulse`.
   - "Skip AI & fill manually" link is **hidden** for the first 2 seconds.
   - Back button visible. Next button hidden (cannot advance until fields populated or timed out).

2. **AI results loaded:**
   - Scanning overlay disappears. Skeleton placeholders replaced by populated form fields.
   - Photo thumbnail shrinks to 120px square, positioned top-left.
   - Category dropdown: pre-filled with AI result (or empty if fallback). 6 options with category icons.
   - Severity selector: pre-filled with AI result (or "Medium" if fallback). 3 options: Low / Medium / High.
   - Description textarea: pre-filled with AI result (or empty if fallback). Max 200 characters.
   - All fields are editable per D-07.
   - "Skip AI & fill manually" link visible below fields.

3. **AI failure / "Skip AI" tapped (silent degradation, D-08):**
   - Category dropdown: shows "Select a category" placeholder (empty).
   - Severity selector: defaults to "Medium".
   - Description textarea: empty, shows placeholder "Describe the issue briefly".
   - No error message. No retry UI. User fills fields manually and proceeds.

4. **User editing fields:**
   - Category dropdown: shadcn `Select` with `SelectTrigger` (44px height), `SelectContent` (6 items with category name + icon).
   - Severity selector: shadcn `Select` with 3 options. Renders as dropdown (not radio buttons) for consistency.
   - Description textarea: shadcn `Textarea`, 3 rows, `resize-none`, `maxLength={200}` with character counter ("{n}/200") below at `text-xs text-stone-400`.
   - Back button: `text-stone-950`, left-aligned.
   - Next button: `text-stone-950 font-semibold`, right-aligned. Enabled when at least one field is filled.

**Category dropdown icons:**
| Category | lucide-react Icon |
|----------|------------------|
| Pothole | `Construction` |
| Streetlight | `Lightbulb` |
| Garbage | `Trash2` |
| Water Leakage | `Droplets` |
| Illegal Dumping | `Dumpster` |
| Damaged Signage | `FileWarning` |

**"Skip AI & fill manually" link:**
- Text: "Skip AI & fill manually" (Label size, 12px).
- Color: `text-amber-600`, no underline. On hover: `text-amber-700`.
- Position: below the description textarea, aligned left.
- Behavior: immediately fills all fields with empty defaults, hides the scanning overlay and skeletons, transitions to editable state.
- Appears after exactly 2 seconds of scanning (use `setTimeout` in the component).

---

### Surface 5: Confirm Step (Step 3 of 3)

**Purpose:** Show nearby issues advisory and submit button. User can always submit.

**Layout (top to bottom):**

```
+--------------------------------------------------+
|  Confirm report                                    |
|                                                    |
|  +-- Summary card ------------------------------+  |
|  | [Category icon] Pothole          [Medium]     |  |
|  | SV Road, Bandra West                          |  |
|  | "Large pothole near the bus stop..."          |  |
|  +----------------------------------------------+  |
|                                                    |
|  +-- Nearby issues (if any) --------------------+  |
|  | [!] 3 issues nearby                          |  |
|  | (1 same category). Still report yours?       |  |
|  |                                               |  |
|  | [Pothole icon] Pothole on Hill Road           |  |
|  |                 Reported 3 days ago           |  |
|  | [Garbage icon] Garbage near station           |  |
|  |                 Reported 1 week ago           |  |
|  | [Water icon]   Water Leakage at main st       |  |
|  |                 Reported 2 days ago           |  |
|  +----------------------------------------------+  |
|  (same-category sorted first per D-16)             |
|                                                    |
|  -- OR (no nearby issues) --                       |
|  No issues nearby.                                 |
|  You're the first to report here.                  |
|                                                    |
|  +----------------------------------------------+  |
|  | [Back]              [Submit report]           |  |
|  | (text, left)        (amber button, right)      |  |
|  +----------------------------------------------+  |
+--------------------------------------------------+
```

**States:**

1. **Loading nearby issues:**
   - SWR fetches `GET /api/issues/nearby?lat=X&lng=Y&radius=100`.
   - While loading: skeleton list of 3 rows, each with a small circle + 2 lines (category icon placeholder + text line placeholder).
   - Submit button is always active — user can submit before nearby check completes.
   - Back button visible.

2. **Nearby issues found:**
   - Warning text at top of list: "{count} issues nearby ({sameCount} same category). Still report yours?"
   - Warning icon: `AlertTriangle` (16px, `text-amber-500`), inline with text.
   - Compact scrollable list (max 4 items visible, `overflow-y-auto` if more).
   - Each list item: 24px category icon (colored per category) + issue title (Body, 14px, `line-clamp-1`) + relative time (Label, 12px, `text-stone-500`, e.g., "Reported 3 days ago" via `date-fns/formatDistanceToNow`).
   - List items are tappable: opens the existing Phase 1 pin info window above the sheet, centered on the tapped pin. Map pans to the pin.
   - Same-category issues appear first (D-16), then sorted by distance.
   - Meanwhile on the map: existing pins within 100m get 2-second amber pulse rings (see Surface 7: Pulse Ring).

3. **No nearby issues:**
   - Empty state message: "No issues nearby. You're the first to report here."
   - No warning icon. No list.
   - Submit button unchanged — always active.

4. **Submitting:**
   - Submit button changes to disabled state: "Submitting..." with `Loader2` spinner icon (16px, `animate-spin`).
   - Back button hidden during submission.
   - On success: sheet closes, map auto-pans to new pin, pin animates in (scale-up + amber pulse). No success message — map IS the confirmation (D-05).
   - On failure: sheet stays open. Submit button re-enables with "Try again" label. Error message below button: "Couldn't submit your report. Check your connection and try again." (This is a server/network error, not an AI error — AI failures are handled silently in Step 2 per D-08).

5. **Back navigation:**
   - Back button returns to Review step. All field values are preserved (held in component state).

**Nearby list scroll behavior (agent's discretion):**
- The nearby list scrolls independently inside its container (`max-h-[200px] overflow-y-auto`).
- The submit button is **always visible** at the bottom (pinned, not pushed down). The list scrolls behind a fading bottom edge (`mask-image: linear-gradient(to bottom, black 70%, transparent 100%)`) when content overflows.

---

### Surface 6: Scanning Overlay (AI Processing)

**Purpose:** Visual feedback during Gemini categorization. Amber sweeping effect top-to-bottom over the photo.

**Implementation:** CSS-only, no canvas. A positioned overlay div with a background gradient animated via `background-position` keyframes.

```css
.scanning-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(245, 158, 11, 0.15) 40%,
    rgba(245, 158, 11, 0.25) 50%,
    rgba(245, 158, 11, 0.15) 60%,
    transparent 100%
  );
  background-size: 100% 200%;
  animation: scan-sweep 1.8s linear infinite;
  pointer-events: none;
  border-radius: 0.5rem; /* matches photo rounded-lg */
}

@keyframes scan-sweep {
  0%   { background-position: 0% -100%; }
  100% { background-position: 0% 200%; }
}
```

**States:**
- **Active:** Overlay visible, animation running, `pointer-events-none` so user can still interact with "Skip AI" link.
- **Complete / skipped:** Overlay removed (opacity transition to 0 over 150ms, then removed from DOM).
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` — animation pauses, overlay shows static 25% opacity amber tint.

---

### Surface 7: Pulse Ring (Nearby Pin Highlight)

**Purpose:** Draw attention to existing map pins within 100m of the user's report location during the Confirm step.

**Implementation:** A CSS-animated ring element rendered around each nearby pin marker. Uses `AdvancedMarker` children from `@vis.gl/react-google-maps`.

```css
.pulse-ring {
  position: absolute;
  border-radius: 50%;
  border: 2px solid rgba(245, 158, 11, 0.6);
  animation: pulse-expand 2s ease-out forwards;
  pointer-events: none;
}

@keyframes pulse-expand {
  0% {
    width: 24px;
    height: 24px;
    opacity: 0.6;
    transform: translate(-50%, -50%) scale(1);
  }
  100% {
    width: 24px;
    height: 24px;
    opacity: 0;
    transform: translate(-50%, -50%) scale(2.5);
  }
}
```

**States:**
- **Triggered:** When user reaches Confirm step and nearby issues exist. Ring animates over 2s, then fades completely.
- **After animation:** Pin remains slightly enlarged (`scale(1.15)`) with a subtle amber glow (`box-shadow: 0 0 8px rgba(245,158,11,0.3)`) until the sheet is dismissed.
- **Removed:** When sheet closes, all pulse rings and enlarged states reset. Pins return to normal size and glow.
- **Reduced motion:** Ring omitted entirely. Pins get the enlarged size + glow instantly (no animation).

---

### Surface 8: "Discard Report?" Confirmation Dialog

**Purpose:** Prevent accidental data loss when user dismisses the report flow mid-entry.

**Layout:** Standard Phase 1 Dialog pattern (shadcn `Dialog`).

```
+------------------------------------------+
|  Discard report?                          |  <- Heading 16px/600
|                                           |
|  Your photo and details will not          |  <- Body 14px/400, text-stone-600
|  be saved.                                |
|                                           |
|  +--------------------------------------+ |
|  | [Keep editing]    [Discard]          | |
|  | (outline, left)   (destructive,right)| |
|  +--------------------------------------+ |
+------------------------------------------+
```

**Trigger conditions:**
- User swipes down on the sheet handle
- User taps the sheet backdrop
- User presses the Android back button
- User clicks the close (X) button (if implemented)

**States:**
- **Open:** Dialog appears over the sheet + map. Backdrop: `bg-black/50`.
- **"Keep editing" tapped:** Dialog closes, sheet stays at current step. No data lost.
- **"Discard" tapped:** Dialog closes, then sheet closes (200ms slide-down). All in-memory state (photo, AI results, form fields) is discarded. No draft saved (D-04).
- **"Discard" button:** `variant="destructive"`, `bg-red-600 text-white hover:bg-red-700`.
- **"Keep editing" button:** `variant="outline"`, `text-stone-950 border-stone-200`.

---

### Surface 9: "Optimizing..." Compression Overlay

**Purpose:** Brief feedback during client-side photo compression.

**Layout:** Centered on the photo preview, semi-transparent backdrop.

```
+----------------------------------------------+
|                                               |
|           Optimizing...                       |  <- 12px, text-stone-600
|                                               |     on bg-white/80 backdrop
|                                               |
+----------------------------------------------+
```

**States:**
- **Visible:** During compression (~1s). Overlay appears immediately after file selection. Photo preview is slightly scaled down (`scale-[0.98]`) behind the overlay.
- **Complete:** Overlay fades out over 150ms. Photo preview scales to 1.0. "Retake" button appears.

---

## Iconography

### Icon assignments

All icons from **lucide-react** (tree-shakeable, already installed).

| Context | Icon | Size | Color |
|---------|------|------|-------|
| FAB (Report issue) | `Plus` | 20px | `text-white` |
| Camera button | `Camera` | 20px | `text-white` on amber button |
| Gallery button | `Image` | 20px | `text-stone-600` |
| Retake button | `RotateCcw` | 16px | `text-stone-600` |
| Location pin label | `MapPin` | 14px | `text-amber-600` |
| Nearby warning | `AlertTriangle` | 16px | `text-amber-500` |
| Category: Pothole | `Construction` | 24px (list) / 16px (dropdown) | `text-stone-600` |
| Category: Streetlight | `Lightbulb` | 24px / 16px | `text-stone-600` |
| Category: Garbage | `Trash2` | 24px / 16px | `text-stone-600` |
| Category: Water Leakage | `Droplets` | 24px / 16px | `text-stone-600` |
| Category: Illegal Dumping | `Dumpster` | 24px / 16px | `text-stone-600` |
| Category: Damaged Signage | `FileWarning` | 24px / 16px | `text-stone-600` |
| Severity: Low | `Circle` | 8px (dot) | `text-green-500` |
| Severity: Medium | `Circle` | 8px (dot) | `text-amber-500` |
| Severity: High | `Circle` | 8px (dot) | `text-red-500` |
| Sheet handle (drag indicator) | — | — | CSS-only: 32x4px rounded div |
| Progress dots (3) | — | — | CSS-only: 8px circles |
| Submit spinner | `Loader2` | 16px | `text-white animate-spin` |
| Back navigation | `ChevronLeft` | 16px | `text-stone-950` |

### Imagery

- **Photo previews:** All user-uploaded photos display with `object-cover` in viewfinders and `object-contain` in thumbnails. No decorative images in Phase 2.
- **Category icons in duplicate list:** 24px circle background (`bg-stone-100 rounded-full p-1`) with the category icon centered inside, 16px.
- **No gradients on any UI surface** (PRODUCT.md rule). Scanning overlay is an animated background-position, not a static gradient decoration.

---

## States & Edge Cases

### Global states (entire report flow)

| State | Visual | User Action |
|-------|--------|-------------|
| **Logged out** | FAB reads "Sign in to report". Tapping starts Google sign-in flow. Sheet does not open until authenticated. | Tap FAB -> sign in |
| **Auth loading** | FAB shows spinner (`Loader2 animate-spin`), disabled. | Wait |
| **Auth error** | FAB shows "Sign in to report" (reset to logged-out state). Phase 1 sign-in error message appears per existing contract. | Tap FAB -> retry sign-in |
| **Network offline** | Sheet opens normally. Photo step works offline (camera, compression are client-side). Review step: scanning overlay runs until AI call fails (times out) -> silent fallback per D-08. Confirm step: "Submit report" fails -> shows "Couldn't submit..." error. | Retry submit when online |

### Step 1: Photo edge cases

| Edge Case | Behavior |
|-----------|----------|
| Browser doesn't support `capture="environment"` | Show file picker only. No camera button. "Choose from gallery" is the primary input. |
| Camera permission denied | Show file picker as fallback. No error message — "Choose from gallery" becomes the primary action. |
| File > 20MB selected | `browser-image-compression` handles large files gracefully. If compression fails, use original file (may be large — acceptable for hackathon). |
| HEIC file selected on non-Safari browser | `browser-image-compression` with `fileType: 'image/jpeg'` re-encodes. If re-encoding fails, fall back to `heic2any`. If all fails, show "This photo format isn't supported. Try a JPEG or PNG." (only non-silent error in Phase 2). |
| Geolocation times out (>10s) | Pin defaults to current map center. Neighborhood label shows "Mumbai". User can drag pin to correct location. No re-prompting (D-21). |
| Geolocation accuracy > 500m | Pin placed at approximate location. User can drag to refine. No warning — dragging is the correction mechanism. |
| Reverse geocoding fails | Neighborhood label shows "Mumbai" (D-22 fallback). No error message. |
| User drags pin rapidly | Debounced 300ms. Only the final position triggers a geocode call. Intermediate positions are ignored. |

### Step 2: Review edge cases

| Edge Case | Behavior |
|-----------|----------|
| Gemini API key missing or invalid | AI call fails immediately. Fields default empty. Scanning overlay shows briefly then disappears (no 2s delay). "Skip AI" link appears immediately. Silent degradation per D-08. |
| Gemini returns unparseable JSON | Zod `safeParse()` catches it. `JSON.parse()` wrapped in try/catch. Markdown fences stripped before parse. Falls back to FALLBACK_RESULT. Silent. |
| Gemini rate limited (429) | Exponential backoff: 1s, 2s, 4s retries (max 3). If all fail, silent fallback. Scanning overlay shows until last retry fails. |
| Gemini returns valid but empty fields | Fields pre-filled with whatever Gemini returned. If description is empty string, shows placeholder "Describe the issue briefly". |
| User taps "Next" with all fields empty | Next button is disabled when all fields are empty (category unselected AND severity unset AND description empty). At least one field must be filled. |
| User taps "Skip AI" before AI responds | AI request continues in background (no abort), but UI immediately transitions to editable state with empty fields. If AI later returns, results are discarded (user already editing). |
| User edits fields, then taps Back, then Next | Edited fields are preserved (held in React state). Not reverted to AI results. |

### Step 3: Confirm edge cases

| Edge Case | Behavior |
|-----------|----------|
| Nearby API returns error | List shows "Couldn't check for nearby issues." Submit button remains active. Advisory check is best-effort. |
| Nearby API returns 0 issues | Empty state: "No issues nearby. You're the first to report here." |
| Nearby API returns >20 issues | List shows first 20, sorted same-category first then by distance. Warning text: "{total} issues nearby ({sameCount} same category)." List is scrollable. |
| User taps nearby list item | Opens existing Phase 1 pin info window above the sheet. Map pans to that pin. Sheet stays at Confirm step. User can tap Back in the info window to return focus to the sheet. |
| Photo upload to Supabase fails | Submit fails. Error message: "Couldn't upload your photo. Try again." Submit button re-enables. |
| Issue creation API fails | Submit fails. Error message: "Couldn't submit your report. Check your connection and try again." Submit button re-enables. |
| SWR cache mutation fails | Issue is created server-side but map doesn't update. User might not see the new pin immediately. Map refresh (zoom/pan) or page reload fixes. Acceptable for hackathon. |
| User submits with photo but no AI categorization | Photo is uploaded and stored. Category/severity/description are whatever the user entered (or empty defaults). Issue is created normally. |
| User submits with no photo | Should not happen — "Next" from Photo step is disabled without a photo. |

### Sheet lifecycle edge cases

| Edge Case | Behavior |
|-----------|----------|
| User rotates device mid-flow | Sheet re-renders at new viewport dimensions. Step state preserved. Height classes adapt to new viewport. |
| Browser tab hidden during AI processing | AI request continues. When tab becomes visible again, results are displayed (or fallback if timed out). No special handling needed. |
| User rapidly taps Back/Next | Step transitions use a `transitioning` flag. While transitioning, Back/Next taps are ignored (buttons disabled for 250ms). |
| Sheet open, user taps map pin | Map pin info window opens above the sheet. Sheet stays at current step. Pin info window closes when sheet is interacted with. |

---

## Accessibility

### WCAG AA compliance

| Requirement | Implementation |
|-------------|----------------|
| **Color contrast** | Body text on white: `stone-950` (#0A0A0A) = AAA (18.4:1). Amber-500 on white: **not used for text** — amber-600 (#D97706) on white = 4.5:1 (AA). White on amber-500 = AAA (8.0:1). Placeholder text (`stone-400`) not required to meet contrast (supplementary). |
| **Focus indicators** | All interactive elements: `focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2`. Ring is 2px solid amber — visible on all backgrounds. |
| **Keyboard navigation** | Tab order: FAB -> Sheet (handle -> progress dots skipped as non-interactive -> form fields in order -> Back/Next/Submit buttons -> "Skip AI" link -> "Discard" dialog). Tab trapped inside Dialog when open. Esc closes sheet (with confirmation) and dialog. |
| **Screen reader labels** | Every interactive element has `aria-label` or visible label. Progress dots: `aria-label="Step 1 of 3: Photo - current step"`. Nearby list: `role="list"` with `aria-label="Nearby issues"`. Photo input: `aria-label="Take a photo"`. |
| **Live regions** | AI scanning: `aria-live="polite"` on the scanning overlay container — screen reader announces "Analyzing your photo..." on start, "Analysis complete" when done, "Analysis skipped" when Skip AI tapped. Nearby results: `aria-live="polite"` on the nearby count text. Submit status: `aria-live="assertive"` on error message. |
| **Form labels** | All form controls have associated `<label>` elements (via shadcn `Label` component where available, or `aria-labelledby`). |
| **Touch targets** | Minimum 44x44px for all interactive elements (see Spacing section). |
| **Reduced motion** | `prefers-reduced-motion: reduce` honored throughout (see Motion section). |
| **Error identification** | Submit errors: error text appears below the submit button with `role="alert"`. AI errors: no error message (silent degradation per D-08). Compression errors: silent fallback to original file. HEIC errors: visible error message "This photo format isn't supported. Try a JPEG or PNG." as the only non-silent error in Phase 2. |

### Keyboard shortcuts

| Key | Context | Action |
|-----|---------|--------|
| `Escape` | Review/Confirm step | Opens "Discard report?" dialog |
| `Escape` | "Discard report?" dialog open | Closes dialog, returns to step |
| `Enter` | "Discard report?" dialog, focus on Discard | Confirms discard |
| `Escape` | Photo step (no photo yet) | Opens "Discard report?" dialog |

### Screen reader announcements

| Event | Announcement |
|-------|-------------|
| Sheet opens | "Report issue: Step 1 of 3, Take a photo" |
| Step advances | "Step 2 of 3, Review details" |
| AI processing starts | "Analyzing your photo" |
| AI processing done | "Analysis complete. You can edit the suggested details." |
| AI processing skipped | "Analysis skipped. Fill in the details manually." |
| Nearby issues found | "{count} issues found nearby, {sameCount} in the same category." |
| Nearby issues empty | "No issues found nearby." |
| Submit success | "Issue reported. Pin added to map." |
| Submit error | "Couldn't submit your report. Check your connection and try again." |
| Sheet dismissed | "Report cancelled." |

---

## Design Rules Summary

These rules apply across all Phase 2 surfaces and are inherited from Phase 1 design contracts.

1. **No gradients** — PRODUCT.md rule. The scanning overlay uses animated `background-position`, not a static gradient decoration.
2. **No nested cards** — flat layout. The bottom sheet is a single surface. Form fields and nearby list are inline, not card-wrapped.
3. **No new colors** — Phase 2 uses only the Phase 1 palette: stone-50/white backgrounds, amber-500 accent, stone-950/600/400 text, red-600 destructive.
4. **Amber is singular** — only one committed color. The FAB, progress dots, scanning overlay, pulse rings, submit button, and focus rings all use the same amber-500. No secondary accent colors.
5. **Typography lock** — exactly 3 sizes (12/14/16px), exactly 2 weights (400/600). No exceptions. The progress dot active label at 600 weight on 12px is the only style that combines Label size with Heading weight — and only for active state emphasis.
6. **Choreographed motion** — every entrance, exit, and state change has a declared duration and easing (see Motion section). No un-choreographed transitions (`transition-all` forbidden).
7. **The map is the product** — the map remains visible throughout the report flow. The bottom sheet covers at most 70% of the viewport. The map's info windows and heatmap/pin rendering continue to function while the sheet is open.
8. **Action first** — the user can always act: always dismiss, always submit, always skip AI. No blocking surfaces. No forced waits (except the 2s "Skip AI" delay, which has an immediate escape hatch after the delay expires).

---

## Checker Sign-Off

- [ ] Dimension 1 Copywriting: PENDING
- [ ] Dimension 2 Visuals: PENDING
- [ ] Dimension 3 Color: PENDING
- [ ] Dimension 4 Typography: PENDING
- [ ] Dimension 5 Spacing: PENDING
- [ ] Dimension 6 Registry Safety: PENDING

**Approval:** pending





