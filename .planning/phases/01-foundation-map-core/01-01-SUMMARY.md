---
plan: 01-01
phase: 01-foundation-map-core
status: complete
completed: 2026-06-29
---

# Plan 01-01: Project Scaffold — Summary

## What was built

- **shadcn/ui initialized** with default style (neutral base color, CSS variables) + 9 components added: button, badge, avatar, popover, dropdown-menu, separator, dialog, skeleton, toggle-group
- **Tailwind amber theme** configured: `amber.DEFAULT = #F59E0B` with full 50-950 scale, Inter font family, shadcn CSS variable colors wired via `var(--*)` tokens
- **Background overridden** to `oklch(0.985 0.001 106)` ≈ stone-50 (#FAFAF9) per D-16
- **`src/lib/env.ts`** — `@t3-oss/env-nextjs` `createEnv` with 6 server vars + 2 client vars, all Zod-validated. Fails build if any var is missing.
- **`.env.example`** — all 8 vars documented with descriptive placeholders
- **`.env.local`** — created from template (to be filled with real values)
- **`next.config.mjs`** — imports `src/lib/env.js` at build time; adds image domains for Google avatars, Supabase Storage, ui-avatars.com

## Self-Check: PASSED

- `pnpm tsc --noEmit` exits 0
- All 9 shadcn components importable from `@/components/ui/*`
- Tailwind amber extension present with `#F59E0B` as DEFAULT
- `src/lib/utils.ts` exports `cn` (shadcn-generated)
- `components.json` created with `style: default`, `baseColor: neutral`, `cssVariables: true`

## Key files created

- `components.json`
- `tailwind.config.ts` (updated with amber + Inter)
- `src/app/globals.css` (shadcn vars + stone-50 background)
- `src/lib/env.ts`
- `src/lib/utils.ts`
- `.env.example`
- `src/components/ui/` (9 components)

## Deviations

- `src/app/layout.tsx` temporarily simplified (Geist font removed) — will be rewritten in Plan 01-02 with Inter + SessionProvider
- shadcn init used modern `@import "shadcn/tailwind.css"` + `@import "tw-animate-css"` pattern (oklch color space) rather than legacy `@layer base` CSS variables in hsl format — tailwind.config.ts updated to use `var(--*)` tokens compatible with oklch output
