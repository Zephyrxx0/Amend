# Phase 2: AI + Issue Reporting - Context

**Gathered:** 2026-06-29
**Status:** Ready for planning

## Phase Boundary

A logged-in user taps an amber FAB on the full-screen map. A bottom sheet slides up with 3 steps (Photo → Review → Confirm, indicated by progress dots). Step 1: the user captures or picks a photo, and browser geolocation auto-sets a pin on the map (drag-adjustable) with a reverse-geocoded neighborhood label. The photo is compressed client-side to <500KB JPEG. Step 2: Gemini Flash categorizes the photo — the user sees an amber scanning overlay on their photo while waiting, with a "Skip AI & fill manually" link appearing after 2s. AI returns category (6 options), severity (Low/Medium/High), and a one-line description. The user can edit all fields. If AI fails, fields default empty — silent degradation. Step 3: the Confirm step checks for existing issues within 100m; nearby pins get temporary pulse rings on the map and a compact list in the sheet. The user can always submit. On submit, the sheet closes, the map auto-pans to the new pin, and it animates in (scale-up + amber pulse). The heatmap updates to reflect the new issue.

## Implementation Decisions

### Report Flow Surface

- **D-01:** The report flow uses a **bottom sheet** that slides up from the bottom, covering ~50-70% of the screen. The map remains partially visible above the sheet. Uses shadcn Sheet/drawer patterns.
- **D-02:** The "Report issue" CTA is a **fixed FAB** in amber, positioned bottom-right (desktop) / bottom-center (mobile). Always visible for logged-in users. The most visually prominent element after the heatmap itself.
- **D-03:** The sheet has **3 steps with progress dots**: Photo → Review → Confirm. The active step dot is filled amber. The user can go back to previous steps but can't skip ahead. Step labels are visible below the dots.
- **D-04:** Dismissing the sheet mid-flow (swipe down, tap backdrop, back button) shows a **"Discard report?" confirmation dialog**. No auto-saving drafts.
- **D-05:** On successful submit, the **sheet closes**, the **map auto-pans to center on the new pin**, and the **pin animates in** (scale-up + amber pulse). The map itself is the confirmation — no separate success screen.

### AI Processing UX

- **D-06:** During Gemini categorization, the photo preview fills the sheet with a **subtle amber scanning overlay** (a sweeping effect, top-to-bottom). Below the photo, skeleton placeholders pulse for the category/severity/description fields. The map remains visible above the sheet.
- **D-07:** All fields on the Review step are **editable**: category (dropdown of 6), severity (Low/Medium/High), description (text field). Nothing is read-only.
- **D-08:** If Gemini fails or returns unparseable JSON, the fields **default to empty/"Unknown"** — silent graceful degradation. No error message, no retry UI, no blocking. The user fills in fields manually and proceeds.
- **D-09:** A small **"Skip AI & fill manually" link** appears below the scanning photo after **2 seconds** of waiting. Tapping it jumps to the Review step with empty fields. Respects impatient users while keeping the AI path fast.
- **D-10:** Severity scale is **Low / Medium / High** (stored as 1-3). No additional urgency tags or sub-classifications.
- **D-11:** Review step layout: a **small photo thumbnail (~120px)** at top-left, with category dropdown, severity selector, and description text field arranged vertically below. Compact to keep the bottom sheet height manageable.

### Duplicate Awareness UX

- **D-12:** Nearby issue check happens on the **Confirm step only** — after AI categorization and user edits. The user has already invested in the flow; this is an advisory nudge, not an early gate.
- **D-13:** Check radius is **100 meters** using the Haversine formula (existing `lib/geo.ts`). Query for all issues within 100m of the user's report location.
- **D-14:** Existing pins within 100m get a **temporary amber pulse ring** (2-second animation, then fades; pins remain slightly larger with a subtle glow). A **compact scrollable list** in the sheet shows: category icon + title + "Reported 2 days ago" relative time. Tapping a pin or list item opens the info window above the sheet.
- **D-15:** The user can **always submit** regardless of nearby issues. Duplicate awareness is an advisory nudge, not a gate. The warning text: "3 issues nearby (1 same category). Still report yours?"
- **D-16:** Show **all categories** in the duplicate check, but **sort same-category first**. No category filtering — the user sees the full picture of nearby civic issues.

