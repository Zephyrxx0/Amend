---
phase: 7
slug: fix-missing-config-broken-auth-and-security-issues
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-30
---

# Phase 7 — Validation Strategy

## Test Infrastructure

| Property | Value |
|----------|-------|
| Framework | vitest |
| Config file | vitest.config.ts |
| Quick run command | `pnpm test -- --reporter=verbose` |
| Full suite command | `pnpm test` |
| Estimated runtime | ~30 seconds |

## Sampling Rate

- After every task commit: Run `pnpm test`
- After every plan wave: Run `pnpm test && pnpm run build`
- Before `/gsd-verify-work`: Full suite must be green
- Max feedback latency: 45 seconds

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 07-01-01 | 01 | 1 | — | — | Env validation fails fast on missing vars | unit | `NODE_ENV=test tsx src/lib/env.ts` | ❌ W0 | pending |
| 07-01-02 | 01 | 1 | — | — | Middleware rejects unauthenticated /api/* requests | unit | `pnpm test -- middleware` | ❌ W0 | pending |
| 07-02-01 | 02 | 1 | — | T-07-01 | Server actions reject untrusted reporterId | unit | `pnpm test -- server-actions` | ❌ W0 | pending |
| 07-03-01 | 03 | 2 | — | T-07-02 | Security headers present on all responses | integration | `pnpm test -- security-headers` | ❌ W0 | pending |
| 07-04-01 | 04 | 2 | — | T-07-03 | Rate limiter rejects requests over threshold | unit | `pnpm test -- rate-limit` | ❌ W0 | pending |
| 07-05-01 | 05 | 2 | — | — | prisma db push succeeds | integration | `DIRECT_URL=... npx prisma db push --skip-generate` | ❌ W0 | pending |
| 07-06-01 | 06 | 2 | — | — | Clean production build with lint | build | `pnpm run build` | ❌ W0 | pending |

## Wave 0 Requirements

- [ ] `tests/phase-07-env.test.ts` — env validation fail-fast
- [ ] `tests/phase-07-auth.test.ts` — middleware and server action auth gates
- [ ] `tests/phase-07-security.test.ts` — security headers and rate limiting

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Firebase sign-in flow works end-to-end | — | Requires real Firebase credentials | Sign in via Google popup, verify session cookie set, verify /api/user/me returns profile |
| CSP does not block deck.gl heatmap | — | WebGL rendering cannot be tested in jsdom | Load homepage, verify map renders, check browser console for no CSP violations |
| Rate limiting in production | — | Vercel serverless resets state between invocations | Deploy and test with load tool |

## Validation Sign-Off

- [ ] All tasks have automated verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 45s
- [ ] nyquist_compliant: true set in frontmatter

**Approval:** pending
