---
phase: 11
slug: municipal-operations-dashboard
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-07-07
---

# Phase 11 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (^4.1.9) |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `pnpm test -- --reporter=verbose` |
| **Full suite command** | `pnpm test` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm test -- --reporter=verbose`
- **After every plan wave:** Run `pnpm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 11-01-01 | 01 | 1 | MUNI-01 | — | N/A | Smoke | manual (visual/layout) | ❌ W0 | ⬜ pending |
| 11-02-01 | 02 | 1 | MUNI-02 | — | Alert status transitions — forward only (no destructive) | Unit | `pnpm test -- tests/phase-11/alert.service.test.ts` | ❌ W0 | ⬜ pending |
| 11-03-01 | 03 | 1 | MUNI-03 | — | N/A | Unit | `pnpm test -- tests/phase-11/analytics.service.test.ts` | ❌ W0 | ⬜ pending |
| 11-04-01 | 04 | 1 | MUNI-04 | — | N/A | Unit | `pnpm test -- tests/phase-11/deployment.service.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/phase-11/alert.service.test.ts` — stubs for MUNI-02
- [ ] `tests/phase-11/analytics.service.test.ts` — stubs for MUNI-03
- [ ] `tests/phase-11/deployment.service.test.ts` — stubs for MUNI-04

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Split-pane layout rendering (60/40 map + data panel) | MUNI-01 | Visual layout — CSS grid, responsive stacking, tab switching | Open `/municipal` at >1024px: left pane has map, right pane has tabs. Resize below 1024px: map stacks above data panel. Click each tab to verify correct panel renders. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
