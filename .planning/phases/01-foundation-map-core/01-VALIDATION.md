---
phase: 1
slug: foundation-map-core
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-29
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None — greenfield, no existing tests |
| **Config file** | None — see Wave 0 |
| **Quick run command** | `pnpm tsc --noEmit` + `pnpm next build` |
| **Full suite command** | Same as quick — Phase 1 ships no test framework; verification is end-to-end browser smoke + seed-data check |

**Why no test framework in Phase 1:** The phase is mostly UI rendering and configuration wiring. Logic is concentrated in two small services (`heatmap.service.ts`, `issue.service.ts`) which are pure functions and can be tested in later phases when the team has time to set up Vitest. Phase 1 success is "the demo works in the browser," which is verified by manual UAT + the production build passing.

---

## Sampling Rate

- **Per task commit:** `pnpm tsc --noEmit` (cheap, catches most errors) + `pnpm next build` (catches bundler / Tailwind / shadcn issues)
- **Per wave merge:** Manual UAT pass — open `/` in browser, walk through each requirement
- **Phase gate:** All 11 requirements verified; seed script run end-to-end; production build passing
- **Max feedback latency:** ~60 seconds (`pnpm tsc --noEmit` is the fast loop)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| TBD-01 | 01 | 1 | AUTH-01 | T-01-01 | OAuth handshake uses `state` param + PKCE | Manual UAT | browser: complete Google sign-in | ⬜ pending | ⬜ pending |
| TBD-02 | 01 | 1 | AUTH-02 | T-01-02 | JWT cookie is httpOnly + secure | Manual UAT | browser: F5 after sign-in | ⬜ pending | ⬜ pending |
| TBD-03 | 01 | 1 | AUTH-03 | T-01-03 | Role never exposed in client bundle beyond session callback | Type check | `pnpm tsc --noEmit`; DevTools `useSession().data.user.role` | ⬜ pending | ⬜ pending |
| TBD-04 | 02 | 1 | MAP-01 | T-01-04 | Map only loads if `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` set; no fallback to demo mode | Build smoke | `pnpm next build` succeeds | ⬜ pending | ⬜ pending |
| TBD-05 | 02 | 1 | MAP-02 | T-01-05 | Heatmap data is `[lng, lat, weight]` only — no PII leaks | Manual UAT | DevTools Network: GET /api/heatmap payload check | ⬜ pending | ⬜ pending |
| TBD-06 | 02 | 1 | MAP-03 | T-01-06 | Pin color derived client-side from public status enum | Manual UAT | browser: 4 distinct pin colors visible at zoom 14+ | ⬜ pending | ⬜ pending |
| TBD-07 | 03 | 2 | MAP-04 | T-01-07 | Filter URL param is the only source of truth; no localStorage bypass | Manual UAT | browser: toggle chip, check URL `?cats=...` | ⬜ pending | ⬜ pending |
| TBD-08 | 03 | 2 | MAP-05 | T-01-08 | Heatmap weight formula is server-side in `heatmap.service.ts` | Manual UAT | seed with all resolved → heatmap dims significantly | ⬜ pending | ⬜ pending |
| TBD-09 | 03 | 2 | MAP-06 | T-01-09 | ScatterplotLayer used as fallback — verified on device without WebGL2 | Manual UAT (forced) | DevTools: disable WebGL2, reload, see scatter | ⬜ pending | ⬜ pending |
| TBD-10 | 04 | 1 | INFR-02 | T-01-10 | Prisma queries use pooled URL; migrations use direct URL | Build smoke | `pnpm prisma migrate dev` + `pnpm next build` | ⬜ pending | ⬜ pending |
| TBD-11 | 04 | 1 | INFR-04 | T-01-11 | Missing env var crashes build (no silent fallback) | Build smoke | remove one env var → `pnpm next build` fails | ⬜ pending | ⬜ pending |

