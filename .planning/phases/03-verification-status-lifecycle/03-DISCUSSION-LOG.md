# Phase 3: Verification + Status Lifecycle - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-29
**Phase:** 03-verification-status-lifecycle
**Areas discussed:** Upvote Interaction & Feedback, Geolocation Accuracy Rejection UX, Claim/Resolve & AI Verify Flow, Status Guard Error Feedback

---

## Upvote Interaction & Feedback

### Upvote tap behavior (immediate vs confirm)

| Option | Description | Selected |
|--------|-------------|----------|
| Immediate | One tap upvotes. Button changes to "Upvoted ✓" and disables. Count increments instantly. | ✓ |
| Confirm first | Tap opens confirm sheet. More deliberate, prevents accidental upvotes. | |
| Slide to confirm | Hold-and-slide on button. Novel but adds complexity. | |

**User's choice:** Immediate (Recommended)

### Proximity failure feedback

| Option | Description | Selected |
|--------|-------------|----------|
| Inline error in info window | "Move closer to verify (within 500m)" shown in the info window. No blocking modal. | ✓ |
| Toast notification | A toast slides in. Less contextual. | |
| Button shows distance | Button text updates to show separation distance. | |

**User's choice:** Inline error in info window (Recommended)

### 3rd upvote transition feedback

| Option | Description | Selected |
|--------|-------------|----------|
| Subtle status change inline | Status dot changes amber→blue. Count shows "3/3 ✓". Small "Verified!" label. No animation. | ✓ |
| Brief celebration animation | Amber pulse from pin + "Issue verified!" for 2 seconds. | |
| No extra feedback | Count just hits 3. User discovers by noticing blue pin. | |

**User's choice:** Subtle status change inline (Recommended)

---

## Geolocation Accuracy Rejection UX

### Manual pin alternative UI

| Option | Description | Selected |
|--------|-------------|----------|
| Info window expands to mini-map | Compact map with draggable pin + "Confirm location & upvote" button. Stays in info window. | ✓ |
| Inline prompt + auto-pan | Close window, auto-pan map, floating "Confirm my location" bar. Reuses Phase 2 D-20 pattern. | |
| Zoom-to-accuracy-circle | Map zooms to show GPS accuracy circle. User taps within it to place pin. | |

**User's choice:** Info window expands to mini-map (Recommended)

### Accuracy check timing

| Option | Description | Selected |
|--------|-------------|----------|
| Before — gate the upvote button | Check accuracy when info window opens. If bad, show mini-map first. | ✓ |
| After — tap triggers check | User taps upvote, proximity + accuracy checked server-side. Failure adds extra step. | |

**User's choice:** Before — gate the upvote button (Recommended)

---

## Claim/Resolve & AI Verify Flow

### Claim action discovery surface

| Option | Description | Selected |
|--------|-------------|----------|
| Info window shows role-aware actions | Info window adapts to viewer's role. Repairers see claim/resolve/unclaim. Citizens see upvote. No new UI surface. | ✓ |
| Separate repairer tab/panel | Bottom tab bar with "Map | My Issues". Adds navigation surface in Phase 3. | |

**User's choice:** Info window shows role-aware actions (Recommended)

### Claim confirmation

| Option | Description | Selected |
|--------|-------------|----------|
| Confirm button in info window | "Claim this issue" expands to inline confirm with Confirm/Cancel. | ✓ |
| Single tap — claim immediately | No confirmation. Fastest, risk of accidental claims on mobile. | |

**User's choice:** Confirm button in info window (Recommended)

### Resolve flow structure

| Option | Description | Selected |
|--------|-------------|----------|
| Bottom sheet — 2 steps | Step 1: upload resolution photo. Step 2: AI comparison result + confirm. Reuses Phase 2 pattern. | ✓ |
| All inline in info window | Upload + AI progress + confirm all in expanded info window. Narrow (w-52). | |
| Full-page takeover | Dedicated /resolve/[id] page. Takes user away from map context. | |

**User's choice:** Bottom sheet — 2 steps (Recommended)

### AI photo verification feedback

| Option | Description | Selected |
|--------|-------------|----------|
| Binary result with preview | "✓ Fix confirmed" (green) or "⚠ Photos differ" (amber). Both photos shown side-by-side. Submit always enabled. | ✓ |
| Confidence score + preview | Percentage confidence with both photos. False sense of precision. | |
| AI result only — no photo preview | Saves space but removes human judgment. | |

**User's choice:** Binary result with preview (Recommended)

---

## Status Guard Error Feedback

### Invalid action buttons (role-gated)

| Option | Description | Selected |
|--------|-------------|----------|
| Hide invalid actions | Only show buttons the user can perform. Citizens: upvote. Repairers: claim+upvote. Etc. | ✓ |
| Show disabled buttons | All possible actions visible but greyed out with tooltips. More discoverable but noisy. | |

**User's choice:** Hide invalid actions — show only relevant buttons (Recommended)

### Server-side guard error format

| Option | Description | Selected |
|--------|-------------|----------|
| Structured error with user-friendly message | `{ code: 'ISSUE_ALREADY_CLAIMED', message: '...' }`. Client shows via Sonner toast. | ✓ |
| Generic 400 with generic message | Poor feedback, harder to debug. | |

**User's choice:** Structured error with user-friendly message (Recommended)

### Reopen audience

| Option | Description | Selected |
|--------|-------------|----------|
| Reporter, resolver, and admin | Reopen visible only to these three roles. Prevents abuse. | ✓ |
| Any authenticated user | Simpler code but risks abuse. | |

**User's choice:** Info window — visible to reporter, resolver, and admin (Recommended)

### Unclaim & Admin Verify surface

| Option | Description | Selected |
|--------|-------------|----------|
| Unclaim in info window, Admin verify as explicit action | Unclaim inline for claiming repairer. Admin gets explicit "Verify" button separate from upvote. | ✓ |
| Admin promotion via same upvote flow | Admin upvotes like citizen, but server-side skips 3-count check. Less transparent. | |

**User's choice:** Unclaim in info window, Admin verify as explicit action (Recommended)

---

## the agent's Discretion

- Exact amber variant for "Verified!" label and upvote animation
- Mini-map component implementation (Google Maps instance vs static tile)
- Error code naming convention
- AI comparison prompt engineering for Gemini
- Whether Unclaim asks for an optional reason
- Toast duration and positioning for Sonner
- Whether "Verified!" label fades out or persists
