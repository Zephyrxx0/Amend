---
phase: 13
slug: advanced-notifications-push
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-07-08
---

# Phase 13 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `pnpm test -- --no-coverage --changed` |
| **Full suite command** | `pnpm test` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm test -- --no-coverage --changed`
- **After every plan wave:** Run `pnpm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 13-01-01 | 01 | 1 | NOTF-10 | — | N/A | unit | `pnpm test -- --no-coverage --changed` | ❌ W0 | ⬜ pending |
| 13-01-02 | 01 | 1 | NOTF-10 | T-13-01 | N/A | unit | `pnpm test -- --no-coverage --changed` | ❌ W0 | ⬜ pending |
| 13-02-01 | 02 | 2 | NOTF-11 | — | N/A | unit | `pnpm test -- --no-coverage --changed` | ❌ W0 | ⬜ pending |
| 13-02-02 | 02 | 2 | NOTF-12 | — | N/A | unit | `pnpm test -- --no-coverage --changed` | ❌ W0 | ⬜ pending |
| 13-03-01 | 03 | 3 | NOTF-11, NOTF-12 | — | N/A | unit | `pnpm test -- --no-coverage --changed` | ❌ W0 | ⬜ pending |
| 13-03-02 | 03 | 3 | NOTF-10, NOTF-11 | — | N/A | unit | `pnpm test -- --no-coverage --changed` | ❌ W0 | ⬜ pending |
| 13-01-03 | 01 | 1 | NOTF-10 | — | N/A | smoke | `pnpm test && npx web-push generate-vapid-keys --json` | ❌ W0 | ⬜ pending |
| 13-04-01 | 04 | 3 | NOTF-10, NOTF-11 | — | N/A | unit | `pnpm test -- --no-coverage --changed` | ❌ W0 | ⬜ pending |
| 13-04-02 | 04 | 3 | NOTF-10, NOTF-11 | — | N/A | unit | `pnpm test -- --no-coverage --changed` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/lib/__tests__/notification.service.test.ts` — notification service unit tests
- [ ] `src/lib/__tests__/email.service.test.ts` — extended email service tests

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Push notification delivery to browser | NOTF-10 | Requires HTTPS + live browser with push API support | Serve on HTTPS, grant notification permission, trigger notification, verify it appears |
| Push permission prompt UX | NOTF-10 | User gesture interaction, browser permission dialog | Click "Follow" on zone, verify permission prompt appears, accept/deny flows |
| Service worker registration | NOTF-10 | Browser API, no headless equivalent | Open DevTools → Application → Service Workers, verify sw.js is registered and active |
| Notification click deep link | NOTF-10 | Requires browser context | Click push notification, verify it opens correct URL (map centered on zone, etc.) |

*If none: "All phase behaviors have automated verification."*

---

## Validation Sign-Off

- [ ] All tasks have automated verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
