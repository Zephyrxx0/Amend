---
phase: 4
slug: sla-gamification
status: draft
shadcn_initialized: true
preset: base-nova (neutral base, lucide icons)
created: 2026-06-29
---

# Phase 4 — UI Design Contract: SLA + Gamification

> Visual and interaction contract for the overdue treatment, XP display, badge surface, and leaderboard page.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | shadcn |
| Preset | `base-nova` — style: base-nova, baseColor: neutral, cssVariables: true, rsc: true |
| Component library | base-ui (shadcn v2 Radix replacement) |
| Icon library | lucide-react |
| Font | Inter (variable), system-ui fallback; sans-serif stack |

**Source:** `components.json` + `tailwind.config.ts` (pre-existing, shared across all phases)

---

## Spacing Scale

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Icon gaps in badges, inline icon+text spacing |
| sm | 8px | Compact element padding (filter chips, badge padding) |
| md | 16px | Default element spacing, table cell padding, card padding |
| lg | 24px | Section padding, leaderboard page content padding |
| xl | 32px | Layout gaps, leaderboard page header-to-table gap |
| 2xl | 48px | Major section breaks |

Exceptions: none.

**Source:** Tailwind default 4px scale (confirmed by existing codebase patterns — `gap-1.5` = 6px, `gap-2` = 8px, `p-4` = 16px, etc.)

---

## Typography

| Role | Size | Weight | Line Height | Tailwind Class |
|------|------|--------|-------------|----------------|
| Body | 14px | 400 (regular) | 1.5 | `text-sm` |
| Label | 12px | 400 (regular) | 1.3 | `text-xs` |
| Heading | 20px | 600 (semibold) | 1.2 | `text-xl font-semibold` |
| Display | 28px | 600 (semibold) | 1.1 | `text-3xl font-semibold` |

**Usage:**
- **Body (14px):** Leaderboard user names, XP values in table rows, info window copy, zone filter dropdown text, UserMenu text
- **Label (12px):** Column headers (Rank, User, XP, Badges), overdue badge text, filter labels, "Weekly" / "All-time" tab labels, metadata line in info window
- **Heading (20px):** "Leaderboard" page title, section titles within leaderboard
- **Display (28px):** Current user's XP total in UserMenu XP area, rank numbers in leaderboard table (top 3 only — ordinal suffix), page-level hero XP number

**Source:** Matches existing codebase typography patterns. Inter variable font ships with `font-sans` in `tailwind.config.ts`. No display/editorial font used in this phase — Inter regular + semibold (exactly 2 weights) covers all needs per the design contract's 2-weight maximum.

---

## Color

| Role | Value | CSS Source | Usage |
|------|-------|------------|-------|
| Dominant (60%) | Stone-50 `#FAFAF9` | `var(--background)` | Page backgrounds, leaderboard page body |
| Secondary (30%) | White / Stone-100 | `var(--card)`, `var(--muted)` | Table rows, card containers, filter bar, tabs background |
| Accent (10%) | Amber-500 `#F59E0B` | `amber.DEFAULT` | **Reserved for:** CTA buttons, XP numbers in UserMenu, leaderboard rank highlighting (top 3 amber-filled), badge accent color, verified status dot, heatmap committed color, tab active indicator, filter select focus ring |
| Destructive | Red-600 `#DC2626` | `var(--destructive)` | Overdue badge text + red-left-border, overdue info window accent, destructive confirmation buttons (sign out), map pin color for overdue |
| Semantic: verified | Blue-600 `#2563EB` | Tailwind `blue-600` | Verified status dot/pin (pre-existing) |
| Semantic: resolved | Green-600 `#16A34A` | Tailwind `green-600` | Resolved status dot/pin (pre-existing) |
| Semantic: in-progress | Blue-400 `#60A5FA` | Tailwind `blue-400` | In Progress status dot/pin (pre-existing) |

**Accent reserved for exactly:**
1. CTA buttons (`bg-amber-500 hover:bg-amber-600`)
2. XP numeric display in UserMenu and leaderboard
3. Leaderboard top-3 rank cells (amber-filled background, white number)
4. Badge icon accent color (`text-amber-600` on badge icons)
5. Verified status indicator dot
6. Heatmap committed color (deck.gl layer)
7. Tab active indicator underline
8. Focus rings on interactive elements (`focus-visible:ring-amber-500`)

