---
phase: 06
slug: polish-deploy
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-29
---

# Phase 06 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | vitest.config.ts (existing) |
| **Quick run command** | `pnpm test` |
| **Full suite command** | `pnpm build && pnpm test` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm build` (build verification is the primary validation for this phase)
- **After every plan wave:** Run `pnpm build && pnpm test`
- **Before `/gsd-verify-work`:** `pnpm build` must pass with zero errors/warnings
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 06-01-01 | 01 | 1 | INFR-01 | — | N/A | build | `pnpm build` | ❌ W0 | ⬜ pending |
| 06-01-02 | 01 | 1 | INFR-01 | — | N/A | build | `pnpm build` | ❌ W0 | ⬜ pending |
| 06-02-01 | 02 | 2 | INFR-01 | — | N/A | build | `pnpm build` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- None. Existing vitest infrastructure covers all project needs. This phase creates no business logic requiring unit tests — validation is via `pnpm build` passing clean, `pnpm test` passing, and manual verification of loading/error/empty states in the browser.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Loading skeletons render on /repairer | INFR-01 | Visual state, not testable via unit tests | Navigate to /repairer, verify skeleton rows render before data loads |
| Loading skeletons render on /admin | INFR-01 | Visual state | Navigate to /admin, verify skeleton cards render |
| Error state renders on /repairer | INFR-01 | Simulated failure | Navigate to /repairer with API down, verify error.tsx renders with retry button |
| Empty state renders for repairer | INFR-01 | Data-dependent | Navigate with no Verified/In Progress issues, verify empty message |
| Seed script creates all demo data | INFR-01 | Integration | Run `npx prisma db seed`, verify all tables populated via Prisma Studio |
| Demo flow E2E 60-90s | INFR-01 | Choreographed human path | Execute DEMO-SCRIPT.md steps in browser, verify no dead ends |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
