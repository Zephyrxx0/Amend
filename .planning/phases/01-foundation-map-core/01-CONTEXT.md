# Phase 1: Foundation + Map Core - Context

**Gathered:** 2026-06-27
**Status:** Ready for planning

## Phase Boundary

A logged-in user lands on a full-screen map of Mumbai. The map renders status-colored issue pins (orange Reported, blue Verified, green Resolved, red Overdue — pins appear at street zoom, ~13+) and a deck.gl heatmap (amber intensity overlay at city zoom, 10-12) that visualizes issue density weighted by status + age + upvotes. A horizontal row of category filter chips at the top toggles which categories are visible. Authentication, database, and basic UI scaffolding are in place — but no reporting, no verification, no status transitions yet. Phase 1 ships a heatmap that already looks alive because of pre-seeded data.

## Implementation Decisions

### Landing & Auth Surface

- **D-01:** Home page (`/`) is a **public full-screen map**. Logged-out users can pan, zoom, and tap pins to view info. Auth-required actions (verify, claim, resolve — none of which exist yet in Phase 1) trigger sign-in.
- **D-02:** Sign-in surface is **inline button morph**, not a redirect or modal. Buttons that require auth read "Sign in with [action]" for logged-out users; clicking triggers NextAuth; after sign-in the original action continues. Deferred intent can live in `sessionStorage` or `returnTo` query param.
- **D-03:** Authenticated UI adds a **full user menu** in the top-right: Google avatar + role chip (CITIZEN / REPAIRER / ADMIN) + "Sign out". No other role-specific nav items in Phase 1.
- **D-04:** Role chip is **informational only** in Phase 1 — no click action, no role-gated routes. Future phases add interactivity.
- **D-05:** First-time sign-in drops users **directly on the map**. No welcome interstitial, no tour overlay.

### Auth & Roles