### Photo + Location Capture

- **D-17:** Photo input is **camera-first with gallery fallback**. On mobile: native camera via `<input capture="environment">`. On desktop: file picker. A "Choose from gallery" button sits below the camera viewfinder area.
- **D-18:** Client-side compression via `browser-image-compression`: target **<500KB JPEG**, max **1920px** on the longest edge. Compression runs immediately after photo selection with a brief "Optimizing..." overlay (~1s). The compressed blob is held in memory and uploaded on Confirm.
- **D-19:** After capture and compression, the **compressed photo preview replaces the camera viewfinder**. A "Retake" button below lets the user discard and re-capture. The user sees the exact photo that will be uploaded.
- **D-20:** Location is part of **Step 1 (Photo step)**, not a separate step. When the sheet opens, browser geolocation is immediately requested. If granted, a **pin appears on the map above the sheet** at the user's location. The user can **drag the pin** to adjust. A **reverse-geocoded neighborhood label** (e.g., "Bandra West") displays below the pin.
- **D-21:** If geolocation is **denied or times out**, the pin **defaults to the current map center** coordinates (where the user was looking before tapping the FAB). No re-prompting for location permission.
- **D-22:** The neighborhood label uses **Google Maps Geocoding API** for reverse geocoding. Updates as the user drags the pin. Falls back to "Mumbai" for unnamed areas.

### the agent's Discretion

- Exact FAB position (bottom-right vs bottom-center on mobile) — choose what feels best with the bottom sheet interaction.
- Bottom sheet snap points (how much of the screen it covers at each step) — Photo step might be taller (to show the camera/map), Review/Confirm might be shorter.
- Scanning animation implementation — CSS keyframes, canvas, or shader-based sweep. Keep it performant.
- "Skip AI" link exact copy and placement — should be visible but not dominant.
- Reverse geocoding debounce — how often to call the API as the user drags the pin.
- Compression quality vs size tradeoff — 0.7-0.8 quality factor is the starting range.
- Whether the FAB hides during the bottom sheet presentation or stays visible behind it.
- Confirm step layout: whether the duplicate list pushes the submit button down or scrolls independently.

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project intent
- `.planning/PROJECT.md` — Core value, constraints, key decisions, out of scope
- `PRODUCT.md` — Brand personality ("easy, convenient, minimal"), anti-references, design principles
- `CONTEXT.md` — Ubiquitous language: Issue, Report, Upvote, Claim, Resolve, Citizen, Repairer, Admin
- `DESIGN.md` — "Committed" color rule (amber), "Choreographed" motion, flat layouts

### Phase 1 (prior phase — carries forward)
- `.planning/phases/01-foundation-map-core/01-CONTEXT.md` — D-01 through D-22 locking auth surface, roles, demo city (Mumbai), 6 categories, heatmap color, filter chips, WebGL2 fallback. All D-xx decisions remain active constraints for Phase 2.

### Research
- `.planning/research/STACK.md` — Locked tech stack: @google/genai ^2.10.0, browser-image-compression ^2.0.2, sharp ^0.34.3, @supabase/supabase-js ^2.45.0, Zod ^3.23.0
- `.planning/research/ARCHITECTURE.md` — Service layer pattern, `lib/services/` directory, SWR for reads + Server Actions for writes, computed-not-stored pattern
- `.planning/research/PITFALLS.md` — Critical reading for Phase 2: Pitfall #6 (Gemini structured output — use Zod validation + graceful fallback), Pitfall #7 (image preprocessing — HEIC→JPEG conversion), Pitfall #13 (Supabase Storage signed URLs + bucket policies)

### Requirements traceability
- `.planning/REQUIREMENTS.md` — Phase 2 owns: REPT-01 through REPT-07, AI-01 through AI-03, INFR-03
- `.planning/ROADMAP.md` — Phase 2 goal, success criteria, research flags (Gemini structured output, image preprocessing, HEIC handling)

