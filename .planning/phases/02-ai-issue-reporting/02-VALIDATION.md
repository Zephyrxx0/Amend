---
phase: 02
slug: ai-issue-reporting
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-29
---

# Phase 02 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + React Testing Library |
| **Config file** | vitest.config.ts (created by Plan 01) |
| **Quick run command** | `pnpm test tests/phase-02` |
| **Full suite command** | `pnpm test` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm test tests/phase-02`
- **After every plan wave:** Run `pnpm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| N/A | N/A | W0 | REPT-01 | T-01 | Photo upload → compression → preview renders | integration | `pnpm test -t "photo upload"` | ❌ W0 | ⬜ pending |
| N/A | N/A | W0 | REPT-02 | T-02 | Geolocation → pin appears at correct coords → draggable | integration | `pnpm test -t "location auto-detect"` | ❌ W0 | ⬜ pending |
| N/A | N/A | W0 | REPT-03 | T-03 | Gemini categorizes photo → returns valid AIResult | unit | `pnpm test -t "categorize photo"` | ❌ W0 | ⬜ pending |
| N/A | N/A | W0 | REPT-04 | T-04 | User edits AI fields → data persists to submit | unit | `pnpm test -t "edit ai fields"` | ❌ W0 | ⬜ pending |
| N/A | N/A | W0 | REPT-05 | T-05 | Issue appears on map after submit → SWR cache updated | integration | `pnpm test -t "issue appears on map"` | ❌ W0 | ⬜ pending |
| N/A | N/A | W0 | REPT-06 | T-06 | Photo compressed to <500KB → JPEG format verified | unit | `pnpm test -t "photo compression"` | ❌ W0 | ⬜ pending |
| N/A | N/A | W0 | REPT-07 | T-07 | Nearby issues shown within 100m → same-category sorted first | unit | `pnpm test -t "nearby issues"` | ❌ W0 | ⬜ pending |
| N/A | N/A | W0 | AI-01 | T-08 | Gemini returns valid JSON with category + severity + description | unit | `pnpm test -t "ai categorization"` | ❌ W0 | ⬜ pending |
| N/A | N/A | W0 | AI-02 | T-09 | Malformed AI output → Zod catch → fallback to defaults | unit | `pnpm test -t "ai fallback"` | ❌ W0 | ⬜ pending |
| N/A | N/A | W0 | AI-03 | T-10 | Rate limit → exponential backoff → eventual success | unit (mock) | `pnpm test -t "ai retry"` | ❌ W0 | ⬜ pending |
| N/A | N/A | W0 | INFR-03 | T-11 | Photo uploaded to Supabase → public URL accessible | integration | `pnpm test -t "supabase upload"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

> Test files listed below are created alongside implementation by their respective plans (not as a separate pre-wave). Plan 01 creates `vitest.config.ts` and `tests/phase-02/setup.ts`. Unit/integration test files are created by the plan that implements the feature they test.

- [ ] `tests/phase-02/ai.service.test.ts` — covers AI-01, AI-02, AI-03 (mock Gemini responses) — created in Plan 02
- [ ] `tests/phase-02/issue.service.test.ts` — covers REPT-07 (nearby query), REPT-05 (creation) — created in Plan 03
- [ ] `tests/phase-02/compression.test.ts` — covers REPT-06 (size + dimensions verification) — created in Plan 04
- [ ] `tests/phase-02/ReportFlow.test.tsx` — covers REPT-01, REPT-02, REPT-04 (component integration) — created in Plan 05
- [ ] `tests/phase-02/setup.ts` — shared test fixtures (mock files, coordinates, AI responses) — created in Plan 01
- [ ] Framework config: `vitest.config.ts` — created in Plan 01

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Camera capture on mobile | REPT-01 | Requires physical device with camera | Open report flow on mobile, verify native camera opens via `capture="environment"` |
| Gemini API key configuration | AI-01 | Requires user to obtain key from Google AI Studio | Verify `GEMINI_API_KEY` in `.env.local`, test AI categorization in dev |
| Supabase Storage bucket | INFR-03 | One-time dashboard setup | Verify `issue-photos` bucket exists with public read access |
| shadcn Sheet install | D-01 | CLI install | Run `npx shadcn add sheet` and verify component appears in `src/components/ui/` |
| Geocoding API integration | REPT-02 | Requires Google Maps API key with Geocoding API enabled | Drag pin on map, verify neighborhood label updates |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
