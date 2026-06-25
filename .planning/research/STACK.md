# Stack Research

**Domain:** Hyperlocal Civic Issue Tracker
**Researched:** 2026-06-25
**Confidence:** HIGH

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|------------------|
| Next.js | 14.2.25 | Full-stack React framework | App Router with RSC; 14.2.25 patches CVE-2025-29927 middleware bypass. Stay on 14.x per hackathon constraints. |
| TypeScript | ^5.5.0 | Type safety | Ships with Next.js 14; enables Prisma type generation and strict SDK typing |
| React | ^18.3.0 | UI library | Required by Next.js 14; supports Server Components and Suspense |
| Tailwind CSS | ^3.4.0 | Utility-first CSS | Works with shadcn/ui; JIT mode, no runtime cost |
| shadcn/ui | latest (CLI) | Component library | Copy-paste components; no version lock; uses Radix + Tailwind internally |
| Prisma | ^6.8.0 | ORM + migrations | Type-safe queries, works with Supabase PostgreSQL; use v6 (v7 released Nov 2025 but too new for hackathon stability) |
| @prisma/client | ^6.8.0 | Database client | Auto-generated from schema; type-safe CRUD |
| next-auth | 5.0.0-beta.25 | Authentication | v5 beta is stable enough for production; native App Router support, Google provider built-in |
| @google/genai | ^2.10.0 | Gemini AI SDK | New unified SDK (replaces deprecated @google/generative-ai which EOLs Aug 2025); supports Gemini 1.5 Flash + Pro |
| @vis.gl/react-google-maps | ^1.5.5 | Google Maps React wrapper | Official Google-sponsored; declarative Map/Marker/InfoWindow components |
| deck.gl | ^9.3.0 | Heatmap visualization | Google Maps native HeatmapLayer deprecated May 2025 (removal May 2026); deck.gl is Google's recommended replacement |
| @deck.gl/google-maps | ^9.3.0 | deck.gl ↔ Google Maps bridge | GoogleMapsOverlay class integrates deck.gl layers onto Google Maps |
| @deck.gl/aggregation-layers | ^9.3.0 | HeatmapLayer | Contains HeatmapLayer for density visualization |
| SWR | ^2.2.5 | Client-side data fetching | Stale-while-revalidate; works with App Router client components; no global store needed |
| resend | ^4.1.0 | Transactional email | Simple API, React Email support, Vercel-native |
| react-email | ^4.0.0 | Email templates | Unified package (replaces @react-email/components); JSX email authoring with Tailwind support |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @react-pdf/renderer | ^4.3.0 | PDF generation | AI complaint letter export; renders React components to PDF |
| sharp | ^0.34.3 | Server-side image processing | Resize/compress uploaded photos before Supabase storage (route handler) |
| browser-image-compression | ^2.0.2 | Client-side image compression | Compress photos before upload to reduce bandwidth |
| @supabase/supabase-js | ^2.45.0 | Supabase Storage client | Photo upload/download; signed URLs for images |
| zod | ^3.23.0 | Schema validation | API route input validation; form validation; Prisma input guards |
| date-fns | ^4.1.0 | Date manipulation | SLA breach calculation; issue aging; relative time display |
| lucide-react | latest | Icons | Default icon set for shadcn/ui; tree-shakeable |
| clsx | ^2.1.0 | Conditional classes | className composition in components |
| tailwind-merge | ^2.5.0 | Tailwind class dedup | Merge conflicting Tailwind classes (used by shadcn/ui cn() utility) |
| @radix-ui/* | (managed by shadcn) | Accessible primitives | Installed per-component via shadcn CLI; don't install manually |
| nanoid | ^5.0.0 | ID generation | Short, URL-safe IDs for shareable issue links |
| @t3-oss/env-nextjs | ^0.11.0 | Env validation | Type-safe environment variables with Zod schemas |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| eslint + eslint-config-next | Linting | Ships with create-next-app; use Next.js recommended rules |
| prettier + prettier-plugin-tailwindcss | Formatting | Auto-sort Tailwind classes |
| prisma studio | DB GUI | `npx prisma studio` for visual data inspection |
| @faker-js/faker | Seed data | Generate realistic test issues/users for demo |
| tsx | Script runner | Run TypeScript seed scripts directly |

## Installation

```bash
# Core framework
npx create-next-app@14 mend --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"

# Upgrade to security-patched Next.js 14
npm i next@14.2.25 react@18.3.1 react-dom@18.3.1

# shadcn/ui initialization
npx shadcn@latest init

# Auth
npm i next-auth@beta @auth/prisma-adapter

# Database
npm i prisma@6 @prisma/client@6
npx prisma init

# AI
npm i @google/genai

# Maps + Heatmap (deck.gl replaces deprecated Google Maps HeatmapLayer)
npm i @vis.gl/react-google-maps @deck.gl/core @deck.gl/google-maps @deck.gl/aggregation-layers @deck.gl/layers

# Data fetching
npm i swr

# Email
npm i resend react-email

# Storage
npm i @supabase/supabase-js

# Supporting
npm i zod date-fns nanoid @t3-oss/env-nextjs
npm i sharp @react-pdf/renderer browser-image-compression
npm i clsx tailwind-merge lucide-react

# Dev tools
npm i -D prettier prettier-plugin-tailwindcss @faker-js/faker tsx
```

## Key Implementation Patterns

### Prisma + Supabase Connection

```prisma
// schema.prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")        // Pooled: port 6543, ?pgbouncer=true
  directUrl = env("DIRECT_URL")          // Direct: port 5432 (for migrations)
}
```

```env
# .env
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"
```

Key points:
- Port 6543 = Supavisor connection pooler (use for Prisma Client queries)
- Port 5432 = direct connection (use for `prisma migrate` / `prisma db push`)
- `?pgbouncer=true` disables prepared statements (required for pooler compatibility)

### Gemini AI SDK Usage

```typescript
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Vision: categorize issue from photo (Gemini 1.5 Flash)
const response = await ai.models.generateContent({
  model: 'gemini-1.5-flash',
  contents: [
    { text: 'Categorize this civic issue photo...' },
    { inlineData: { mimeType: 'image/jpeg', data: base64Image } }
  ],
});

// Text: generate complaint letter (Gemini 1.5 Pro)
const letter = await ai.models.generateContent({
  model: 'gemini-1.5-pro',
  contents: 'Generate a formal complaint letter...',
});
```

### deck.gl Heatmap on Google Maps

```typescript
import { Map } from '@vis.gl/react-google-maps';
import { GoogleMapsOverlay } from '@deck.gl/google-maps';
import { HeatmapLayer } from '@deck.gl/aggregation-layers';

// Create overlay with heatmap
const overlay = new GoogleMapsOverlay({
  layers: [
    new HeatmapLayer({
      data: issues,
      getPosition: d => [d.longitude, d.latitude],
      getWeight: d => d.severity,
      radiusPixels: 60,
    }),
  ],
});

// Attach to map instance via useMap() hook
const map = useMap();
useEffect(() => {
  if (map) overlay.setMap(map);
  return () => overlay.setMap(null);
}, [map]);
```

### NextAuth v5 with App Router

```typescript
// auth.ts (root)
import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/prisma';

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [Google],
});

// app/api/auth/[...nextauth]/route.ts
export { handlers as GET, handlers as POST } from '@/auth';
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| @google/genai | @google/generative-ai | Never — deprecated, EOL Aug 2025 |
| @google/genai | @ai-sdk/google (Vercel AI SDK) | When you need streaming UI helpers or tool-use abstractions; adds complexity |
| deck.gl HeatmapLayer | Google Maps visualization library | Never — deprecated May 2025, removed May 2026 |
| next-auth v5 beta | Clerk / Auth0 | When you need managed auth; overkill for hackathon |
| next-auth v5 beta | Better Auth | When you need more control than NextAuth; newer, less ecosystem support |
| Prisma v6 | Prisma v7 | After v7 matures (released Nov 2025); v6 is battle-tested with Supabase |
| Prisma v6 | Drizzle ORM | When you want SQL-like syntax; less auto-generation, more manual work |
| SWR | TanStack Query (React Query) | When you need complex cache invalidation patterns; SWR is simpler and Vercel-native |
| @react-pdf/renderer | jsPDF | When you need purely client-side PDF without React; less flexible layout |
| react-email | MJML / email-templates | When not using React; react-email is natural with this stack |
| Supabase Storage | Cloudinary / AWS S3 | When you need on-the-fly transforms; adds complexity for hackathon |
| sharp | Next.js Image Optimization | sharp is for upload processing; Next/Image is for display optimization (use both) |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| @google/generative-ai | EOL August 31, 2025; no new features | @google/genai (unified SDK) |
| Google Maps HeatmapLayer (visualization library) | Deprecated May 2025; removed May 2026 | deck.gl HeatmapLayer via @deck.gl/google-maps |
| Redux / Zustand | Overkill for this app; Server Components reduce client state | React state + SWR (per project constraints) |
| next-auth v4 (stable) | No native App Router support; requires pages/ workarounds | next-auth@beta (v5) |
| @react-email/components | Deprecated; unified into react-email package | react-email ^4.0.0 |
| Docker | Not needed for Vercel deployment; adds build complexity | Vercel serverless functions |
| raw SQL | Loses type safety; Prisma handles all needed queries | Prisma ORM |
| Mongoose / MongoDB | Project uses PostgreSQL (Supabase) | @prisma/client with PostgreSQL |
| styled-components / CSS Modules | Conflicts with Tailwind-first approach; shadcn uses Tailwind | Tailwind CSS |
| React.useContext for global state | Prop drilling solved by Server Components; SWR handles server state | SWR + component composition |
| google-map-react (old library) | Unmaintained; no TypeScript; no official support | @vis.gl/react-google-maps |
| @googlemaps/react-wrapper | Low-level; no components; just a script loader | @vis.gl/react-google-maps |
| Prisma Accelerate | Paid service; Supabase Supavisor provides pooling for free | Supabase connection pooler (port 6543) |
| next/image with external loader for uploads | Overcomplicates upload flow | sharp for processing + Supabase Storage for hosting |

## Version Compatibility

### Critical Compatibility Notes

1. **Next.js 14.2.25** — Must use this exact patch minimum. Earlier 14.x versions have CVE-2025-29927 (middleware auth bypass). Do NOT use 14.2.24 or below in production.

2. **next-auth@beta + Prisma** — Use `@auth/prisma-adapter` (not `@next-auth/prisma-adapter` which is for v4). The adapter requires Prisma's User/Account/Session/VerificationToken models.

3. **@google/genai** — Requires Node.js 20+. Vercel serverless functions default to Node 20, so this is compatible. Do NOT mix with old `@google/generative-ai` — the APIs are completely different.

4. **deck.gl 9.x + Google Maps** — Requires Google Maps in Vector rendering mode (map ID with vector map type in Google Cloud Console). Without vector maps, deck.gl falls back to overlaid mode (less performant but functional).

5. **Prisma 6.x + Supabase** — Must use `?pgbouncer=true` on pooled URL. Prisma 6 generates prepared statements by default; this flag disables them for Supavisor compatibility.

6. **SWR + App Router** — SWR hooks only work in Client Components (`'use client'`). Use Server Components for initial data fetch, pass to client components with SWR for revalidation.

7. **sharp on Vercel** — Vercel auto-installs sharp for image optimization. For custom usage in route handlers, it works out of the box on Vercel serverless. No special config needed.

8. **React 18.3.x** — Required by Next.js 14. Do NOT upgrade to React 19 (requires Next.js 15+).

9. **@react-pdf/renderer** — Requires `'use client'` for browser rendering. For server-side PDF generation in route handlers, use `renderToBuffer()` which works in Node.js.

10. **Tailwind CSS 3.x** — shadcn/ui is compatible with Tailwind 3. Tailwind v4 has breaking changes in config format; stay on v3 with Next.js 14.

## Sources

- npm registry: package version verification for all packages
- Google Maps Platform deprecation notice (May 2025): https://developers.google.com/maps/documentation/javascript/visualization
- Google Maps + deck.gl migration guide: https://developers.google.com/maps/documentation/javascript/examples/deckgl-heatmap
- @vis.gl/react-google-maps deck.gl integration: https://visgl.github.io/react-google-maps/docs/guides/deckgl-integration
- @google/genai SDK docs: https://googleapis.github.io/js-genai/
- Google GenAI SDK migration guide: https://ai.google.dev/gemini-api/docs/migrate
- Prisma + Supabase setup: https://www.prisma.io/docs/orm/v6/prisma-client/setup-and-configuration/databases-connections/pgbouncer
- Supabase connection pooling (Supavisor): port 6543 with pgbouncer=true parameter
- NextAuth v5 migration guide: https://authjs.dev/getting-started/migrating-to-v5
- CVE-2025-29927 (Next.js middleware bypass): fixed in 14.2.25 — https://github.com/advisories/GHSA-f82v-jwr5-mffw
- SWR + Next.js App Router: https://swr.vercel.app/docs/with-nextjs
- Resend + Next.js integration: https://resend.com/docs/send-with-nextjs
- React Email 4.0+ unified package: https://react.email/docs/getting-started/updating-react-email