### Architecture Decision Records
- `docs/adr/0001-claim-resolve-lifecycle.md` — ADR-0001 (Phase 3 reference, but the Issue schema supports status transitions starting in Phase 2)
- `docs/adr/0002-reopen-resolved-issues.md` — ADR-0002 (Phase 3 reference)

## Existing Code Insights

### Reusable Assets
- **`src/lib/constants.ts`** — `CATEGORIES` array (6 categories), `STATUS_PIN_COLORS`, `MUMBAI_CENTER`. Use for category dropdown, severity defaults, and map default center.
- **`src/lib/geo.ts`** — Haversine formula. Use for the 100m duplicate check in the Confirm step.
- **`src/lib/db.ts`** — Prisma client singleton. Use for `createIssue` in the service layer.
- **`src/hooks/useIssues.ts`** — SWR hook for issue pins. Can extend or create a new `useNearbyIssues` hook for the duplicate check.
- **`src/types/index.ts`** — `Issue`, `IssueWithCategory`, `Category` types. The reporting flow creates new Issue records matching this shape.
- **`src/components/FilterChips.tsx`** — Empty filter state pattern ("No issues match these filters" + "Clear filters" link). Similar dismissible UI pattern for the duplicate awareness list.
- **shadcn `Sheet` / `Dialog` components** — Already installed in `src/components/ui/`. Sheet is the natural bottom sheet implementation.

### Established Patterns
- **SWR for reads, Server Actions for writes** — Issue creation is a write; use a Server Action. Nearby issue queries and category lists are reads; use SWR.
- **Service layer in `lib/services/`** — Create `lib/services/ai.service.ts` (Gemini calls), `lib/services/issue.service.ts` (extend with `createIssue`, `findNearby`), and `lib/services/storage.service.ts` (Supabase upload).
- **Computed not stored** — Heatmap weights are computed on-read. This pattern applies to the duplicate check too (not a cached field).
- **API routes for server-side reads** — `/api/issues` exists; might add `/api/issues/nearby?lat=X&lng=Y&radius=100` for the duplicate check.
- **JWT session strategy** — Middleware can read role. The report flow requires authentication (D-01/D-02 from Phase 1).
- **Single committed color (amber)** — All new UI surfaces (FAB, progress dots, scanning overlay, pulse rings) use amber-500 (#F59E0B) and its opacity variants.

### Integration Points
- **Google Maps on `app/(main)/page.tsx`** — The FAB and bottom sheet live on this page. The pin dragging for location uses the map's click/drag events.
- **NextAuth session** — The report flow requires a logged-in user. Inline sign-in button morph (D-02 from Phase 1) applies: the FAB reads "Sign in to report" for logged-out users.
- **Supabase Storage** — Photo upload happens on Confirm. Bucket structure and signed URL generation are new in Phase 2 (INFR-03).
- **Prisma client** — `Issue` and `Category` models already exist. Phase 2 adds writes (createIssue) but no schema changes.
- **`app/api/issues/route.ts`** — Existing GET endpoint for issue list. May add a nearby query endpoint or fold into the existing route.

## Specific Ideas

- **Zero-friction means the user never waits for the app** — compression and AI run in parallel where possible. The skip button is a safety valve for slow connections.
- **The map stays involved throughout** — the pin is visible above the sheet during Step 1, pulse rings highlight duplicates in Step 3, and the auto-pan + animation on submit keeps the map as the hero.
- **No blocking surfaces** — the user can always dismiss, always submit. AI failure is invisible. Duplicates are nudges, not gates.
- **Photo-first, form-second** — the camera opens first, not a form. AI fills the form. The user only edits. This flows faster than a traditional form-first approach.
- **Amber consistency** — FAB, progress dots, scanning overlay, and pulse rings all use the same amber-500. No new colors introduced in Phase 2.

## Deferred Ideas

None — discussion stayed within phase scope. Adjacent capabilities (Verification chain, Claim/Resolve, SLA badges, XP/gamification, Dashboards, Notifications) are explicitly out of scope per ROADMAP and were not proposed.

---

*Phase: 2-AI + Issue Reporting*
*Context gathered: 2026-06-29*