*Status legend: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `prisma/schema.prisma` — User, Account, Session, VerificationToken, Category, Issue models
- [ ] `prisma/seed.ts` — 9 users + 6 categories + 40 issues + 10 JPEGs
- [ ] `public/seed-photos/*.jpg` — 8-10 stock JPEGs (Bandra street scene, Andheri pothole, Powai streetlight, etc.)
- [ ] `src/lib/env.ts` — Zod env validation
- [ ] `src/lib/db.ts` — Prisma client singleton
- [ ] `src/lib/auth.ts` — NextAuth v5 config
- [ ] `src/lib/constants.ts` — CATEGORIES, STATUS_COLORS, MUMBAI_CENTER
- [ ] `src/types/next-auth.d.ts` — Module augmentation for role
- [ ] `src/app/api/auth/[...nextauth]/route.ts` — NextAuth handler
- [ ] `src/app/api/heatmap/route.ts` — GET → WeightedPoint[]
- [ ] `src/app/api/issues/route.ts` — GET → IssueWithCategory[]
- [ ] `src/components/map/MapContainer.tsx` — APIProvider + Map (client)
- [ ] `src/components/map/DeckGlOverlay.tsx` — useMap + GoogleMapsOverlay (client)
- [ ] `src/components/map/layers.ts` — HeatmapLayer + ScatterplotLayer factories
- [ ] `src/components/map/useWebGL2Detection.ts` — Feature detection hook
- [ ] `src/components/map/IssuePins.tsx` — AdvancedMarker per issue (client)
- [ ] `src/components/FilterChips.tsx` — ToggleGroup bound to ?cats (client)
- [ ] `src/components/UserMenu.tsx` — useSession + DropdownMenu (client)
- [ ] `src/components/RoleChip.tsx` — Badge with role text
- [ ] `src/hooks/useHeatmapData.ts` — SWR '/api/heatmap' (client)
- [ ] `src/hooks/useIssues.ts` — SWR '/api/issues' (client)
- [ ] `src/lib/services/heatmap.service.ts` — computeWeightedPoints
- [ ] `src/lib/services/issue.service.ts` — listIssues
- [ ] `src/app/(main)/layout.tsx` — Server component wrapper (passes initial data to client)
- [ ] `src/app/(main)/page.tsx` — Dynamic-imported MapContainer
- [ ] `src/app/layout.tsx` — Root layout + SessionProvider
- [ ] `src/middleware.ts` — Edge middleware shell (permissive in Phase 1)
- [ ] `src/auth.config.ts` — Edge-safe auth config (for middleware)
- [ ] `next.config.mjs` — imports env.ts
- [ ] `components.json` — shadcn config
- [ ] `.env.example` — all required env vars
- [ ] `.env.local` — actual env values (gitignored)
- [ ] `tailwind.config.ts` — shadcn defaults + amber
- [ ] `app/globals.css` — Tailwind + CSS variables for amber

**No tests written in Phase 1.** The test framework decision (Vitest vs Jest vs Playwright) is deferred to a later phase. Phase 1 verification is end-to-end browser smoke + build smoke.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Google sign-in completes | AUTH-01 | OAuth requires live Google account; can't automate | Open `/`, click "Sign in with Google" in user menu, complete flow, land on map |
| Session persists across F5 | AUTH-02 | Browser refresh requires human trigger | Sign in, press F5, verify still signed in (avatar visible) |
| Role surfaced in `useSession()` | AUTH-03 | DevTools check on a live session | Open React DevTools, find SessionProvider, verify `session.user.role === 'CITIZEN'` |
| Full-screen map renders at `/` | MAP-01 | Visual confirmation | Open `/`, verify map fills entire viewport except chrome (chips + user menu) |
| Heatmap shows amber density | MAP-02 | Visual; data-driven | At zoom 10-12, verify amber glow concentrated over Bandra/Andheri/Powai |
| Pins show 4 status colors | MAP-03 | Visual + zoom-dependent | At zoom 14+, verify orange/blue/green/red pins visible |
| Filter chips toggle pins | MAP-04 | Interactive; URL state | Click "Pothole" chip, verify only pothole pins remain, verify `?cats=pothole` in URL |
| Heatmap dims with more resolved | MAP-05 | Data state change | Run `pnpm prisma db seed -- --all-resolved`, reload map, verify heatmap is much dimmer |
| ScatterplotLayer fallback | MAP-06 | Requires forcing WebGL2 off | DevTools → Settings → Preferences → "Disable WebGL" → reload → verify scatterplot renders |
| Prisma migrations work | INFR-02 | Requires live Supabase DB | `pnpm prisma migrate dev` from clean DB completes successfully |
| Env validation crashes build | INFR-04 | Requires missing env var | Temporarily remove `AUTH_SECRET`, run `pnpm next build`, verify it fails with clear message |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
