---
phase: 05
slug: dashboards-ai-features
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-29
---

# Phase 05 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^4.1.9 |
| **Config file** | vitest.config.ts |
| **Quick run command** | `pnpm test` |
| **Full suite command** | `pnpm test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm test`
- **After every plan wave:** Run `pnpm test` (full suite)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 0 | NOTF-01, NOTF-02 | T-05-01 / email injection | Email service renders templates to HTML; Resend API send; email failure is non-blocking | unit | `pnpm test tests/phase-05/email.service.test.ts -- -t "status change"` | ❌ W0 | ⬜ pending |
| 05-02-01 | 02 | 1 | AI-04, AI-05 | T-05-01 / prompt injection | AI generates structured letter/insights with Zod validation; returns fallback on failure | unit | `pnpm test tests/phase-05/ai.service.test.ts -- -t "complaint\|insights"` | ❌ W0 | ⬜ pending |
| 05-03-01 | 03 | 2 | AUTH-04 | T-05-01 / privilege escalation | promoteAction upgrades CITIZEN→REPAIRER; non-admin rejected; admin can only promote CITIZEN, not ADMIN | unit | `pnpm test tests/phase-05/admin.test.ts -- -t "promote"` | ❌ W0 | ⬜ pending |
| 05-03-02 | 03 | 2 | DASH-01, DASH-02, DASH-04 | N/A | API returns Verified+In Progress sorted overdue-first; stats (open, resolved, avg time); score 0-100 | integration | `pnpm test tests/phase-05/dashboard.test.ts -- -t "repairer\|admin stats\|health score"` | ❌ W0 | ⬜ pending |
| 05-04-01 | 04 | 3 | DASH-03 | N/A | AI Insights panel renders; generate button triggers Server Action | manual-only | N/A — requires Gemini API; manual UI verification | N/A | ⬜ pending |
| 05-05-01 | 05 | 3 | AI-04 | N/A | Complaint letter bottom sheet; copy text + download .txt; toast on success/error | manual-only | N/A — requires Gemini API; manual UI verification | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/phase-05/ai.service.test.ts` — stubs for AI-04 (complaint letter) and AI-05 (insights)
- [ ] `tests/phase-05/dashboard.test.ts` — stubs for DASH-01, DASH-02, DASH-04
- [ ] `tests/phase-05/email.service.test.ts` — stubs for NOTF-01
- [ ] `tests/phase-05/admin.test.ts` — stubs for AUTH-04
- [ ] `vitest.config.ts` — update `include` array to add `tests/phase-05/**/*.test.{ts,tsx}`
- [ ] `tests/phase-05/setup.ts` — shared fixtures (Prisma mock or test DB setup)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| AI Insights panel | DASH-03 | Requires live Gemini API call; structured output varies | Verify admin dashboard renders insight cards after clicking "Generate Insights"; check for Top Risk Zones, Recurring Issues, Response Time sections |
| Complaint letter bottom sheet | AI-04 | Requires live Gemini API + UI interaction | Tap "Generate complaint letter" in info window; verify sheet slides up with loading state → letter text appears → "Copy text" copies to clipboard → "Download .txt" triggers file save |
| Email deliverability | NOTF-02 | Cannot automate Resend send verification in CI | Trigger a status change; check Resend dashboard for delivered email; verify amber branding and correct content |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