**Amber-100** (`#FEF3C7`) used for secondary amber surfaces: badge backgrounds, UserMenu avatar fallback, upvote button backgrounds, selected filter chips. These are not counted in the 10% accent — they are secondary surfaces tinted with amber.

**Source:** `globals.css` CSS variables + `tailwind.config.ts` amber palette + `STATUS_PIN_COLORS` in `src/lib/constants.ts`. CONTEXT.md D-05 confirms overdue uses existing red (#DC2626).

---

## Copywriting Contract

| Element | Copy | Rationale |
|---------|------|-----------|
| Primary CTA (UserMenu) | "View Leaderboard" | Link text in UserMenu dropdown navigating to `/leaderboard`. Approved by user. |
| Primary CTA (leaderboard empty) | *(No empty state — see below)* | Leaderboard renders the table structure with 0 XP entries. No empty state message. |
| Leaderboard page title | "Leaderboard" | Page heading at `/leaderboard` |
| Weekly tab | "This Week" | Tab label; toggles to last 7 days XP filter |
| All-time tab | "All Time" | Tab label; default active tab |
| Zone filter placeholder | "All Zones" | Default option in zone dropdown |
| Overdue badge (before SLA) | "{N} days left" when ≥1 day; "{N} hours left" when <24h | Relative countdown via `date-fns formatDistanceStrict`. Tightens urgency as deadline approaches. |
| Overdue badge (after SLA) | "Overdue by {N} days" | Relative overdue time. Uses `date-fns formatDistanceStrict` from `slaDeadline` to now. |
| XP display (UserMenu) | "{N} XP" | Current user's total XP shown in UserMenu dropdown, e.g. "150 XP" |
| Empty state | *(No empty state — render leaderboard table with 0 XP rows per user decision)* | The leaderboard maintains visual presence even with no activity yet. Users with 0 XP still appear in the table. |
| Error state | "Could not load leaderboard. Check back soon." | Shown when the `/api/leaderboard` endpoint returns an error. Includes implied retry path ("Check back soon"). |
| Destructive actions | *(None in this phase)* | XP is additive-only, badges are cosmetic. User confirmed no destructive actions. |

**Overdue time display thresholds:**
- `> 1 day remaining`: "2 days left", "3 days left"
- `> 1 hour, < 24 hours remaining`: "12 hours left", "3 hours left"
- `past deadline`: "Overdue by 1 day", "Overdue by 3 days"
- Uses `date-fns formatDistanceStrict` with `unit: 'hour'` for the <24h case and `unit: 'day'` for ≥24h cases. No exact timestamps — relative only per D-05.

**Source:** User answers for CTA, empty state, error state, destructive actions. CONTEXT.md D-05 for overdue badge copy.

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| @shadcn (official) | `table`, `tabs`, `select`, `badge`, `avatar`, `separator`, `skeleton`, `button`, `dropdown-menu` | not required — official registry |

**Components to install for this phase (not yet in `src/components/ui/`):**
- `table` — leaderboard ranking table (`npx shadcn add table`)
- `tabs` — weekly/all-time toggle (`npx shadcn add tabs`)

**Already installed (reused):** `select`, `badge`, `avatar`, `separator`, `skeleton`, `button`, `dropdown-menu`, `sheet`, `dialog`

No third-party registries declared. Registry safety gate: ✅ PASS (official only).

---

## Interaction Contract

### UserMenu XP + Badge Display

**Location:** `src/components/UserMenu.tsx` — inside the `DropdownMenuLabel` section when authenticated.

**Elements:**
1. **XP display:** Shows `{user.xp} XP` below the role chip. Text size 12px (`text-xs`), stone-600 color. Uses amber-600 when user has XP > 0 (`text-amber-600 font-medium`). When 0 XP, shows "0 XP" in muted (`text-stone-500`).
2. **Badge icons:** Row of badge icons to the right of XP, or below if space constrained. Each badge displayed as a lucide-react icon at 16px size with amber-600 fill/color and a tooltip showing the badge name on hover. Icons appear only if user has earned the badge — no "locked" placeholder icons.
3. **"View Leaderboard" link:** Dropdown menu item below the separator. Navigates to `/leaderboard`. Uses `next/link` wrapping a `DropdownMenuItem`. Icon: `Trophy` (lucide-react) at 16px left of text.

**States:**
- **Loading:** Skeleton placeholder for XP area (reuse existing `Skeleton` component, 60px wide × 16px tall)
- **Not logged in:** No change — existing sign-in button is unchanged
- **0 XP / no badges:** Show "0 XP" in muted text, no badge icons, Leaderboard link still present
- **XP > 0 + badges:** Full display with amber-accented XP and earned badge icons
- **Error fetching XP:** Show "—" dash in place of XP number, badge icons blank

**Interaction:** No click needed on XP/badge area — it's purely informational. Only the "View Leaderboard" menu item is interactive. Badge tooltips reveal badge name on hover (2-3 word description, e.g., "Road Watcher — 5 reports").

### Overdue Badge in Info Window

**Location:** `src/components/map/IssuePins.tsx` — inside the `<InfoWindow>` content, between the status badge line and the title.

**Elements:**
1. **Red-left-border accent:** The entire info window container gets a `border-l-2 border-red-500` or `ring-l-2 ring-red-500` when the issue is overdue. Applied conditionally via `isOverdue()`. This is a left-side 2px red stripe on the info window card.
2. **Overdue badge:** Compact badge pill below the category name, above the title. Uses the existing `Badge` component with a custom variant:
   - Background: `bg-red-50` (or `bg-red-50/80`)
   - Text: `text-red-700` (or `text-red-600`)
   - Border: `border-red-200` (or borderless)
   - Text content: dynamic based on SLA status (see Copywriting Contract)
   - Icon: `Clock` (lucide-react) at 12px left of text
3. **Before SLA deadline:** Shows time remaining with neutral appearance (no red treatment) — only the red-left-border and overdue badge appear AFTER the deadline. Before deadline, show a compact "2 days left" text in stone-500 below the category line, without the badge pill styling.

**Transition:** When `slaDeadline` passes, the pin color changes to red (pre-existing via `getPinColor`) AND the info window gains the red-left-border + overdue badge. Both visual indicators appear simultaneously on next info window open — no live transition needed (info windows open on pin click).

**States:**
- **Before SLA, >24h:** "3 days left" in stone-500 text, no badge, no red accent. Pin color = status color (amber for REPORTED, blue for VERIFIED, etc.)
- **Before SLA, <24h:** "12 hours left" in amber-600 text (`text-amber-600 font-medium`), no badge, no red accent. The amber color adds urgency without alarm.
- **After SLA (overdue):** Red-left-border on info window, overdue badge pill ("Overdue by 3 days"), pin color = red. Full overdue treatment.
- **Resolved:** SLA deadline ignored — no overdue treatment regardless of time. Pin color = green.

### Leaderboard Page

**Route:** `/leaderboard` (appended after existing `(main)` route group URL)

**Layout:** Standalone page inside `(main)` layout group. Does NOT show the map — this is a focused list page. Uses the same stone-50 background and Inter font stack.

**Focal point:** The top-3 rank circles (amber-filled) and the current user's highlighted row anchor visual attention on the leaderboard page.

**Page structure (top to bottom):**

1. **Page header** (padding: `px-6 pt-8 pb-4` / `px-4` on mobile)
   - Title: "Leaderboard" — 20px semibold (Heading), stone-900
   - Subtitle: "Top contributors keeping Mumbai's streets in check" — 14px regular, stone-500

2. **Filter bar** (padding: `px-6 pb-4` / `px-4` on mobile)
   - **Weekly / All-time toggle:** `Tabs` component with two tab triggers: "This Week" and "All Time". Active tab has amber-500 underline indicator. Default: "All Time".
   - **Zone filter:** `Select` component (dropdown). Options: "All Zones" (default), then neighborhood names from seed data and/or computed from issue locations. Styled with `w-[180px]` width. Uses shadcn `Select` with native `select` styling.
   - Layout: flex row, tabs left, zone filter right. On mobile (sm breakpoint): stacks vertically, tabs full-width, zone filter full-width below.

3. **Leaderboard table** (padding: `px-6` / `px-4` on mobile)
   - Uses shadcn `Table` component with `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`
   - Columns: Rank (#) | User | XP | Badges
   - Column widths: Rank 48px | User flexible | XP 80px | Badges 120px
   - **Rank column:** Rank number (1-based). Top 3 ranks get special treatment:
      - Rank 1: Amber-500 filled circle, white number (semibold 600)
      - Rank 2: Amber-300 filled circle, amber-900 number (semibold 600)
      - Rank 3: Amber-200 filled circle, amber-800 number (semibold 600)
     - Rank 4-20: Stone-400 number in stone-200 circle (regular 400)
   - **User column:** `Avatar` (24px) + user name (14px, stone-900). Avatar fallback uses same amber-100/amber-900 pattern as UserMenu.
   - **XP column:** XP number (14px, stone-900). Right-aligned.
   - **Badges column:** Inline badge icons (lucide-react at 16px, amber-600) separated by 4px gap. Badge icons match the 4 defined badges. No tooltips on leaderboard (keep it clean) — just the icons. Order: Road Watcher, Water Guardian, Community Hero, City Fixer.

4. **Current user row** (if in top 20, highlight the row. If NOT in top 20, show a pinned row at the bottom of the table)
   - If current user is in top 20: Row gets `bg-amber-50/50` highlight. Subtle left border accent (`border-l-2 border-amber-400`).
   - If current user is NOT in top 20: Show a separator (`Separator` component) then the user's row with their rank (#N), name, XP, badges. Row has the same amber-50 highlight treatment.

**States:**
- **Loading:** Skeleton table with 20 rows. Each row: Skeleton circle (24px) + Skeleton line (120px) + Skeleton line (40px) + Skeleton line (60px).
- **Empty (0 entries):** Render the full table structure (header + 20 empty rows with zero XP). No "no contributors yet" message. Users with 0 XP and no activity fill the table. This maintains visual presence per user decision.
- **Error:** Replace table body with error message: "Could not load leaderboard. Check back soon." in stone-500, centered, with padding `py-12`. Include a retry link: "Try again" (amber-600 underline, calls `mutate()` on the SWR key).
- **After XP award:** No optimistic update needed. Table re-renders on next SWR revalidation. XP/badge changes are reflected on next data fetch — no real-time push.

**Responsive behavior:**
- **Desktop (≥768px):** Full table layout with four columns. Filter bar side-by-side.
- **Mobile (<768px):** Table compresses to a card-like stack where each row becomes a horizontal card showing avatar + name + XP + badge icons. Rank moves to a small badge in the top-left. Filter bar stacks vertically. Page title reduces to 18px.

**Accessibility notes:**
- Table uses `<table>` semantic element (shadcn `Table` handles this)
- Rank column has `aria-label="Rank {N}"` for screen readers
- Badge icons have `aria-label="{Badge Name} badge"` 
- Current user row has `aria-current="true"` or highlighted identifier
- Tab controls use `role="tablist"` and `role="tab"` (shadcn `Tabs` handles this)
- Zone filter `Select` has accessible label
- Error state message is discoverable by screen readers

---

## Specific Surface Specifications

### 1. UserMenu XP Area

```
┌──────────────────────────────┐
│  John Doe                    │
│  john@example.com            │
│  ┌────────┐                  │
│  │Citizen │                  │
│  └────────┘                  │
│  150 XP                      │  ← text-xs text-amber-600 font-medium
│  👁 💧 ❤️                    │  ← Badge icons (16px lucide, amber-600)
├──────────────────────────────┤
│  🏆  View Leaderboard        │  ← DropdownMenuItem with Trophy icon
│  ─────────────────           │
│  Sign out                    │
└──────────────────────────────┘
```

**Badge icons mapping (lucide-react):**
- Road Watcher → `Eye` icon
- Water Guardian → `Droplets` icon
- Community Hero → `Heart` icon
- City Fixer → `Wrench` icon

Each badge icon is 16px, `text-amber-600`, with `aria-label="{badge name} badge"` and a tooltip on hover showing the badge name + threshold (e.g., "Road Watcher — Report 5 issues").

### 2. Info Window Overdue Treatment

```
┌──────────────────────────────────┐
│ ● Pothole    ⏰ Overdue by 3 days │  ← Status dot + category + overdue badge
│                                    │
│ Large pothole near station         │  ← Title
│                                    │
│ ┌────────────────────────────────┐ │
│ │        Photo thumbnail         │ │
│ └────────────────────────────────┘ │
│                                    │
│ Reported 5 days ago · 2 upvotes    │  ← Metadata
│                                    │
│ [Upvote] [Claim...]                │  ← Actions
└──────────────────────────────────┘
  ██ ← red-left-border (border-l-2 border-red-500)
```

**Before SLA deadline (not overdue):**
- No red-left-border
- No overdue badge pill
- Status line shows just category (e.g., "● Pothole")
- Time remaining shown as plain text below: "2 days left" in stone-500 (12px)

**After SLA deadline (overdue):**
- Red-left-border appears (`border-l-2 border-red-500` on the container)
- Overdue badge pill: red-50 bg, red-700 text, clock icon, text "Overdue by 3 days"
- Pin color on map: red (#DC2626) — already handled by `getPinColor()`

**Implementation note:** The overdue badge and red-left-border are computed, not stored. `isOverdue()` function in `IssuePins.tsx` already exists — extend the info window JSX to conditionally render these when `isOverdue(selectedIssue)` is true.

### 3. Leaderboard Table (Desktop)

```
┌──────────────────────────────────────────────────────────┐
│  Leaderboard                                  [All Zones ▾]│
│  Top contributors keeping Mumbai's streets in check       │
│                                                            │
│  ┌──────────┬─────────────────────────────────────────┐   │
│  │ This Week│ All Time                                │   │
│  └──────────┴─────────────────────────────────────────┘   │
│                                                            │
│  #    User                    XP         Badges            │
│  ─────────────────────────────────────────────────────    │
│  ❶   👤 Priya Sharma          520    👁 💧 ❤️              │
│  ❷   👤 Rahul Desai           380    👁 💧                 │
│  ❸   👤 Aisha Khan            290    👁                    │
│  4    👤 Vikram Patel          180    👁 💧                 │
│  5    👤 Meera Iyer            150    👁                    │
│  ...  ...                     ...    ...                  │
│  ─────────────────────────────────────────────────────    │
│  15   👤 You (John Doe)        80     👁                    │  ← amber-50 highlight
└──────────────────────────────────────────────────────────┘
```

Rank circles:
- ❶ = amber-500 bg, white text, semibold 600
- ❷ = amber-300 bg, amber-900 text, semibold 600
- ❸ = amber-200 bg, amber-800 text, semibold 600
- 4-20 = stone-200 bg, stone-500 text, regular 400

### 4. Leaderboard Error State

```
┌──────────────────────────────────────────────────────────┐
│  Leaderboard                                  [All Zones ▾]│
│                                                            │
│  ┌──────────┬─────────────────────────────────────────┐   │
│  │ This Week│ All Time                                │   │
│  └──────────┴─────────────────────────────────────────┘   │
│                                                            │
│  #    User                    XP         Badges            │
│  ─────────────────────────────────────────────────────    │
│                                                            │
│          Could not load leaderboard. Check back soon.      │
│                        Try again                           │
│                                                            │
└──────────────────────────────────────────────────────────┘
```

---

## Accessibility

| Requirement | Implementation |
|-------------|---------------|
| WCAG AA color contrast | All text meets 4.5:1 ratio against background. Stone-900 on stone-50 = 14.5:1. Amber-600 on white = 3.9:1 (use for icons/badges only, not body text). Red-700 on red-50 = 7.1:1 for overdue badge. |
| Keyboard navigation | Leaderboard table rows are not interactive (no click behavior). Tabs and Select are keyboard-accessible via shadcn base-ui components. UserMenu dropdown is keyboard-navigable. |
| Screen reader support | Table uses semantic `<table>`. Badge icons have `aria-label`. Rank column has `aria-label`. Tabs use `role="tablist"`. Error state is a live region (`role="alert"`). Overdue badge is announced via `aria-label="Overdue by 3 days"`. |
| Focus indicators | All interactive elements use `focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2` (consistent with existing UserMenu pattern). |
| Reduced motion | Overdue badge has no animation (per D-06: no pulsing/glow). Tab switch and leaderboard data load respect `prefers-reduced-motion`. |
| Touch targets | Leaderboard: filter tabs ≥44px tall (touch-friendly). "View Leaderboard" menu item: standard dropdown item height (~40px). Zone filter Select: default shadcn Select height (~40px). |

---

## Component Inventory

### Already Installed (reused from prior phases)

| Component | Source | Used In |
|-----------|--------|---------|
| `badge` | `src/components/ui/badge.tsx` | Overdue badge, UserMenu role chip (pre-existing) |
| `avatar` | `src/components/ui/avatar.tsx` | Leaderboard user avatars, UserMenu avatar (pre-existing) |
| `separator` | `src/components/ui/separator.tsx` | Leaderboard: before "current user" row |
| `skeleton` | `src/components/ui/skeleton.tsx` | Leaderboard loading state |
| `select` | `src/components/ui/select.tsx` | Zone filter dropdown |
| `button` | `src/components/ui/button.tsx` | Retry button in error state |
| `dropdown-menu` | `src/components/ui/dropdown-menu.tsx` | UserMenu "View Leaderboard" link |
| `dialog` | `src/components/ui/dialog.tsx` | (not new usage — sign out confirmation pre-existing) |

### To Install (shadcn add)

| Component | Purpose | Install Command |
|-----------|---------|-----------------|
| `table` | Leaderboard ranking table | `npx shadcn add table` |
| `tabs` | Weekly / All-time toggle | `npx shadcn add tabs` |

### New Custom Components

| Component | Location | Purpose |
|-----------|----------|---------|
| `LeaderboardPage` | `src/app/(main)/leaderboard/page.tsx` | Page component: filter bar + table + states |
| `LeaderboardTable` | `src/components/gamification/LeaderboardTable.tsx` | Table with rank/user/XP/badges columns + current user highlighting |
| `OverdueBadge` | `src/components/map/OverdueBadge.tsx` | Overdue countdown/badge pill for info window |
| `BadgeIcon` | `src/components/gamification/BadgeIcon.tsx` | Single badge icon with tooltip (used in UserMenu + leaderboard) |

---

## Notes for Planner / Executor

1. **Amber committed color:** The entire leaderboard experience uses amber-500 as its accent. Do not introduce new color families. Overdue red (#DC2626) is the only exception and it's pre-existing from `STATUS_PIN_COLORS`.

2. **Flat layouts only:** Per DESIGN.md and PRODUCT.md: no nested cards, no gradients. The leaderboard is a flat table on a stone-50 background. The info window is already a flat card — the red-left-border is the only visual addition.

3. **No animation on overdue:** D-06 explicitly prohibits pulsing animations, glows, or cluster counters for overdue pins. The red-left-border and overdue badge appear immediately on info window open — no entrance animation.

4. **Badges are quiet:** Per CONTEXT.md Specific Ideas: badges appear next to names without fanfare. No "Badge earned!" modal, toast, or notification. The badge just appears on next SWR refresh. Discovery by noticing, not by notification.

5. **Leaderboard page does NOT show the map:** This is a standalone page. The map stays on the `/` home route. The leaderboard route is `/leaderboard` under the `(main)` layout group but renders its own content — no map background.

6. **SWR pattern:** Leaderboard data fetched via `useLeaderboard` hook → `GET /api/leaderboard?period=weekly|all-time&zone=All Zones`. Server-side computes top 20 from `User.xp` (all-time) or `XPHistory` aggregation (weekly). Zone filter passes neighborhood name; server filters by issue location proximity.

7. **Tailwind v4 + shadcn v2:** This project uses Tailwind v4 with `@import "tw-animate-css"` and shadcn v2 (base-ui primitives, not Radix). All shadcn components installed via `npx shadcn add` will use base-ui internally. This is already the project standard — no migration needed.

---

## Checker Sign-Off

- [ ] Dimension 1 Copywriting: PASS
- [ ] Dimension 2 Visuals: PASS
- [ ] Dimension 3 Color: PASS
- [ ] Dimension 4 Typography: PASS
- [ ] Dimension 5 Spacing: PASS
- [ ] Dimension 6 Registry Safety: PASS

**Approval:** pending