- **D-06:** `User.role` is a Prisma enum: `CITIZEN | REPAIRER | ADMIN`. All new Google sign-ins default to `CITIZEN`.
- **D-07:** Role escalation happens **via seed email match** — a hardcoded list of emails in the seed script is promoted to `REPAIRER` or `ADMIN` on first DB reset. No "first user auto-admin" race condition, no in-app promotion UI in Phase 1 (that's AUTH-04, Phase 5).
- **D-08:** Session strategy is **JWT** (not database) so middleware can read role. Both `jwt` and `session` NextAuth callbacks must be extended to surface `role`. TypeScript types augmented via `next-auth.d.ts`.

### Demo City & Seed Data

- **D-09:** Demo map is centered on **Mumbai** (~19.076, 72.877) at city zoom (10-12). Seed issues use real Mumbai neighborhoods (Bandra, Andheri, Powai, Colaba, Dadar, etc.). Replaces any earlier "city is TBD" placeholders.
- **D-10:** Seed data scale: **~40 issues** spread across the 6 categories. Status mix: 50% Reported, 25% Verified, 10% In Progress, 15% Resolved. Time spread: created 1-60 days ago. Enough variety for the heatmap to show clear hot spots and resolved cooling.
- **D-11:** Seed users: **5 Citizens, 3 Repairers, 1 Admin** (~9 total). Each has a Google-style name + email + avatar URL. Email list lives in `prisma/seed.ts` as a typed const.
- **D-12:** Seed issues get **real stock JPEGs** (~8-10 files) bundled in `public/seed-photos/` and uploaded to Supabase Storage by the seed script. Signed/public URLs stored on each Issue. Avoids the "empty pin info window" problem.

### Heatmap Visualization

- **D-13:** Heatmap color is **single-hue intensity** in **amber (`#F59E0B`)** — committed color from the DESIGN.md rule. Empty areas are transparent; density controls opacity. Rejects the red→yellow→green civic-health gradient.
- **D-14:** Intensity curve is **subtle buildup, dramatic peak** — non-linear. 1-2 issues in radius ≈ 20% opacity, 3-5 issues ≈ 50% opacity, 6+ issues ≈ full saturation with a subtle glow. Avoids the "everything looks loud" problem at low density.
- **D-15:** **Progressive disclosure** between heatmap and pins. At city zoom (10-12): heatmap dominates, pins hidden. At street zoom (13+): pins appear, heatmap fades. Both transition smoothly on zoom. Status pins use derived colors (amber Reported, blue Verified, green Resolved, red Overdue) — the amber heatmap and amber Reported pins are intentionally related but distinguishable by shape/context.
- **D-16:** Background of the app is near-white so the amber heatmap is the only saturated color surface most of the time. UI accents (badges, hover states) use the same amber at lower opacity. Reinforces the "Committed" rule.

### Category Filter Chips

- **D-17:** Filter model is **multi-select chips, all deselected = all categories**. Selection state lives in URL search params (`?cats=pothole,streetlight`) for shareability and back-button correctness.
- **D-18:** **6 categories** ship in v1: `Pothole`, `Streetlight`, `Garbage`, `Water Leakage`, `Illegal Dumping`, `Damaged Signage`. The Prisma enum is locked to these 6 — the AI categorization schema in Phase 2 is tuned to the same set.
- **D-19:** Chips render as a **horizontal scrollable row** pinned just below the top of the map. shadcn `ToggleGroup` styling with amber as the active color. On mobile the row scrolls horizontally; no bottom sheet, no dropdown.
- **D-20:** **Empty filter state** = map shows the heatmap fading out + small inline message in the chip row ("No issues match these filters") + "Clear filters" button. Quiet, non-modal, never blocks the map.

### WebGL2 Fallback

- **D-21:** Detect WebGL2 at map mount. If unsupported, fall back to a **`ScatterplotLayer`** with amber dots — one per issue, opacity = local density. No gradient, no glow. Pins still render via `AdvancedMarker`. The user gets the map, just less "pretty".
- **D-22:** Fallback is **seamless — no visual cue, no banner, no toast**. The user sees a slightly less glowy map and probably doesn't notice. Matches the "action first" principle.

### the agent's Discretion

- Exact amber shade (HSL tweaks) — pick from Tailwind's amber scale (`#F59E0B` is the recommendation, but `#FB923C` orange-amber or `#EAB308` yellow-amber are valid alternatives if it reads better against the white background). The committed color is amber-family; the exact hex is implementation choice.
- Heatmap `radiusPixels` (deck.gl setting) — tune for visual density at Mumbai scale. ~30-60px is the starting range from research.
- `intensity` and `threshold` for the deck.gl `HeatmapLayer` — tune so a 6+ issue cluster reaches "full saturation with subtle glow" but a 2-issue cluster stays subtle.
- Whether the role chip uses a shadcn `Badge` or a custom pill — both work; pick whichever matches the rest of the UI.
- Filter chip default scroll position (left vs. center) — left is conventional.
- Map idle behavior — should the map auto-pan to user location on first visit? (No — but the planner can decide; D-09 sets initial center on Mumbai, not the user.)
- WebGL2 detection library — `webgl-detect` npm package, or inline check via `canvas.getContext('webgl2')`. Either works.

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project intent
- `PRODUCT.md` — Brand personality ("easy, convenient, minimal"), anti-references (no nested cards, no gradients, no bureaucratic feel), design principles ("action first", "the map is the product").
- `CONTEXT.md` — Ubiquitous language: Issue, Report, Upvote, Claim, Resolve, Citizen, Repairer, Admin, Complaint Letter, SLA, Overdue. **Phase 1 only uses: Issue, Citizen, Repairer, Admin, Reported, Verified, In Progress, Resolved.**
- `DESIGN.md` — "Committed" color rule (30-60% of surface in one saturated color), "Choreographed" motion, flat layouts. **Phase 1 commits to amber as the committed color.** Components/typography left as "to be resolved" — to be filled in during/after Phase 1 implementation.

### Research (locked decisions + pitfalls)
- `.planning/research/SUMMARY.md` — Executive summary, key findings, phase ordering rationale, confidence assessment.
- `.planning/research/STACK.md` — Locked tech stack: Next.js 14.2.25, Prisma 6, NextAuth v5 beta, @google/genai, @vis.gl/react-google-maps, deck.gl 9.3.0, SWR, Resend, react-email.
- `.planning/research/ARCHITECTURE.md` — Service layer pattern, deck.gl `GoogleMapsOverlay` integration, Haversine in `lib/geo.ts`, status state machine, computed-not-stored scores, recommended project structure.
- `.planning/research/PITFALLS.md` — **Critical reading** for Phase 1: Pitfall #1 (deprecated native heatmap — use deck.gl), Pitfall #2 (deck.gl blank on some Android — WebGL2 detection, D-21/22 address this), Pitfall #8 (Prisma no PostGIS — use Float lat/lng), Pitfall #9 (NextAuth role in session — D-08), Pitfall #12 (Google Maps API key restriction + billing cap).

### Architecture Decision Records
- `docs/adr/0001-claim-resolve-lifecycle.md` — ADR-0001: Mandatory Claim + AI-verified Resolve. (Phase 3 reference, but the schema for status transitions starts in Phase 1.)
- `docs/adr/0002-reopen-resolved-issues.md` — ADR-0002: Reopen → Verified, not Reported. (Phase 3 reference.)

### Requirements traceability
- `.planning/REQUIREMENTS.md` — Phase 1 owns: AUTH-01, AUTH-02, AUTH-03, MAP-01, MAP-02, MAP-03, MAP-04, MAP-05, MAP-06, INFR-02, INFR-04.

## Existing Code Insights

### Reusable Assets
- **None** — the project is greenfield. No `src/`, no `app/`, no `components/`. The full scaffold, schema, and components are Phase 1 deliverables.

### Established Patterns
- **App Router with route groups** `(auth)` / `(main)` per ARCHITECTURE.md. Phase 1 ships only `(main)` (the map) and a `/login` page; `(auth)` can wait.
- **Service layer in `lib/services/`** — `heatmap.service.ts` (weight computation) and `auth.service.ts` (session/role helpers) are the two Phase 1 services. Other services (`issue`, `verification`, `ai`, `notification`) come in later phases.
- **SWR for reads, Server Actions for writes** — but Phase 1 has no writes. Reads: `useHeatmapData()` and `useIssues()` SWR hooks hit `/api/heatmap` and `/api/issues`.
- **Computed not stored** — heatmap weights and Civic Health Score are computed on-read, never cached. (Civic Health Score is Phase 5, but the pattern is established now.)
- **JWT session strategy** so middleware can read role — pattern locked, applied to all auth code in Phase 1.
- **Single committed color (amber)** — pattern locked, applied to all UI surfaces in Phase 1.

### Integration Points
- **Google Maps + deck.gl** — the map is `app/(main)/page.tsx` mounted via `dynamic(..., { ssr: false })`. The `HeatmapOverlay` component is the only place deck.gl is used in Phase 1.
- **Supabase Storage** — used by the seed script to upload JPEGs. No runtime uploads in Phase 1 (those come in Phase 2 with `INFR-03`).
- **Prisma client singleton** in `lib/db.ts` — Phase 1's User, Issue, and Category models are the only DB touchpoints.
- **NextAuth handler** at `app/api/auth/[...nextauth]/route.ts` — extends both `jwt` and `session` callbacks per D-08.
- **Middleware** at `middleware.ts` — checks session + role for any future role-gated routes. Phase 1 middleware is mostly permissive (no gated routes yet) but the structure is in place.

## Specific Ideas

- **Heatmap as the "wow" moment** — the first thing judges see should be a glowing amber heatmap over Mumbai with visible density clusters. The map IS the product per PRODUCT.md.
- **No gradients anywhere** — DESIGN.md and PRODUCT.md both forbid gradients. Even the heatmap uses opacity-not-color for intensity.
- **No nested cards / bureaucratic chrome** — the UI is flat: map is full-screen, chips are inline, the user menu is a single popover. No card-heavy admin layouts in Phase 1 (those are Phase 5).
- **Action-first CTA pattern** — when logged in, the "Report issue" CTA is the most visually prominent element after the heatmap itself. The user menu is in the top-right but secondary.
- **Demo confidence** — the seed should make the app look like it has been running for weeks, not 5 minutes. Mix of recent + older issues, varied status, multiple neighborhoods with hot spots.

## Deferred Ideas

None — discussion stayed within phase scope. Adjacent capabilities (Report flow, AI categorization, Verify chain, Claim/Resolve, XP/badges, Leaderboard, Dashboards, Notifications, Polish/Deploy) are explicitly out of scope per ROADMAP and were not proposed.

---

*Phase: 1-Foundation + Map Core*
*Context gathered: 2026-06-27*
