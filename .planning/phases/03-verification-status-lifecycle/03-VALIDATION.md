---
phase: 03
slug: verification-status-lifecycle
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-29
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest (configured in project) |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `pnpm test -- --testPathPattern="(verification|status)" --bail` |
| **Full suite command** | `pnpm test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm test -- --testPathPattern="(verification|status)" --bail`
- **After every plan wave:** Run `pnpm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | VERF-04, STAT-07 | — | Schema enforces unique upvotes | unit | `pnpm test -- -t "schema"` | ❌ W0 | ⬜ pending |
| 03-01-02 | 01 | 1 | VERF-04, STAT-07 | — | Types match schema | unit | `pnpm test -- -t "types"` | ❌ W0 | ⬜ pending |
| 03-01-03 | 01 | 1 | VERF-04, STAT-07 | T-P3-01 | DB push applies schema changes | infra | `npx prisma db push` | N/A | ⬜ pending |
| 03-04-01 | 04 | 1 | AI-06 | T-P3-05 | Validates photo format before Gemini call | integration | `pnpm test -- -t "photo comparison"` | ❌ W0 | ⬜ pending |
| 03-04-02 | 04 | 1 | STAT-05 | T-P3-05 | RLS on resolution photo bucket | integration | `pnpm test -- -t "storage"` | ❌ W0 | ⬜ pending |
| 03-02-01 | 02 | 2 | VERF-01, VERF-02 | T-P3-01 | Server-side Haversine re-validates proximity | unit | `pnpm test -- -t "verification.service"` | ❌ W0 | ⬜ pending |
| 03-02-02 | 02 | 2 | VERF-01, VERF-03, VERF-04 | T-P3-01 | Atomic upvote+count+transition in transaction | integration | `pnpm test -- -t "auto-verify"` | ❌ W0 | ⬜ pending |
| 03-03-01 | 03 | 2 | STAT-01→STAT-06 | T-P3-04 | All transitions validated server-side | unit | `pnpm test -- -t "status state machine"` | ❌ W0 | ⬜ pending |
| 03-03-02 | 03 | 2 | VERF-05, STAT-07 | T-P3-04 | Structured error codes for invalid transitions | integration | `pnpm test -- -t "claim\|resolve\|reopen\|unclaim"` | ❌ W0 | ⬜ pending |
| 03-05-01 | 05 | 3 | VERF-01, STAT-01 | T-P3-02 | Role-aware actions; admin verify separate from upvote | component | `pnpm test -- -t "IssuePins"` | ❌ W0 | ⬜ pending |
| 03-05-02 | 05 | 3 | VERF-03 | T-P3-02 | Mini-map renders when accuracy >500m | component | `pnpm test -- -t "AccuracyMiniMap"` | ❌ W0 | ⬜ pending |
| 03-05-03 | 05 | 3 | STAT-05, AI-06 | T-P3-05 | AI result shown, submit always enabled | component | `pnpm test -- -t "ResolveSheet"` | ❌ W0 | ⬜ pending |
| 03-05-04 | 05 | 3 | VERF-02, STAT-04 | T-P3-04 | Sonner toasts render on error codes | component | `pnpm test -- -t "Sonner"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/verification.service.test.ts` — covers VERF-01, VERF-02, VERF-04
- [ ] `tests/status.service.test.ts` — covers STAT-01 through STAT-07
- [ ] `tests/ai.service.test.ts` — extend existing with AI-06 (photo comparison)
- [ ] `tests/actions/verify.test.ts` — covers upvote Server Action
- [ ] `tests/actions/status.test.ts` — covers claim/resolve/reopen Server Actions
- [ ] `tests/components/IssuePins.test.tsx` — covers info window role-aware actions
- [ ] Confirm vitest config — `vitest.config.ts` exists for import path resolution

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Info window mini-map draggable pin | VERF-03 | Google Maps JS API cannot be meaningfully tested in JSDOM | Open map, tap pin >500m from user with bad GPS, verify mini-map renders with draggable pin |
| Bottom sheet resolve flow | STAT-05, AI-06 | Sheet animation + photo capture cannot be automated in JSDOM | Open as repairer, claim an issue, tap Resolve, verify 2-step sheet with photo upload and AI comparison |
| SWR optimistic upvote count update | VERF-01 | Optimistic UI update requires real SWR cache + network | Tap upvote, verify count increments immediately before server response |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
