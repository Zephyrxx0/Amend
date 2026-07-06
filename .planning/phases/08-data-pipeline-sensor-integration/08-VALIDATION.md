---
phase: 8
slug: data-pipeline-sensor-integration
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-07-06
---

# Phase 8 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest / jest |
| **Config file** | none — Wave 0 installs |
| **Quick run command** | `npm run test` |
| **Full suite command** | `npm run test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run test`
- **After every plan wave:** Run `npm run test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 08-01-01 | 01 | 1 | DATA-01 | — | N/A | unit | `npm run test -- src/lib/services/sensor.service.test.ts` | ❌ W0 | ⬜ pending |
| 08-01-02 | 01 | 1 | DATA-02 | — | N/A | unit | `npm run test -- src/lib/services/sensor.service.test.ts` | ❌ W0 | ⬜ pending |
| 08-02-01 | 02 | 2 | DATA-03 | — | CRON_SECRET | e2e | `curl -H "Authorization: Bearer test" http://localhost:3000/api/cron/fetch-aqi` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/lib/services/sensor.service.test.ts` — stubs for DATA-01, DATA-02
- [ ] `jest` or `vitest` install

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Vercel Cron | DATA-03 | Requires Vercel deployment | Deploy to staging and trigger manually from Vercel dashboard. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
