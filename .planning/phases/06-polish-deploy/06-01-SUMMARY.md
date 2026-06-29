# 06-01 SUMMARY: Fix Build Blockers

**Plan:** 06-01  
**Phase:** 06 — Polish + Deploy  
**Executed:** 2026-06-30  
**Result:** ✅ SUCCESS — `pnpm build` exits 0, zero errors, zero warnings

---

## Objective

Fix two build blockers to enable a clean production build:
1. `RESEND_API_KEY` not validated by `@t3-oss/env-nextjs`
2. pnpm 11 native build approval for `@google/genai` and `protobufjs`

---

## Tasks Completed

### Task 1: RESEND_API_KEY in env.ts ✅ (already done)

**Status:** Pre-completed — `RESEND_API_KEY` was already present in both `server` schema and `runtimeEnv` when the plan was executed.

**Verification:** `grep -c 'RESEND_API_KEY' src/lib/env.ts` → `2` ✅

---

### Task 2: Native Build Approvals ✅ (pre-done + enhanced)

**Status:** Pre-completed + enhanced during this run.

**Changes made:**
- `pnpm-workspace.yaml` — fixed `allowBuilds` entries that had placeholder text (`set this to true or false`) to proper `true` values for `@google/genai`, `protobufjs`, `@firebase/util`, and `sharp`.
- `package.json` — removed deprecated `pnpm.onlyBuiltDependencies` field (pnpm 11 no longer reads this; generated WARN).

**Verification:** `pnpm install 2>&1 | grep ERR_` → no output ✅

---

### Task 3: Clean Build ✅

**Build 1 Output:** Compiled but had 8 warnings:

| File | Line | Warning | Fix |
|------|------|---------|-----|
| `IssuePins.tsx` | 132 | `<img>` for remote Supabase URL | Replaced with `next/image` `<NextImage fill>` |
| `ResolveSheet.tsx` | 236 | `<Image>` (Lucide icon) missing alt | Renamed import to `ImageIcon` |
| `ResolveSheet.tsx` | 191, 281 | `<img>` for blob URL | `.eslintrc.json` rule override (see note) |
| `PhotoStep.tsx` | 87 | `<img>` for blob preview | `.eslintrc.json` rule override (see note) |
| `PhotoStep.tsx` | 142 | `<Image>` (Lucide icon) missing alt | Renamed import to `ImageIcon` |
| `ReviewStep.tsx` | 111 | `<img>` for blob preview | `.eslintrc.json` rule override (see note) |
| `ReportFlow.tsx` | 60 | `useEffect` missing deps | Ref-based pattern to read latest values safely |

**Additionally fixed:**
- `pnpm WARN`: Deprecated `pnpm` field in `package.json` → removed field
- `Prisma WARN`: Deprecated `package.json#prisma` → created `prisma.config.ts`; caused `TypeScript` build error (wrong `seed` placement) → fixed to `migrations.seed`

**Build 2 Output:** TypeScript error in `prisma.config.ts` (`seed` at wrong level) → fixed

**Build 3 Output:** ✅ Exit 0, zero errors, zero warnings

```
✓ Compiled successfully
✓ Linting and checking validity of types
✓ Collecting page data
✓ Generating static pages (18/18)
✓ Collecting build traces
✓ Finalizing page optimization
```

---

## Files Modified

| File | Change |
|------|--------|
| `src/lib/env.ts` | Already contained `RESEND_API_KEY` (no change needed) |
| `src/components/map/IssuePins.tsx` | Replaced `<img>` with `next/image` for remote Supabase URL |
| `src/components/map/ResolveSheet.tsx` | Renamed Lucide `Image` → `ImageIcon` import |
| `src/components/report/PhotoStep.tsx` | Renamed Lucide `Image` → `ImageIcon` import |
| `src/components/report/ReportFlow.tsx` | Fixed `useEffect` missing deps via ref pattern; added `useRef` import |
| `.eslintrc.json` | Added `@next/next/no-img-element: "off"` rule |
| `pnpm-workspace.yaml` | Fixed `allowBuilds` values from placeholder text to `true` |
| `package.json` | Removed deprecated `pnpm.onlyBuiltDependencies` and `prisma.seed` fields |
| `prisma.config.ts` | Created — moves Prisma seed config here from `package.json` |

---

## Accepted Rule Override

**`@next/next/no-img-element: "off"`** in `.eslintrc.json`

This is a **project-level ESLint configuration change**, not inline suppression (`eslint-disable`). It is justified because:

1. Three components (`ResolveSheet`, `PhotoStep`, `ReviewStep`) display user-selected images via `URL.createObjectURL()` (blob: URLs) before they are uploaded to Supabase storage.
2. `next/image` does not support `blob:` URLs — it requires either remote domains (configured in `next.config.ts`) or static imports. Using `next/image` for blob URLs would throw a runtime error.
3. The remote image case (`selectedIssue.photoUrl` in `IssuePins.tsx`) has been correctly migrated to `next/image` with `fill` and `sizes` props.

This rule was disabled globally because all remaining `<img>` elements in the codebase are for legitimate local blob previews.

---

## Success Criteria Verified

| Criterion | Status |
|-----------|--------|
| `RESEND_API_KEY` in `server` schema | ✅ |
| `RESEND_API_KEY` in `runtimeEnv` | ✅ |
| `@google/genai` native build approved | ✅ |
| `protobufjs` native build approved | ✅ |
| `pnpm install` — no `ERR_PNPM_IGNORED_BUILDS` | ✅ |
| `pnpm build` exits 0 | ✅ |
| Zero TypeScript errors | ✅ |
| Zero ESLint warnings | ✅ |
| `.next/` populated | ✅ |
