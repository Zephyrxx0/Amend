---
phase: 3
slug: verification-status-lifecycle
status: draft
shadcn_initialized: true
preset: base-nova (neutral base, cssVariables, lucide icons)
created: 2026-06-29
---

# Phase 3 — UI Design Contract

> Visual and interaction contract for Phase 3 (Verification + Status Lifecycle). Pre-populated from `03-CONTEXT.md` (13 locked decisions), `02-UI-SPEC.md` (inherited Phase 1+2 design system), and REQUIREMENTS.md (13 phase requirements).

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
| `03-CONTEXT.md` | 13 locked decisions: upvote single-tap, inline proximity errors, subtle verified transition, geolocation accuracy gate with mini-map, role-aware info window, claim inline confirmation, 2-step resolve bottom sheet, AI advisory resolve, hide-don't-disable, server guard error codes, reopen/unclaim/admin-verify interactions |
| `02-UI-SPEC.md` | Inherited: spacing scale, typography system (14/12/16 @ 400/600), color contract (60/30/10), motion rules, layout patterns, bottom sheet pattern, progress dots pattern, camera capture + photo preview patterns. Phase 3 extends — does not override. |
| `01-UI-SPEC.md` | Inherited: status pin colors (REPORTED amber, VERIFIED blue, IN_PROGRESS light-blue, RESOLVED green, OVERDUE red), info window w-52 base, chrome layout, z-index stack, font, anti-pattern guardrails |
| `tailwind.config.ts` | Amber palette (#F59E0B with 50-950 scale), Inter font, shadcn CSS variables (neutral base, `--radius: 0.625rem`) |
| `components.json` | Confirmed: `base-nova` style, `lucide` icons, CSS variables enabled, `src/` aliases |
| `constants.ts` | STATUS_PIN_COLORS, CATEGORIES, MUMBAI_CENTER — all carry forward unchanged |
| `PRODUCT.md` | Anti-references: no nested cards, no gradients, no bureaucratic chrome, action first |
| `DESIGN.md` | Committed color rule, choreographed motion, flat layouts |
| `REQUIREMENTS.md` | VERF-01 through VERF-05, STAT-01 through STAT-07, AI-06 |
| `docs/adr/0001-claim-resolve-lifecycle.md` | ADR-0001: Mandatory Claim + AI-verified Resolve |
| `docs/adr/0002-reopen-resolved-issues.md` | ADR-0002: Reopen → Verified (preserves community verification) |

---

## Spacing Scale

Inherited from Phase 1/2 (multiples of 4). Phase 3 adds info-window action spacing and the resolve bottom sheet.

| Token | Value | Usage in Phase 3 |
|-------|-------|------------------|
| xs | 4px | Icon-to-label gap in upvote button, status dot-to-badge gap |
| sm | 8px | Action button gap in info window, mini-map padding, AI comparison badge padding |
| md | 16px | Info window content padding, resolve sheet content padding, confirmation text padding |
| lg | 24px | Info window section breaks, resolve sheet header-to-content gap |
| xl | 32px | Resolve sheet handle area, photo-to-comparison gap |
| 2xl | 48px | Reserved — no use in Phase 3 |
| 3xl | 64px | Reserved — no use in Phase 3 |

**Touch targets (inherited + extended):** All interactive elements have minimum **44×44 px** tap area.

- Upvote button: `min-h-[44px]` via `py-2` padding, full width of info window
- Claim/Resolve/Reopen/Unclaim buttons: `min-h-[44px]` via `py-2`, full width
- Confirm/Cancel inline buttons: `min-h-[44px]`, side-by-side with 8px gap
- Admin "Verify" button: `min-h-[44px]`, separate from upvote button, clearly labeled
- Mini-map pin: draggable with 44×44 px touch hit area (larger than visual pin)
- "Confirm location & upvote" button: `min-h-[44px]` below mini-map
- Resolve sheet camera/gallery buttons: match Phase 2 PhotoStep pattern (`min-h-11`)
- Resolve sheet Back/Confirm buttons: match Phase 2 pattern (`h-11`)
- "Sign in to verify" morph: inherited from Phase 1 (44px via `py-1.5`)

**Info window layout (the action hub for Phase 3):**

- Base width: `w-52` (208px) — inherited from Phase 1
- Expanded width (accuracy mini-map): `max-w-[17rem]` (272px) — expands to fit mini-map
- Height: intrinsic — grows to fit content; max-height unbounded (info window has native overflow)
- Content padding: `px-3 py-2`
- Action button row: `mt-2 pt-2 border-t border-stone-100`
- Confirmation expand: height transition `duration-200 ease-out`

**Resolve sheet chrome layout (inherits Phase 2 Sheet pattern):**

- Sheet handle: centered, 32px wide × 4px tall, rounded-full, `mx-auto mt-3`, bg-stone-300
- Progress dots row: `pt-4 pb-2`, centered horizontally (2 dots for 2-step resolve flow)
- Step content: `px-4` (16px side padding), `pb-6` (24px bottom — accounts for mobile safe area)
- Sheet height: `h-[70vh]` mobile / `h-[68vh]` desktop for Photo step; `h-[55vh]` mobile / `h-[50vh]` desktop for Review step
- Sheet border radius: `rounded-t-2xl` (matches `--radius: 0.625rem` theme)

**Mini-map inside expanded info window:**

- Container: `w-full aspect-[1.5/1] rounded-md overflow-hidden`
- Pin: 10px amber circle (matches map pin style), draggable, centered on user's reported position
- Draggable behavior: finger/pinch drag only (no zoom/pan D-05)
- Instruction text below: 12px Label, stone-600
- Confirm button below instruction: full width, 44px height, amber-100 bg, amber-700 text

---

## Typography

Phase 1's 3-size, 2-weight system is preserved. No new sizes or weights introduced. Phase 3's upvote counts, status badges, confirmation text, and resolve sheet labels use existing roles.

| Role | Size | Weight | Line Height | Tailwind Class | Usage in Phase 3 |
|------|------|--------|-------------|----------------|------------------|
| Body | 14px | 400 | 1.5 | `text-sm font-normal leading-normal` | Upvote button label, claim/resolve/reopen button labels, confirmation body text, AI comparison body text, resolve sheet form text |
| Label | 12px | 400 | 1.4 | `text-xs font-normal leading-tight` | Status badge ("Verified!"), upvote count, proximity error message, "In Progress · Claimed by you" metadata, accuracy correction instructions, AI comparison badge labels, resolve sheet step labels ("Photo", "Review"), resolve sheet title |
| Heading | 16px | 600 | 1.3 | `text-base font-semibold leading-snug` | Resolve sheet step title ("Resolve issue", "Review fix"), info window title (inherited) |

**Anti-pattern guardrails (inherited):**
- No font sizes between the declared steps. No 13px, 15px, 18px.
- No more than 2 weights total across the entire UI (400 + 600).
- No `italic` style. No `underline` (use color contrast for links).
- The "Verified!" badge uses Label size (12px) with Heading weight (600) — same pattern as the Phase 2 active progress dot label (single allowed exception for active/emphatic state).
- Upvote count uses Label size (12px) with regular weight (400), even after increment — the number changes, not its visual weight.
- Confirmation body text: Body size (14px), Regular weight (400), `text-stone-600`.

---

## Color

**Inherits Phase 1's 60/30/10 contract.** Phase 3 introduces no new colors. The amber committed color (#F59E0B) extends to the upvote button, verified badge, accuracy correction UI, and resolve confirm button.

### Surface palette (60/30/10)

| Role | Value | Tailwind Class | Usage |
|------|-------|----------------|-------|
| Dominant (60%) | `#FAFAF9` | `bg-stone-50` | Page background behind the map — inherited from Phase 1, unchanged |
| Secondary (30%) | `#FFFFFF` | `bg-white` | Info window surface, resolve bottom sheet surface, resolve sheet form areas |
| Accent (10%) | `#F59E0B` | `bg-amber-500` / `text-amber-500` / `border-amber-500` | **Reserved for: heatmap intensity · active filter chip · Reported status pin · FAB · focus ring · upvote button (amber-100 bg, amber-700 text — see accent surface rules) · "Verified!" badge (amber-100 bg, amber-600 text) · "Confirm location & upvote" button · resolve "Confirm resolve" button · active progress dot in resolve sheet · AI "⚠ Photos differ" badge (amber tint) · "Sign in to verify" morph (inherited)** |
| Destructive | `#DC2626` | `bg-red-600` / `text-red-600` | **"Release" (unclaim) confirm button and "Reopen" confirm button only** — both are destructive actions that undo progress |

### Amber opacity variants for Phase 3 surfaces

| Surface | Value | Tailwind | Purpose |
|---------|-------|----------|---------|
| Upvote button (default) | `#FEF3C7` bg, `#B45309` text | `bg-amber-100 text-amber-700` | Subtle amber tint — distinct from the solid-amber FAB. Upvote is a secondary community action. |
| Upvote button hover | `#FDE68A` bg | `hover:bg-amber-200` | Slightly more saturated on hover |
| Upvote button (upvoted) | `#FEF3C7` bg, `#92400E` text | `bg-amber-100 text-amber-800` | Darker text + checkmark to indicate completed state |
| Upvoted state (disabled) | Same as upvoted, `opacity-60 cursor-default` | `bg-amber-100/60 text-amber-800/60` | Disabled appearance — still readable, clearly "done" |
| "Verified!" badge bg | `#FEF3C7` | `bg-amber-100` | Amber tint badge background |
| "Verified!" badge text | `#D97706` | `text-amber-600` | Readable amber on amber-100 |
| "Confirm location & upvote" button | `#F59E0B` (100%) | `bg-amber-500 text-white` | Solid amber — primary action in correction flow |
| Resolve "Confirm resolve" button | `#F59E0B` (100%) | `bg-amber-500 text-white` | Solid amber — primary action |
| Resolve confirm button hover | `#D97706` (100%) | `hover:bg-amber-600` | Darker on hover |
| AI "✓ Fix confirmed" badge | `#DCFCE7` bg, `#16A34A` text | `bg-green-100 text-green-600` | Green — positive AI signal. **Not amber.** This is a binary result badge, not a primary action. |
| AI "⚠ Photos differ" badge | `#FEF3C7` bg, `#D97706` text | `bg-amber-100 text-amber-600` | Amber — caution, not error. AI is advisory, not a gate. |
| AI comparison photo border (confirmed) | `#86EFAC` (green-300) | `border-green-300` | Subtle green border on the "After" photo when AI confirms |
| AI comparison photo border (differs) | `#FCD34D` (amber-300) | `border-amber-300` | Subtle amber border on both photos when AI detects differences |
| Focus ring | `#F59E0B` (100%) | `ring-amber-500` | 2px solid ring on keyboard focus — inherited |
| Claim confirm button | `#F59E0B` (100%) | `bg-amber-500 text-white` | Solid amber — primary inline action in info window |
| Claim cancel button | `#E7E5E4` bg | `bg-stone-200 text-stone-700 hover:bg-stone-300` | Neutral — secondary inline action |
| "Release" confirm (destructive) | `#DC2626` (100%) | `bg-red-600 text-white hover:bg-red-700` | Destructive red — unclaim is an undo action |
| "Reopen" confirm (destructive) | `#DC2626` (100%) | `bg-red-600 text-white hover:bg-red-700` | Destructive red — reopen is an undo action |
| Resolve sheet "Back" button | `#0A0A0A` at 100% | `text-stone-950` | Text-only secondary action — inherited pattern |
| Resolve sheet "Next" button | `#0A0A0A` at 100% | `text-stone-950 font-semibold` | Text-only, right-aligned — inherited pattern |
| Mini-map pin | `#F59E0B` (100%) | `bg-amber-500` | Solid amber — consistent with all map pins |
| Mini-map pin border | `#FFFFFF` (100%) | `border border-white` | 1px white border for visibility — inherited from Phase 1 pin pattern |
| Inline confirmation divider | `#E7E5E4` | `border-stone-200` | Subtle separator between action button and confirmation text |
| Sonner toast error | `#DC2626` bg? No — standard Sonner `toast.error()` styling | Sonner default error | Uses Sonner's built-in error toast appearance |
| Sonner toast success (verified) | Standard Sonner `toast.success()` | Sonner default success | Brief success toast on status transitions triggered by the user |

### Text color rules (inherited from Phase 1 + Phase 2)

- Body text on white: `text-stone-950` (#0A0A0A) for AAA contrast
- Secondary text (timestamps, metadata): `text-stone-600` (#57534E)
- Text on amber-500 background (solid buttons): `text-white` (#FFFFFF)
- Amber text on white: always use amber-600 (#D97706) or darker for readable contrast
- Amber text on amber-100: use amber-700 (#B45309) or amber-800 (#92400E) for readable contrast
- Destructive button text: `text-white` on `bg-red-600`
- AI comparison badge text: `text-green-600` on `bg-green-100` (confirmed) or `text-amber-600` on `bg-amber-100` (differs)

### Status pin colors (Phase 1/2 carry-forward — confirmed unchanged)

| Status | Pin Color | Tailwind Class | Context |
|--------|-----------|----------------|---------|
| Reported | `#F59E0B` (amber-500) | `bg-amber-500` | Newly reported, not yet verified |
| Verified | `#2563EB` (blue-600) | `bg-blue-600` | Community-verified (3 upvotes) or admin-verified |
| In Progress | `#60A5FA` (blue-400) | `bg-blue-400` | Claimed by a repairer, work underway |
| Resolved | `#16A34A` (green-600) | `bg-green-600` | Fix confirmed and resolved |
| Overdue | `#DC2626` (red-600) | `bg-red-600` | Past SLA deadline (computed, not stored) |

**Pin color transitions on status change:**
- Reported → Verified: amber-500 → blue-600 (300ms ease-out color transition on SWR revalidation)
- Verified → In Progress: blue-600 → blue-400 (300ms ease-out)
- In Progress → Resolved: blue-400 → green-600 (300ms ease-out)
- Resolved → Verified (reopen): green-600 → blue-600 (300ms ease-out)
- In Progress → Verified (unclaim): blue-400 → blue-600 (300ms ease-out)

---

## Copywriting Contract

Every piece of user-facing text in Phase 3. The planner and executor MUST use these exact strings. Phase 1 & 2 copywriting is inherited; only new strings are listed. Phase 3 adds the most copy of any phase due to the role-aware action hub.

### Info Window — Upvote (all roles, any status except RESOLVED)

| Element | Copy |
|---------|------|
| Upvote button (not yet upvoted) | "Upvote" |
| Upvote button (already upvoted) | "Upvoted ✓" |
| Upvote count display | "{n} upvotes" |
| 3rd upvote — auto-verified badge | "Verified!" |
| Proximity error (user >500m) | "Move closer to verify (within 500m)" |
| Sign-in morph (unauthenticated) | "Sign in to verify" (inherited from Phase 1) |

### Info Window — Geolocation Accuracy Correction (appears when accuracy > 500m)

| Element | Copy |
|---------|------|
| Correction heading | "GPS is inaccurate" |
| Correction body | "Move the pin to your location." |
| Confirm location button | "Confirm location & upvote" |

### Info Window — Claim (Repairer on Verified issue)

| Element | Copy |
|---------|------|
| Claim button (pre-claim) | "Claim this issue" |
| Claim confirmation body | "Take responsibility for this {category}?" |
| Claim confirm button | "Confirm" |
| Claim cancel button | "Cancel" |
| Claimed state metadata | "In Progress · Claimed by you" |

### Info Window — Resolve (Claiming Repairer on In Progress issue)

| Element | Copy |
|---------|------|
| Resolve button | "Resolve" |

### Info Window — Unclaim (Claiming Repairer on In Progress issue)

| Element | Copy |
|---------|------|
| Unclaim button | "Unclaim" |
| Unclaim confirmation body | "Release this issue? It will return to Verified." |
| Unclaim confirm button | "Release" |
| Unclaim cancel button | "Cancel" |

### Info Window — Reopen (Reporter, Resolving Repairer, or Admin on Resolved issue)

| Element | Copy |
|---------|------|
| Reopen button | "Reopen" |
| Reopen confirmation body | "Reopen this issue? It will return to Verified." |
| Reopen confirm button | "Reopen" |
| Reopen cancel button | "Cancel" |

### Info Window — Admin Verify (Admin on Reported issue)

| Element | Copy |
|---------|------|
| Admin verify button | "Verify" |
| Admin verify aria-label | "Admin verify — promote to Verified" |

### Resolve Bottom Sheet — Step 1: Photo

| Element | Copy |
|---------|------|
| Step 1 label (progress dot) | "Photo" |
| Step 1 title | "Resolve issue" |
| Camera button | "Take photo" |
| Gallery button | "Choose from gallery" |
| Photo preview "Retake" button | "Retake" |
| "Optimizing..." overlay | "Optimizing..." (reused from Phase 2) |
| Next button | "Next" |
| Back button | "Back" |

### Resolve Bottom Sheet — Step 2: AI Comparison + Confirm

| Element | Copy |
|---------|------|
| Step 2 label (progress dot) | "Review" |
| Step 2 title | "Review fix" |
| Before photo label | "Before" |
| After photo label | "After" |
| AI comparison — fix confirmed badge | "✓ Fix confirmed" |
| AI comparison — photos differ badge | "⚠ Photos differ" |
| AI comparison — fix confirmed body | "The resolution photo appears to show the issue has been fixed." |
| AI comparison — photos differ body | "The photos look different. You can still confirm if you're sure the fix is complete." |
| Confirm resolve button | "Confirm resolve" |
| Submitting state | "Resolving..." (button disabled, shows spinner) |
| Back button | "Back" |

### Discard resolution confirmation (reuses Phase 2 pattern)

| Element | Copy |
|---------|------|
| Dialog title | "Discard resolution?" |
| Dialog body | "Your photo and review will not be saved." |
| Discard button (destructive) | "Discard" |
| Cancel button | "Keep editing" |

### Toast notifications (Sonner, server-side guard errors per D-11)

| Error Code | Toast Copy |
|-----------|------------|
| `UPVOTE_TOO_FAR` | "Move closer to verify — you must be within 500m." |
| `UPVOTE_ALREADY_CAST` | "You've already verified this issue." |
| `ISSUE_ALREADY_CLAIMED` | "Another repairer has already claimed this issue." |
| `ISSUE_NOT_VERIFIED` | "This issue must be verified before claiming." |
| `NOT_YOUR_ISSUE` | "You can only release issues you've claimed." |
| `ISSUE_NOT_IN_PROGRESS` | "This issue is no longer in progress." |
| `CANNOT_REOPEN` | "You don't have permission to reopen this issue." |
| `PHOTO_REQUIRED` | "A resolution photo is required to resolve this issue." |
| Server/network error (generic) | "Something went wrong. Check your connection and try again." |
| Status transition success (upvote verified) | "Upvoted! {n}/3 to verify." (shown for upvotes 1 and 2 only; 3rd upvote transitions with "Verified!" inline badge instead — no toast) |
| Status transition success (claimed) | "Issue claimed. It's now in your queue." |
| Status transition success (resolved) | "Issue resolved. Thank you for fixing this!" |
| Status transition success (reopened) | "Issue reopened and returned to Verified." |

### Empty states (info window)

| Element | Copy |
|---------|------|
| No upvotes yet | "0 upvotes" (plain text, 12px Label, stone-600) |
| No actions available (unauthenticated, Reported) | "Sign in to verify" button morph — inherited |

### Anti-pattern guardrails (inherited from Phase 1/2 + Phase 3 extensions)

- No exclamation marks in UI text except the single "Verified!" badge (one deliberate exception per D-03). No "Hey!", "Oops!", "Whoops!".
- No emoji in body text (per developer policy). UI icons only.
- No "Please" in error messages. Direct copy: "Move closer to verify" not "Please move closer to verify."
- No all-caps body text. Use sentence case.
- Truncation: issue titles in info window truncated with `…` (single Unicode ellipsis), max 2 lines (`line-clamp-2`).
- Dynamic values ({category}, {n}) computed at runtime.
- Toast messages: max 2 lines. Brief. Problem first, action second. No punctuation at end of a single-line toast.
- Confirmation body text: one sentence. Direct. Explain the consequence, not the mechanism.

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | Sheet, Button, Dialog, Badge, Sonner | not required |
| Third-party | **none** | n/a — no third-party blocks declared |

### Phase 3 component inventory

**Newly installed (Phase 3 only):**

| Component | Install Command | Purpose | Already Installed? |
|-----------|----------------|---------|-------------------|
| Sonner | `npx shadcn add sonner` | Toast notifications for server-side guard errors (D-11) | No — must install in Wave 0 |

**Carry-forward from Phase 1/2 (already installed):**

| Component | Purpose in Phase 3 |
|-----------|-------------------|
| Sheet | Resolve bottom sheet — 2-step flow (Photo → AI Review). Inherits Phase 2 multi-step sheet pattern. |
| Button | Upvote, Claim, Resolve, Unclaim, Reopen, Verify buttons in info window. Confirm/Cancel buttons. Resolve sheet Back/Next/Confirm buttons. |
| Dialog | "Discard resolution?" confirmation dialog (reuses Phase 2 pattern) |
| Badge | "Verified!" status badge in info window. AI comparison result badges ("✓ Fix confirmed", "⚠ Photos differ"). |
| Avatar | User menu — unchanged from Phase 1 |
| ToggleGroup | Filter chips — unchanged from Phase 1 |
| Skeleton | AI comparison loading placeholder in resolve Review step |
| Select | Not used in Phase 3 (no category/severity selection — resolve flow has no categorization) |
| Textarea | Not used in Phase 3 |

**Not used in Phase 3 (carry-forward only):**
- Popover, DropdownMenu, Tooltip, Separator — installed but no Phase 3 consumer

**Registry safety note:** All components are from the shadcn official registry (`@shadcn`). No third-party registries or blocks are used. Sonner is the standard shadcn toast library (uses the `sonner` npm package under the hood). No `npx shadcn view --registry <url>` runs needed.

---

## Motion

Phase 3 inherits all Phase 1/2 motion rules. New motion for upvote, status transitions, info window expansions, and the resolve sheet is choreographed within the existing system.

### Phase 3 motion triggers

| Trigger | Motion | Duration | Easing |
|---------|--------|----------|--------|
| **Upvote tap** | Button text changes to "Upvoted ✓" instantly. Upvote count increments with a brief number scale pulse: scale 1 → 1.15 → 1. Background tint shifts: amber-100 → amber-100 (no change for upvoted). Checkmark icon fades in (opacity 0 → 1). | 200ms | ease-out |
| **3rd upvote → Verified badge** | "Verified!" badge slides up from below the button: translateY(8px) → 0, opacity 0 → 1. Status dot color transitions amber → blue (300ms). No page-level animation. | 300ms (dot), 250ms (badge) | ease-out |
| **Proximity error appear** | Error text fades in below the upvote button: opacity 0 → 1, translateY(-4px) → 0. Upvote button becomes non-interactive (cursor-default, opacity-60). | 200ms | ease-out |
| **Info window expand (accuracy mini-map)** | Info window width transitions: 208px → 272px. Mini-map scales in: 0.95 → 1, opacity 0 → 1. Instruction text and confirm button fade in with 100ms stagger after mini-map. | 250ms (width), 200ms (mini-map scale), 150ms stagger (text+button) | ease-out |
| **Info window contract (accuracy resolved)** | Reverse of expand. Mini-map scales out, width returns to 208px. | 200ms | ease-in |
| **Mini-map pin drag** | Pin follows finger instantly — no animation, no easing. Direct manipulation. | 0ms | — |
| **Claim confirmation expand** | Info window height grows to accommodate confirmation text + Confirm/Cancel buttons. Content slides in: translateY(-4px) → 0, opacity 0 → 1. | 200ms | ease-out |
| **Claim confirm → "In Progress" state** | Claim button replaced by "Resolve" + "Unclaim" buttons. Metadata updates to "In Progress · Claimed by you". Content crossfades: old opacity 1 → 0, new opacity 0 → 1. Status dot color transitions blue-600 → blue-400. | 250ms (crossfade), 300ms (dot color) | ease-out |
| **Unclaim/Reopen confirmation expand** | Same as claim confirmation pattern: height grows, content fades in. | 200ms | ease-out |
| **Unclaim confirm → revert to Verified** | "Resolve"/"Unclaim" buttons replaced by "Claim this issue" (for repairer). Metadata reverts. Status dot color transitions blue-400 → blue-600. | 250ms (crossfade), 300ms (dot color) | ease-out |
| **Reopen confirm → revert to Verified** | Info window updates to show Verified state with upvote button. Status dot color transitions green-600 → blue-600. | 250ms (crossfade), 300ms (dot color) | ease-out |
| **Resolve sheet open** | Same as Phase 2 report sheet: slide up from bottom `translateY(100%)` → `translateY(0)`, opacity 0 → 1. Backdrop: opacity 0 → 0.5, blur 0 → 4px. | 300ms | `cubic-bezier(0.32, 0.72, 0, 1)` |
| **Resolve sheet close** | Slide down: `translateY(0)` → `translateY(100%)`, opacity 1 → 0. | 200ms | ease-in |
| **Resolve step transition (forward)** | Content slides left → out, new content slides right → in. 16px horizontal shift. Opacity crossfade. Same as Phase 2 step transition. | 250ms | ease-out |
| **Resolve step transition (backward)** | Reverse of forward. | 250ms | ease-out |
| **Resolve progress dot active** | Scale 1 → 1.3 → 1, amber fill instant. Same as Phase 2 progress dots. | 200ms | ease-out |
| **AI comparison result appear** | Badge fades in and scales slightly: opacity 0 → 1, scale 0.9 → 1. Photo borders transition to result color (green-300 or amber-300). Comparison body text fades in. | 300ms (badge), 200ms (border), 150ms stagger (text) | ease-out |
| **AI comparison loading** | Two skeleton rectangles pulse (representing "Before" and "After" photos). Standard shadcn pulse: opacity 100% ↔ 50%. Body text placeholder skeleton below. | 1.5s per cycle | ease-in-out (loop) |
| **Resolve → sheet close** | Sheet slides down with 100ms delay after server confirms resolve. Pin animation: scale 0 → 1.1 → 1 (bounce), green color. Pin color transitions blue-400 → green-600 during the bounce. | 400ms (pin), 200ms (sheet) | `cubic-bezier(0.34, 1.56, 0.64, 1)` (pin bounce), ease-in (sheet) |
| **Sonner toast enter** | Slide in from top-right: translateX(16px) → 0, opacity 0 → 1. | 200ms | ease-out |
| **Sonner toast exit** | Reverse of enter. | 150ms | ease-in |
| **Sonner toast dismiss** | Auto-dismiss after 4 seconds for success, 6 seconds for error. | — | — |
| **Info window close → reopen** | If user closes info window and reopens it (on the same pin), no animation replay for already-shown states (upvoted, claimed). Fresh state from SWR revalidation renders instantly. | 0ms | — |
| **SWR revalidation → pin color update** | When SWR fetches updated issue data after a server mutation, pin colors transition smoothly. Applied as CSS `transition: background-color 300ms ease-out` on the pin div. | 300ms | ease-out |

### Inherited Phase 1/2 motion (unchanged)

All Phase 1/2 motion rules carry forward: filter chip hover/active, user menu open/close, FAB show/hide, focus ring, heatmap data update interpolation, page entrance (none), and every motion listed in `02-UI-SPEC.md` Motion section.

### Anti-pattern guardrails (inherited + extended)

- No parallax. No bouncing (except the deliberate resolve pin bounce — the second bounce in the app after the new-report pin bounce from Phase 2).
- No spring physics (use cubic-bezier for all transitions).
- No `transition-all` — always specify the property being animated.
- No animation that runs longer than 400ms (resolve pin bounce is the maximum at 400ms; info window expand is 250ms).
- `prefers-reduced-motion: reduce` honored — all transitions collapse to `0ms`. Status badges appear instantly. Pin color changes are instant. Resolve sheet appears instantly (no slide). AI comparison badge appears instantly. Sonner toasts appear instantly.
- No motion that depends on user scroll position (map is the only scrollable surface, handled by Google Maps).
- The mini-map pin drag is direct manipulation — no inertia, no spring-back, no animation.

---

## Layout

All Phase 3 surfaces extend the existing map-first layout. The map remains the primary surface. The info window is the action hub. The resolve bottom sheet overlays the map.

### Desktop (≥ 1024px)

```
+====================================================================+
|  [Map fills viewport]                                              |
|                                                                    |
|  +----------------------------------------+  +------------------+  |
|  | [Pothole] [Streetlight] [Garbage] ... |  | [Avatar v]       |  |  <- Phase 1 chrome, unchanged
|  +----------------------------------------+  +------------------+  |
|                                                                    |
|                                                                    |
|                                                                    |
|                       +-------------------+                        |
|                       | Info Window       |                        |  <- Phase 3 action hub
|                       | (w-52 or w-72)    |                        |     z-20, anchored to pin
|                       |                   |                        |
|                       | [Status dot] Cat  |                        |
|                       | Issue Title       |                        |
|                       | [Photo]           |                        |
|                       | Reported 3d ·     |                        |
|                       | 2/3 upvotes       |                        |
|                       | ─────────────     |                        |
|                       | [Upvote]          |  <- citizen            |
|                       | or                                     |
|                       | [Claim this issue]|  <- repairer          |
|                       | or                                     |
|                       | [Resolve][Unclaim]|  <- claiming repairer |
|                       | or                                     |
|                       | [Reopen]          |  <- reporter/repairer |
|                       | or                                     |
|                       | [Verify] [Upvote] |  <- admin             |
|                       | [Verified!]       |  <- after 3 upvotes |
|                       +-------------------+                        |
|                                                                    |
|                                                    +-----------+  |
|                                                    | [+ Report]|  |  <- FAB: bottom-right, z-20
|                                                    +-----------+  |
|                                                                    |
|  +~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~+  |
|  | . . .                                          <- sheet handle  |  |
|  |  O---O    Photo / Review                      <- 2 progress dots|
|  |                                                                |  |
|  |  Step 1: camera viewfinder + photo preview + "Next"            |  |
|  |  Step 2: before/after photos + AI badge + "Confirm resolve"    |  |
|  |                                                                |  |
|  +~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~+  |
|  <- resolve bottom sheet (same as Phase 2 report sheet, z-30)        |
+====================================================================+
```

- Info window: Google Maps `InfoWindow`, anchored to the pin. Width: `w-52` (208px) default, expands to `max-w-[17rem]` (272px) for accuracy mini-map.
- FAB: `fixed bottom-8 right-8 z-20` — hides when resolve sheet is open (same pattern as Phase 2).
- Resolve sheet: `fixed bottom-0 left-0 right-0 z-30` — uses Phase 2 Sheet pattern.
- Z-index stack: `z-0` (map) → `z-10` (chip row + user menu) → `z-20` (FAB + info window) → `z-30` (resolve sheet) → `z-50` (dialog, Sonner toast).

### Tablet (640–1023px)

Same as desktop. Info window width scales proportionally. Resolve sheet: `h-[68vh]` (Photo) / `h-[50vh]` (Review).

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
|  +------------------+   |
|  | Info Window      |   |  <- bottom-anchored or pin-anchored
|  | (w-52 or w-72)   |   |     z-20
|  |                  |   |
|  | [Status] Cat     |   |
|  | Title            |   |
|  | [Photo]          |   |
|  | Meta · Upvotes   |   |
|  | ─────────────    |   |
|  | [Upvote]         |   |
|  +------------------+   |
|                         |
|        +--------+       |
|        | [+ Rep] |      |  <- FAB: bottom-center, z-20
|        +--------+       |
|                         |
|  +~~~~~~~~~~~~~~~~~~~~~+|
|  | . . .    <- handle   ||
|  | O-O  Photo/Review    ||
|  |                      ||
|  | [Resolve step]       ||
|  |                      ||
|  +~~~~~~~~~~~~~~~~~~~~~+|
+=========================+
```

- Info window on mobile: Google Maps `InfoWindow` adjusts position automatically to stay visible. No custom mobile layout needed — Google Maps handles this natively.
- Resolve sheet: `h-[70vh]` for Photo step, `h-[55vh]` for Review step. `rounded-t-2xl`, full width.
- FAB: centers horizontally on mobile (inherited from Phase 2).

### Info window states matrix

The info window renders different action buttons based on issue status, user role, and user proximity. This is the central UI contract for Phase 3.

| Issue Status | User Role | Proximity | Already Upvoted? | Actions Shown |
|-------------|-----------|-----------|-----------------|---------------|
| REPORTED | Citizen | <500m, accuracy OK | No | [Upvote] |
| REPORTED | Citizen | <500m, accuracy OK | Yes | [Upvoted ✓] (disabled) |
| REPORTED | Citizen | <500m, accuracy >500m | No | (mini-map expands) → [Confirm location & upvote] |
| REPORTED | Citizen | >500m | — | [Move closer to verify (within 500m)] (non-interactive text) |
| REPORTED | Repairer | <500m | No | [Upvote] |
| REPORTED | Repairer | >500m | — | [Move closer to verify (within 500m)] |
| REPORTED | Admin | any | — | [Verify] [Upvote] (Verify bypasses proximity/upvote requirements) |
| REPORTED | Unauthenticated | — | — | [Sign in to verify] (morph button) |
| VERIFIED | Citizen | <500m | — | N/A — already verified. Shows upvote count "3/3 ✓" + [Verified!] badge. No action buttons (per D-10: hide invalid actions). |
| VERIFIED | Repairer | — | — | [Claim this issue] + shows upvote count |
| VERIFIED | Admin | — | — | [Claim this issue] |
| VERIFIED | Unauthenticated | — | — | [Sign in to verify] (morph button) |
| IN_PROGRESS | Claiming Repairer | — | — | [Resolve] [Unclaim] + "In Progress · Claimed by you" |
| IN_PROGRESS | Other Repairer | — | — | N/A — no actions (per D-10). Shows "In Progress · Claimed by [name]" |
| IN_PROGRESS | Citizen / Admin | — | — | N/A — no actions (per D-10). Shows "In Progress · Claimed by [name]" |
| IN_PROGRESS | Unauthenticated | — | — | [Sign in to verify] (morph button) |
| RESOLVED | Reporter | — | — | [Reopen] |
| RESOLVED | Resolving Repairer | — | — | [Reopen] |
| RESOLVED | Admin | — | — | [Reopen] |
| RESOLVED | Other Citizen / Repairer | — | — | N/A — no actions (per D-10) |
| RESOLVED | Unauthenticated | — | — | [Sign in to verify] (morph button) |

**Notes on the matrix:**
- "Proximity" is checked in real-time via browser geolocation when the info window opens.
- Accuracy check (VERF-03) gates the upvote button: if accuracy > 500m, the mini-map correction flow appears instead of the upvote button.
- Admin "Verify" action is always visible on REPORTED issues (regardless of upvote count or proximity). It always transitions directly to VERIFIED.
- The "3rd upvote → Verified" transition happens server-side after the 3rd unique user upvotes. The info window updates on the next SWR revalidation.
- Resolved issues show no upvote button (per D-10 — upvoting a resolved issue is invalid).

---

## Information Architecture

This section documents every UI surface Phase 3 creates or modifies. Layout is described top-to-bottom within each surface.

---

### Surface 1: Info Window — Standard State (REPORTED, Citizen, eligible to upvote)

**Trigger:** Citizen taps a Reported pin within 500m with acceptable geolocation accuracy, and has not yet upvoted.

**Layout (top to bottom):**

```
+------------------------------------------+
| [●]  Pothole                              |  <- status dot + category name (Label 12px, stone-500)
|                                           |
| Pothole on SV Road                        |  <- title (Heading 16px/600)
| Bandra West, Mumbai                       |  <- subtitle (Label 12px, stone-600)
|                                           |
| +--------------------------------------+  |
| | [Photo: 16:9, rounded-md]            |  |
| +--------------------------------------+  |
|                                           |
| Reported 3 days ago · 2 upvotes           |  <- metadata (Label 12px, stone-600)
|                                           |
| ───────────────────────────────────────   |  <- divider (border-stone-100)
|                                           |
| [        Upvote        ]                  |  <- full-width button: amber-100 bg, amber-700 text
|                                           |     Body 14px/400, min-h-[44px], rounded
+------------------------------------------+

Width: w-52 (208px)
```

**States:**

1. **Initial (not upvoted):**
   - Upvote button: `bg-amber-100 text-amber-700`, "Upvote" label, `ThumbsUp` icon (16px) inline left of text.
   - Upvote count: "2 upvotes" (12px Label, stone-600).
   - Status dot: amber-500 (#F59E0B).

2. **Tap upvote (optimistic):**
   - Button instantly changes to "Upvoted ✓" (`bg-amber-100 text-amber-800`, cursor-default, no hover effect).
   - Upvote count increments to "3 upvotes".
   - Server Action fires in background. SWR revalidates.
   - If server returns error (e.g., `UPVOTE_ALREADY_CAST`, `UPVOTE_TOO_FAR`): revert button to "Upvote" state, show Sonner toast with error message, revert count.

3. **3rd upvote → Verified (server-side transition):**
   - On next SWR revalidation after the 3rd unique upvote, the info window updates:
     - Upvote count: "3/3 upvotes ✓".
     - "Verified!" badge appears below the upvote button: `bg-amber-100 text-amber-600`, Label 12px/600, rounded.
     - Status dot color transitions from amber-500 to blue-600.
     - "Verified!" badge slides in from translateY(8px), opacity 0→1, 250ms ease-out.
   - Pin on map changes color on next SWR revalidation.
   - No toast for the 3rd upvote (the "Verified!" badge IS the notification per D-03).

4. **Already upvoted (info window reopened):**
   - Button shows "Upvoted ✓" immediately (state from SWR cache).
   - No animation on reopen — instant render.

---

### Surface 2: Info Window — Proximity Error State

**Trigger:** Citizen taps a Reported pin but is >500m from the issue.

**Layout (top to bottom):**

```
+------------------------------------------+
| [●]  Pothole                              |
|                                           |
| Pothole on SV Road                        |
| Bandra West, Mumbai                       |
|                                           |
| +--------------------------------------+  |
| | [Photo]                              |  |
| +--------------------------------------+  |
|                                           |
| Reported 3 days ago · 2 upvotes           |
|                                           |
| ───────────────────────────────────────   |
|                                           |
| Move closer to verify (within 500m)       |  <- proximity error (Label 12px, stone-600, italic style exception for inline error)
|                                           |     Centered, no icon. Quiet — not a warning.
+------------------------------------------+
```

**States:**
- Upvote button is **not shown** at all (per D-02: "The upvote button stays in 'Sign in to verify' state (or upvotable state)." — However, D-10 overrides: "Hide invalid actions." For a logged-in user who is too far, the action is hidden, not disabled. The proximity error text explains why.
- Wait — re-reading D-02 carefully: "The upvote button stays in 'Sign in to verify' state (or upvotable state). No blocking modal, no toast." This means for unauthenticated users, show "Sign in to verify." For authenticated users who are too far, show the proximity message instead of the button.
- Correct interpretation: For authenticated users >500m: hide upvote button, show "Move closer to verify (within 500m)" text. For unauthenticated users: show "Sign in to verify" button morph regardless of proximity (they need to sign in first).

---

### Surface 3: Info Window — Accuracy Correction (Mini-Map State)

**Trigger:** Citizen taps a Reported pin within 500m but browser geolocation accuracy is >500m (VERF-03).

**Layout (top to bottom):**

```
+------------------------------------------+    <- width expands from w-52 to max-w-[17rem] (272px)
| [●]  Pothole                              |
|                                           |
| Pothole on SV Road                        |
| Bandra West, Mumbai                       |
|                                           |
| ───────────────────────────────────────   |
|                                           |
| GPS is inaccurate                         |  <- heading (Label 12px/600, stone-800)
| Move the pin to your location.            |  <- body (Label 12px/400, stone-600)
|                                           |
| +--------------------------------------+  |
| |                                      |  |
| |     [Mini-Map: 1.5:1 aspect]         |  |  <- mini-map container: rounded-md, overflow-hidden
| |                                      |  |     Read-only except for draggable amber pin
| |           [●]  <- amber pin          |  |     Pin: 10px circle, bg-amber-500, border-white
| |                                      |  |     Draggable via touch/click-drag (D-05)
| |                                      |  |
| +--------------------------------------+  |
|                                           |
| [  Confirm location & upvote  ]           |  <- full-width button: bg-amber-500 text-white
|                                           |     Body 14px/400, min-h-[44px], rounded
+------------------------------------------+
```

**States:**

1. **Initial (accuracy >500m detected):**
   - Info window expands width from 208px to 272px (250ms ease-out).
   - Mini-map appears: uses a lightweight map implementation (static tile with CSS-positioned pin, or simplified Google Maps instance — agent discretion per CONTEXT.md).
   - Pin is centered at the user's reported geolocation position.
   - "Confirm location & upvote" button is active immediately.

2. **User drags pin:**
   - Pin follows finger/cursor directly (no animation, direct manipulation).
   - No zoom/pan available (D-05: "read-only aside from pin dragging").
   - Lat/lng are captured from the pin's final position on `dragend`.

3. **User taps "Confirm location & upvote":**
   - Captured lat/lng are used for the upvote proximity check (server-side Haversine from the confirmed location to the issue).
   - Mini-map contracts out (200ms ease-in), width returns to 208px.
   - Upvote button appears (standard Surface 1 state) with the confirmed location.
   - If upvote succeeds: button shows "Upvoted ✓", count increments.
   - If server still rejects proximity: toast `UPVOTE_TOO_FAR` — "Move closer to verify — you must be within 500m."

4. **User closes info window without confirming:**
   - No location is saved. Reopening the info window re-requests geolocation and may trigger the accuracy flow again.

---

### Surface 4: Info Window — Claim State (Repairer on VERIFIED)

**Trigger:** Repairer taps a Verified pin.

**Layout (top to bottom):**

```
+------------------------------------------+
| [●]  Pothole                              |  <- blue-600 status dot
|                                           |
| Pothole on SV Road                        |
| Bandra West, Mumbai                       |
|                                           |
| +--------------------------------------+  |
| | [Photo]                              |  |
| +--------------------------------------+  |
|                                           |
| Verified 1 day ago · 3/3 upvotes ✓        |  <- metadata
|                                           |
| ───────────────────────────────────────   |
|                                           |
| [     Claim this issue     ]              |  <- full-width button: bg-amber-500 text-white
|                                           |     Body 14px/600, min-h-[44px], rounded
+------------------------------------------+
```

**States:**

1. **Initial (Verified, not yet claimed):**
   - "Claim this issue" button: solid amber (`bg-amber-500 text-white`), primary action.
   - Status dot: blue-600.

2. **Tap "Claim this issue":**
   - Button area transitions to confirmation state (200ms height expand, content fade-in).
   - Confirmation layout:

```
+------------------------------------------+
| ... (issue details same as above) ...     |
|                                           |
| ───────────────────────────────────────   |
|                                           |
| Take responsibility for this Pothole?     |  <- confirmation body (Body 14px/400, stone-700, centered)
|                                           |
| [  Cancel  ]  [  Confirm  ]               |  <- side-by-side buttons, 8px gap
|  bg-stone-200   bg-amber-500              |     min-h-[44px], equal width
|  text-stone-700 text-white                |
+------------------------------------------+
```

3. **Tap "Confirm":**
   - Server Action fires to claim the issue.
   - On success: info window transitions to In Progress state (Surface 5).
   - On error (`ISSUE_ALREADY_CLAIMED`, `ISSUE_NOT_VERIFIED`): Sonner toast with error message. Buttons revert to pre-confirmation state.

4. **Tap "Cancel":**
   - Confirmation text and buttons contract out (200ms ease-in). "Claim this issue" button returns.

---

### Surface 5: Info Window — In Progress State (Claiming Repairer)

**Trigger:** Claiming repairer taps their In Progress issue pin.

**Layout (top to bottom):**

```
+------------------------------------------+
| [●]  Pothole                              |  <- blue-400 status dot (light blue = In Progress)
|                                           |
| Pothole on SV Road                        |
| Bandra West, Mumbai                       |
|                                           |
| +--------------------------------------+  |
| | [Photo]                              |  |
| +--------------------------------------+  |
|                                           |
| In Progress · Claimed by you              |  <- metadata (Label 12px, stone-600)
|                                           |
| ───────────────────────────────────────   |
|                                           |
| [        Resolve         ]                |  <- full-width button: bg-amber-500 text-white
|                                           |     Body 14px/600, min-h-[44px], rounded
|                                           |
| [        Unclaim         ]                |  <- full-width button: bg-stone-100 text-stone-700
|                                           |     Body 14px/400, min-h-[44px], rounded
|                                           |     hover:bg-stone-200
+------------------------------------------+
```

**States:**

1. **Initial:**
   - Two buttons stacked vertically with 8px gap.
   - "Resolve": primary (solid amber).
   - "Unclaim": secondary (stone-100, subtle).

2. **Tap "Resolve":**
   - Opens the Resolve Bottom Sheet (Surface 7).

3. **Tap "Unclaim":**
   - Expands to inline confirmation (same pattern as claim confirmation):

```
+------------------------------------------+
| ...                                   ... |
| ───────────────────────────────────────   |
|                                           |
| Release this issue?                       |  <- confirmation body
| It will return to Verified.               |
|                                           |
| [  Cancel  ]  [  Release  ]               |  <- side-by-side buttons
|  bg-stone-200   bg-red-600                |     Release is destructive red
|  text-stone-700 text-white                |
+------------------------------------------+
```

4. **Tap "Release" (unclaim confirm):**
   - Server Action fires. On success: info window reverts to Verified state (Surface 4 — "Claim this issue" button returns, status dot transitions blue-400 → blue-600).
   - On error (`NOT_YOUR_ISSUE`): Sonner toast. Buttons revert.

---

### Surface 6: Info Window — Resolved State with Reopen

**Trigger:** Reporter, resolving repairer, or admin taps a Resolved pin.

**Layout (top to bottom):**

```
+------------------------------------------+
| [●]  Pothole                              |  <- green-600 status dot
|                                           |
| Pothole on SV Road                        |
| Bandra West, Mumbai                       |
|                                           |
| +--------------------------------------+  |
| | [Original Photo]                     |  |
| +--------------------------------------+  |
|                                           |
| Resolved 2 days ago                       |  <- metadata
|                                           |
| ───────────────────────────────────────   |
|                                           |
| [        Reopen          ]                |  <- full-width button: bg-stone-100 text-stone-700
|                                           |     Body 14px/400, min-h-[44px], rounded
|                                           |     hover:bg-stone-200
+------------------------------------------+
```

**States:**

1. **Tap "Reopen":**
   - Expands to inline confirmation:

```
+------------------------------------------+
| ...                                   ... |
| ───────────────────────────────────────   |
|                                           |
| Reopen this issue?                        |  <- confirmation body
| It will return to Verified.               |
|                                           |
| [  Cancel  ]  [  Reopen  ]                |  <- side-by-side buttons
|  bg-stone-200   bg-red-600                |     Reopen is destructive red
|  text-stone-700 text-white                |
+------------------------------------------+
```

2. **Tap "Reopen" (confirm):**
   - Server Action fires. On success: info window transitions to Verified state. Status dot transitions green-600 → blue-600. Pin on map changes color.
   - On error (`CANNOT_REOPEN`): Sonner toast. Buttons revert.

---

### Surface 7: Resolve Bottom Sheet — Step 1: Photo

**Purpose:** Capture or select resolution photo. Same pattern as Phase 2 PhotoStep but simpler — no location pin (issue location is fixed), no reverse geocoding.

**Layout (top to bottom):**

```
+--------------------------------------------------+
|  [---]              <- drag handle                |
|                                                    |
|  (O)---(O)         <- 2 progress dots              |
|  Photo  Review     <- step labels                  |
|                                                    |
|  Resolve issue     <- step title (Heading 16px/600) |
|                                                    |
|  +----------------------------------------------+  |
|  |                                               |  |
|  |  [Camera Viewfinder / Photo Preview]           |  |
|  |  Video: object-cover, rounded-lg, bg-stone-100 |  |
|  |  Photo preview: object-contain, rounded-lg     |  |
|  |                                               |  |
|  +----------------------------------------------+  |
|                                                    |
|  [Take photo]  [Choose from gallery]  [Retake]     |
|                                                    |
|  +----------------------------------------------+  |
|  |                              [Next]           |  |
|  +----------------------------------------------+  |
+--------------------------------------------------+
```

**States:**

1. **Initial (no photo):**
   - Camera viewfinder visible. "Take photo" (primary, amber) and "Choose from gallery" (secondary) buttons.
   - "Next" disabled until photo captured.
   - "Back" button: visible but pressing it with no photo closes the sheet immediately (via "Discard resolution?" dialog if photo was captured and then retaken).

2. **Photo captured/selected:**
   - Viewfinder replaced by photo preview.
   - "Retake" replaces "Take photo".
   - "Optimizing..." overlay during compression (reuses Phase 2 pattern).
   - "Next" becomes active: `bg-amber-500 text-white`.

3. **Compression:**
   - Same as Phase 2: `browser-image-compression`, <500KB JPEG, max 1920px, quality 0.75.
   - "Optimizing..." overlay shown during compression.
   - Failure: use original file silently.

**Camera vs gallery:** Same as Phase 2 D-17 pattern. Mobile: `<input capture="environment">` for camera, separate input for gallery. Desktop: file picker.

---

### Surface 8: Resolve Bottom Sheet — Step 2: AI Comparison + Confirm

**Purpose:** Display AI comparison between original and resolution photos, show binary result, allow repairer to confirm or go back.

**Layout (top to bottom):**

```
+--------------------------------------------------+
|  [---]              <- drag handle                |
|                                                    |
|  (O)---(O)         <- progress dots (step 2 active) |
|  Photo  Review     <- step labels                  |
|                                                    |
|  Review fix        <- step title (Heading 16px/600) |
|                                                    |
|  +------------------+  +------------------+         |
|  | Before           |  | After            |         |  <- side-by-side photos
|  |                  |  |                  |         |     1:1 aspect, rounded-md
|  | [Original photo] |  | [Resolution photo]|         |     Labels: 12px, stone-600 above each
|  |                  |  |                  |         |
|  +------------------+  +------------------+         |
|                                                    |
|  ┌──────────────────────────────────────────┐      |
|  │ ✓ Fix confirmed                          │      |  <- AI comparison badge
|  │ The resolution photo appears to show     │      |     Confirmed: bg-green-100 text-green-600
|  │ the issue has been fixed.                │      |     Differs: bg-amber-100 text-amber-600
|  └──────────────────────────────────────────┘      |
|                                                    |
|  (-- OR, if photos differ --)                      |
|                                                    |
|  ┌──────────────────────────────────────────┐      |
|  │ ⚠ Photos differ                         │      |
|  │ The photos look different. You can still  │      |
|  │ confirm if you're sure the fix is complete.│     |
|  └──────────────────────────────────────────┘      |
|                                                    |
|  +----------------------------------------------+  |
|  | [Back]          [Confirm resolve]            |  |
|  +----------------------------------------------+  |
+--------------------------------------------------+
```

**States:**

1. **Loading (AI comparison in progress):**
   - Two skeleton rectangles side by side (representing "Before" and "After" photos), `bg-amber-200 animate-pulse`, 1:1 aspect.
   - Below: skeleton text lines (2 lines, ~80% and ~60% width).
   - "Confirm resolve" button: always enabled. Repairer can submit before AI completes (per D-09: "AI is advisory, never a gate").

2. **AI confirms fix ("✓ Fix confirmed"):**
   - Badge: `bg-green-100 text-green-600`, 12px/600 Label.
   - Body text: "The resolution photo appears to show the issue has been fixed." (Body 14px/400, stone-700).
   - "After" photo gets subtle green-300 border.
   - "Confirm resolve" button: solid amber, always enabled.

3. **AI detects differences ("⚠ Photos differ"):**
   - Badge: `bg-amber-100 text-amber-600`, 12px/600 Label. `AlertTriangle` icon (14px) inline left of text.
   - Body text: "The photos look different. You can still confirm if you're sure the fix is complete." (Body 14px/400, stone-700).
   - Both photos get amber-300 border.
   - "Confirm resolve" button: solid amber, always enabled (D-09: repairer has final say).

4. **AI comparison fails (silent):**
   - No badge shown. Body text area empty.
   - Photos displayed without colored borders.
   - "Confirm resolve" button: enabled. AI failure is silent (matches Phase 2 D-08 pattern).

5. **Submitting:**
   - "Confirm resolve" changes to "Resolving..." with `Loader2` spinner (16px, `animate-spin`). Button disabled.
   - "Back" hidden during submission.
   - On success: sheet closes, map auto-pans to pin, pin animates green (scale-up bounce + color transition), heatmap cools.
   - On failure (`PHOTO_REQUIRED` or network error): Sonner toast. Button re-enables to "Confirm resolve".

**Photo layout (Before/After):**
- Each photo: `w-1/2` minus 4px gap. 1:1 aspect ratio (`aspect-square`).
- `rounded-md`, `object-cover`.
- Label above each photo: "Before" / "After" (Label 12px/400, stone-500, left-aligned).
- 8px gap between photos. Total width: full sheet content width minus 32px padding.

---

### Surface 9: "Discard Resolution?" Dialog

**Purpose:** Prevent accidental data loss when dismissing the resolve flow mid-entry.

**Layout:** Standard Phase 2 "Discard report?" Dialog pattern.

```
+------------------------------------------+
|  Discard resolution?                      |  <- Heading 16px/600
|                                           |
|  Your photo and review will not           |  <- Body 14px/400, text-stone-600
|  be saved.                                |
|                                           |
|  +--------------------------------------+ |
|  | [Keep editing]    [Discard]          | |
|  | (outline, left)   (destructive,right)| |
|  +--------------------------------------+ |
+------------------------------------------+
```

**Trigger conditions (same as Phase 2):**
- Swipe down on sheet handle
- Tap sheet backdrop
- Android back button

---

### Surface 10: Sonner Toasts

**Purpose:** Brief server-side error/success feedback. Non-blocking.

**Implementation:** Uses the shadcn Sonner component (`<Toaster />` mounted in root layout). All toasts call `toast.error()` or `toast.success()` from `sonner` package.

**Position:** `top-right` on desktop, `top-center` on mobile.

**Duration:**
- Success toasts: 4 seconds auto-dismiss.
- Error toasts: 6 seconds auto-dismiss (user needs time to read).

**Appearance:** Standard Sonner styling. No custom toast component needed — Sonner's built-in `toast.error()` and `toast.success()` provide accessible, high-contrast toasts.

**Error toast copy:** See Copywriting Contract → Toast notifications section for all error code mappings.

**Success toast copy (used sparingly — most feedback is inline in the info window):**
- Upvotes 1 and 2: "Upvoted! {n}/3 to verify." (shown for encouragement, 3rd upvote uses inline "Verified!" badge instead)
- Claim: "Issue claimed. It's now in your queue."
- Resolve: "Issue resolved. Thank you for fixing this!"
- Reopen: "Issue reopened and returned to Verified."

---

### Surface 11: Admin "Verify" Action

**Purpose:** Admin-only one-tap promotion from REPORTED → VERIFIED, bypassing the 3-upvote requirement (VERF-05).

**Layout (inside info window, REPORTED issues only, admin users only):**

```
+------------------------------------------+
| ... (issue details) ...                   |
|                                           |
| ───────────────────────────────────────   |
|                                           |
| [        Verify          ]                |  <- Admin-only: bg-amber-500 text-white
|                                           |     Label: "Verify" (Body 14px/600)
|                                           |     ShieldCheck icon (16px) inline left
|                                           |
| [        Upvote          ]                |  <- Regular upvote (separate action)
|                                           |     bg-amber-100 text-amber-700
+------------------------------------------+
```

**Behavior:**
- "Verify" is a separate button, always above the upvote button, clearly labeled. Not disguised as an upvote (D-13).
- One tap: immediate transition to VERIFIED. No confirmation dialog.
- On success: status dot transitions amber → blue. "Verified!" badge appears. Upvote count shows "Admin verified" instead of "3/3 upvotes ✓".
- No Sonner toast — the inline "Verified!" badge is the feedback.
- If admin wants to upvote instead: they can tap the regular "Upvote" button below. These are independent actions.

---

## Iconography

### Icon assignments

All icons from **lucide-react** (tree-shakeable, already installed).

| Context | Icon | Size | Color |
|---------|------|------|-------|
| Upvote button | `ThumbsUp` | 16px | `text-amber-700` (before upvoted), `text-amber-800` (after upvoted) |
| Upvoted checkmark (inline in button) | `Check` | 16px | `text-amber-800` |
| "Verified!" badge (no icon) | — | — | Text-only badge |
| Claim button | `Briefcase` | 16px | `text-white` on amber bg |
| Resolve button | `CheckCircle` | 16px | `text-white` on amber bg |
| Unclaim button | `XCircle` | 16px | `text-stone-600` |
| Reopen button | `RotateCcw` | 16px | `text-stone-600` |
| Admin Verify button | `ShieldCheck` | 16px | `text-white` on amber bg |
| Proximity error (no icon) | — | — | Text-only, quiet error |
| GPS accuracy heading (no icon) | — | — | Text-only |
| "Confirm location & upvote" button | `MapPin` | 16px | `text-white` on amber bg |
| Resolve sheet camera button | `Camera` | 20px | `text-white` on amber button |
| Resolve sheet gallery button | `Image` | 20px | `text-stone-600` |
| Resolve sheet "Retake" button | `RotateCcw` | 16px | `text-stone-600` |
| Resolve sheet "Back" | `ChevronLeft` | 16px | `text-stone-950` |
| Resolve sheet "Next" | `ChevronRight` | 16px | `text-stone-950` (hidden, right-aligned text button) |
| Submit spinner (resolve) | `Loader2` | 16px | `text-white animate-spin` |
| AI "✓ Fix confirmed" badge | `CheckCircle` | 14px | `text-green-600` |
| AI "⚠ Photos differ" badge | `AlertTriangle` | 14px | `text-amber-600` |
| "Release" (destructive confirm) | — | — | No icon, text-only — destructive red is sufficient |
| "Reopen" (destructive confirm) | — | — | No icon, text-only |
| Sheet handle (drag indicator) | — | — | CSS-only: 32x4px rounded div |
| Progress dots (2) | — | — | CSS-only: 8px circles |

### Imagery

- **Resolution photo preview (Resolve Sheet):** `object-cover` in viewfinder, `object-contain` in the AI comparison "Before"/"After" side-by-side view.
- **Info window photos:** Unchanged from Phase 1/2 — `object-cover`, aspect-video, rounded-md.
- **No gradients on any UI surface** (PRODUCT.md rule).
- **No decorative images.** All imagery is user-generated (photos).

---

## States & Edge Cases

### Info window lifecycle edge cases

| Edge Case | Behavior |
|-----------|----------|
| User opens info window, geolocation takes >5s | Show a subtle "Locating you..." text (Label 12px, stone-400) where the upvote button would be. If geolocation times out (>10s): fall back to proximity-only check (no accuracy gating, just Haversine distance). Show standard upvote button if within 500m. |
| User opens info window, geolocation denied | No accuracy check possible. Use proximity-only check (Haversine from issue to user's last known position, or ask browser again). If distance <500m: show upvote button. If >500m: show proximity error. No "GPS" mini-map — can't correct without location. |
| User drags mini-map pin outside map bounds | Pin position constrained to mini-map viewport. Cannot drag outside the container. |
| User rapidly taps upvote button twice | First tap triggers optimistic update. Second tap during in-flight request: ignored (button is in "Upvoted ✓" state instantly). If server rejects the first upvote (`UPVOTE_ALREADY_CAST`), button reverts and toast shows. |
| User claims an issue that was claimed by someone else milliseconds earlier | Server returns `ISSUE_ALREADY_CLAIMED`. Sonner toast shows error. Info window reverts to showing "Claim this issue" button (but server state will show the other repairer's claim on next SWR revalidation). |
| Repairer resolves, then another user reopens immediately after | Race condition handled server-side (Prisma optimistic locking or unique constraints per PITFALLS.md #10). Client: SWR revalidation picks up the reopened state. Info window shows Reopen button again. |
| User opens info window while resolve sheet is open | Info window opens above the resolve sheet (higher z-index in Google Maps). Sheet stays open at current step. Interacting with the sheet closes the info window. |
| User rotates device while info window is open | Google Maps repositions the info window automatically. No custom handling needed. |
| Network drops during upvote/claim/resolve action | Client waits for Server Action response (with timeout). On timeout: revert optimistic update, show network error toast: "Something went wrong. Check your connection and try again." |
| SWR cache is stale after another user upvotes | SWR `refreshInterval` or `revalidateOnFocus` picks up new upvote counts. Info window content updates on next render. Upvote count increments for all viewers. 3rd upvote → Verified badge appears for all viewers. |

### Resolve sheet edge cases

| Edge Case | Behavior |
|-----------|----------|
| AI comparison takes >10s | "Confirm resolve" button remains enabled throughout (per D-09). Repairer can submit without waiting. AI result, if it arrives after submit, is recorded in status history but doesn't affect the already-resolved issue. |
| User taps "Confirm resolve" before AI comparison finishes | Resolution proceeds. AI result is discarded or recorded as "not available" in status history metadata. |
| Resolution photo is very similar to original (false negative from AI) | AI may flag "⚠ Photos differ" even if fix was done. Repairer sees the advisory message and can still confirm (D-09). |
| Resolution photo upload fails (Supabase storage) | Submit fails. Toast: "Couldn't upload your photo. Try again." "Confirm resolve" re-enables. |
| User retakes photo on Step 1 after already capturing one | Previous photo preview replaced. If compression was in progress for the old photo, it's cancelled. |
| User taps Back on Step 2 | Returns to Step 1 with previous photo preserved. AI result is discarded (will re-run if returning to Step 2). |
| Resolve sheet open, user taps map pin | Map pin info window opens above the resolve sheet. Sheet stays open. Info window interaction is independent. |

### Role permission edge cases

| Edge Case | Behavior |
|-----------|----------|
| User's role changes mid-session (e.g., admin promotes citizen to repairer) | NextAuth session needs to be refreshed. Info window re-renders on session update. A repairer who was viewing a citizen-only view now sees repairer actions. |
| Admin demoted while viewing an issue | Session update triggers re-render. Admin-only "Verify" button disappears. |
| Unauthenticated user signs in while info window is open | Info window re-renders with authenticated actions. "Sign in to verify" morph button replaced by role-appropriate buttons. |
| Repairer tries to claim via direct API call (bypassing UI guard) | Server-side guard returns `ISSUE_NOT_VERIFIED` or `ISSUE_ALREADY_CLAIMED`. UI never shows these states (D-10 hides invalid actions), but the API returns proper error codes for any direct/scripted access. |

---

## Accessibility

### WCAG AA compliance

| Requirement | Implementation |
|-------------|----------------|
| **Color contrast** | Body text on white: `stone-950` (#0A0A0A) = AAA (18.4:1). Amber-700 (#B45309) on amber-100 (#FEF3C7) = 7.2:1 (AAA). White on amber-500 = AAA (8.0:1). White on red-600 = AAA (9.0:1). Green-600 (#16A34A) on green-100 (#DCFCE7) = 4.8:1 (AA). Amber-600 (#D97706) on amber-100 (#FEF3C7) = 5.8:1 (AA). All interactive text meets or exceeds AA. |
| **Focus indicators** | All interactive elements: `focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2`. Info window buttons, sheet buttons, mini-map pin — all focusable. |
| **Keyboard navigation** | Info window: Tab through all visible action buttons, confirm/cancel buttons. Escape closes info window. Resolve sheet: Tab through camera/gallery buttons, Back/Next, Confirm. Tab trapped when "Discard resolution?" dialog is open. |
| **Screen reader labels** | Upvote button: `aria-label="Upvote this issue. 2 of 3 votes to verify."` (includes context). Upvoted: `aria-label="Upvoted. 3 of 3 votes. Verified."`. Claim: `aria-label="Claim this Pothole issue"`. Unclaim confirm: `aria-label="Release this issue. It will return to Verified."`. Reopen: `aria-label="Reopen this resolved issue"`. Admin Verify: `aria-label="Admin verify — promote to Verified status immediately"`. Mini-map: `aria-label="Drag the pin to correct your location"`. AI comparison badge: `aria-label="AI analysis: fix confirmed"` or `aria-label="AI analysis: photos differ"`. |
| **Live regions** | Info window actions: `aria-live="polite"` on the action button area — announces status changes. Proximity error: `aria-live="polite"`. AI result badge: `aria-live="polite"` — announces "Fix confirmed" or "Photos differ" when AI completes. Sonner toasts: use `role="alert"` via Sonner's built-in accessibility. |
| **Touch targets** | Minimum 44x44px for all interactive elements (see Spacing section). Mini-map pin: expanded touch target — 44x44px hit area around the 10px visual pin. |
| **Reduced motion** | `prefers-reduced-motion: reduce` honored throughout (see Motion section). |
| **Error identification** | Proximity error: inline text, no icon, quiet. Server guard errors: Sonner toast with clear message. AI comparison: badge with icon + body text — distinguishes "confirmed" (positive/green) from "differs" (caution/amber). |

### Keyboard shortcuts

| Key | Context | Action |
|-----|---------|--------|
| `Escape` | Info window open | Closes info window |
| `Escape` | Resolve sheet open | Opens "Discard resolution?" dialog |
| `Escape` | "Discard resolution?" dialog open | Closes dialog, returns to sheet |
| `Enter` | "Discard resolution?" dialog, focus on Discard | Confirms discard |
| `Tab` | Info window open | Cycles through action buttons + confirm/cancel (if expanded) |

### Screen reader announcements

| Event | Announcement |
|-------|-------------|
| Info window opens (Reported, eligible) | "Issue: Pothole on SV Road. Reported 3 days ago. 2 upvotes. Upvote button available." |
| Upvote cast | "Upvoted. 3 of 3 upvotes." |
| Verified transition | "Issue verified. Status changed to Verified." |
| Proximity too far | "Move closer to verify. You are more than 500 meters from this issue." |
| GPS inaccurate | "GPS is inaccurate. Drag the pin to your location, then confirm." |
| Claimed | "Issue claimed. Status: In Progress. Claimed by you." |
| Unclaimed | "Issue released. Status returned to Verified." |
| Reopened | "Issue reopened. Status returned to Verified." |
| Admin verified | "Admin verified. Status changed to Verified." |
| Resolve sheet opens | "Resolve issue: Step 1 of 2, Take a photo." |
| Resolve step advances | "Step 2 of 2, Review fix." |
| AI confirms fix | "AI analysis: fix confirmed. The resolution photo shows the issue has been fixed." |
| AI detects differences | "AI analysis: photos differ. You can still confirm the resolution." |
| Resolution submitted | "Issue resolved. Pin updated on map." |
| Resolution discarded | "Resolution cancelled." |

---

## Design Rules Summary

These rules apply across all Phase 3 surfaces and are inherited from Phase 1/2 design contracts.

1. **No gradients** — PRODUCT.md rule. No gradient decorations anywhere. AI comparison badges use solid background colors.
2. **No nested cards** — flat layout. The info window is a single surface. The resolve sheet is a single surface. No cards within cards.
3. **No new colors** — Phase 3 uses only the Phase 1 palette: stone-50/white backgrounds, amber-500 accent, stone-950/600/400 text, red-600 destructive, blue-600/400 and green-600 for status pins (existing). AI comparison badges introduce green-100/green-600 and amber-100/amber-600 — these are tints of existing colors, not new hues.
4. **Amber is singular** — only one committed color. The upvote button, verified badge, accuracy correction button, resolve confirm button, and admin verify button all use the amber family. No secondary accent colors.
5. **Typography lock** — exactly 3 sizes (12/14/16px), exactly 2 weights (400/600). No exceptions. The "Verified!" badge at 12px/600 and AI comparison badge at 12px/600 follow the Phase 2 active progress dot pattern.
6. **Choreographed motion** — every entrance, exit, and state change has a declared duration and easing (see Motion section). No un-choreographed transitions (`transition-all` forbidden).
7. **The map is the product** — all Phase 3 actions surface through the map's info window or a temporary bottom sheet. No separate pages or dashboards. The map remains visible.
8. **Action first** — the user can always act: always upvote (if eligible), always claim, always resolve, always reopen. AI is advisory, never a gate (D-09). The resolve confirm button is always enabled.
9. **Hide, don't disable** — the info window shows only actions the user can currently perform (D-10). No disabled buttons with tooltips explaining why. The unauthenticated "Sign in to verify" button morph is the single exception.
10. **Inline, not modal** — confirmations (claim, unclaim, reopen) expand inline in the info window. No Dialog components for these confirmations. The only Dialog in Phase 3 is "Discard resolution?" which follows the Phase 2 pattern.

---

## Checker Sign-Off

- [ ] Dimension 1 Copywriting: PENDING
- [ ] Dimension 2 Visuals: PENDING
- [ ] Dimension 3 Color: PENDING
- [ ] Dimension 4 Typography: PENDING
- [ ] Dimension 5 Spacing: PENDING
- [ ] Dimension 6 Registry Safety: PENDING

**Approval:** pending
