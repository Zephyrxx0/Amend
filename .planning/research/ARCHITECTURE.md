# Architecture Research

**Domain:** Hyperlocal Civic Issue Tracker
**Researched:** 2026-06-25
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        BROWSER (Client)                         │
│  ┌──────────┐  ┌──────────────┐  ┌──────────┐  ┌───────────┐  │
│  │  Map +   │  │ Issue Report │  │Dashboard │  │  Auth UI  │  │
│  │ deck.gl  │  │    Forms     │  │  Views   │  │ (NextAuth)│  │
│  │ Heatmap  │  │              │  │          │  │           │  │
│  └────┬─────┘  └──────┬───────┘  └────┬─────┘  └─────┬─────┘  │
└───────┼────────────────┼───────────────┼──────────────┼─────────┘
        │                │               │              │
        │  SWR fetches   │ Server Actions │  SWR/fetch  │ NextAuth
        ▼                ▼               ▼              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NEXT.JS 14 APP ROUTER                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ API Routes   │  │Server Actions│  │   Middleware         │  │
│  │ /api/issues  │  │ (mutations)  │  │  (auth + role gate)  │  │
│  │ /api/heatmap │  │              │  │                      │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────────────────┘  │
│         │                  │                                    │
│  ┌──────┴──────────────────┴────────────────────────────────┐   │
│  │                   SERVICE LAYER                           │   │
│  │  IssueService │ VerificationService │ AIService │ GeoUtil │   │
│  └──────┬──────────────────┬────────────────┬───────────────┘   │
└─────────┼──────────────────┼────────────────┼───────────────────┘
          │                  │                │
          ▼                  ▼                ▼
┌──────────────┐  ┌──────────────────┐  ┌──────────────┐
│   Prisma +   │  │  Supabase        │  │  Gemini AI   │
│  PostgreSQL  │  │  Storage         │  │  (Flash/Pro) │
│  (Supabase)  │  │  (photos)        │  │              │
└──────────────┘  └──────────────────┘  └──────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|---------------|----------------------|
| Map + deck.gl Heatmap | Render issue pins + density heatmap overlay | `@vis.gl/react-google-maps` + `@deck.gl/google-maps` + `@deck.gl/aggregation-layers` |
| Issue Report Forms | Photo capture, location pick, submit | Client component with `useFormStatus`, file input |
| Dashboard Views | Repairer queue, admin insights, leaderboard | Server Components with SWR for live updates |
| API Routes | Read-heavy endpoints (heatmap data, lists) | `app/api/*/route.ts` exporting GET handlers |
| Server Actions | All mutations (create, verify, claim, resolve) | `'use server'` functions in `app/actions/` |
| Middleware | Auth gate, role-based route protection | `middleware.ts` checking NextAuth session + role |
| Service Layer | Business logic isolation | Pure TypeScript modules in `src/lib/services/` |
| Prisma + PostgreSQL | Data persistence, relations, queries | Prisma Client singleton, schema models |
| Supabase Storage | Photo blob storage with CDN URLs | `@supabase/supabase-js` client, signed upload URLs |
| Gemini AI | Image categorization, letter generation, insights | `@google/genai` SDK, server-side only |

## Recommended Project Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── layout.tsx
│   ├── (main)/
│   │   ├── layout.tsx                  # Authenticated shell with nav
│   │   ├── page.tsx                    # Map view (default)
│   │   ├── report/page.tsx             # Issue report form
│   │   ├── issues/
│   │   │   └── [id]/page.tsx           # Issue detail
│   │   ├── dashboard/
│   │   │   ├── page.tsx                # Repairer dashboard
│   │   │   └── admin/page.tsx          # Admin insights
│   │   └── leaderboard/page.tsx
│   ├── api/
│   │   ├── issues/
│   │   │   ├── route.ts               # GET list, POST create
│   │   │   └── [id]/route.ts          # GET single, PATCH update
│   │   ├── heatmap/route.ts           # GET heatmap weight data
│   │   ├── upload/route.ts            # POST signed URL generation
│   │   └── auth/[...nextauth]/route.ts
│   ├── actions/
│   │   ├── issues.ts                  # create, verify, claim, resolve, reopen
│   │   ├── upload.ts                  # file upload orchestration
│   │   └── ai.ts                      # categorize, verify-photo, generate-letter
│   ├── layout.tsx                     # Root layout + providers
│   └── globals.css
├── components/
│   ├── map/
│   │   ├── MapContainer.tsx           # APIProvider + Map wrapper
│   │   ├── HeatmapOverlay.tsx         # deck.gl HeatmapLayer
│   │   ├── IssuePins.tsx              # AdvancedMarker clusters
│   │   └── LocationPicker.tsx         # Click-to-place for reporting
│   ├── issues/
│   │   ├── ReportForm.tsx
│   │   ├── IssueCard.tsx
│   │   ├── StatusBadge.tsx
│   │   └── VerifyButton.tsx
│   ├── dashboard/
│   │   ├── RepairerQueue.tsx
│   │   └── AdminInsights.tsx
│   └── ui/                            # shadcn/ui components
├── lib/
│   ├── services/
│   │   ├── issue.service.ts           # Issue CRUD + lifecycle
│   │   ├── verification.service.ts    # Proximity check + vote counting
│   │   ├── ai.service.ts             # Gemini wrapper (categorize, verify, generate)
│   │   ├── heatmap.service.ts        # Aggregate issue data → weights
│   │   └── notification.service.ts   # Resend email triggers
│   ├── db.ts                          # Prisma client singleton
│   ├── auth.ts                        # NextAuth config
│   ├── supabase.ts                    # Supabase client (server)
│   ├── geo.ts                         # Haversine + proximity utils
│   └── constants.ts                   # VERIFICATION_RADIUS, SLA times, etc.
├── hooks/
│   ├── useGeolocation.ts              # Browser geolocation with permission
│   ├── useHeatmapData.ts             # SWR fetch for heatmap weights
│   └── useIssues.ts                   # SWR fetch with filters
├── types/
│   └── index.ts                       # Shared TypeScript types
└── middleware.ts                       # Auth + role gate
```

### Structure Rationale

- **Route groups `(auth)` / `(main)`** — Separate unauthenticated (login) from authenticated layouts without affecting URL structure.
- **Server Actions in `app/actions/`** — Colocated mutation logic callable from any client component; keeps route handlers lean (read-only).
- **Service layer in `lib/services/`** — Business logic decoupled from HTTP/action layer; testable in isolation.
- **Map components isolated** — The map is client-only and heavy; isolating it prevents accidental SSR of Google Maps SDK.
- **`lib/geo.ts` utility** — Haversine calculation is pure math; shared between verification service and client-side proximity hints.
- **SWR for reads, Server Actions for writes** — Matches Next.js 14 recommended pattern; SWR handles revalidation after mutations via `mutate()`.

## Architectural Patterns

### Map Data Flow

```
┌─────────────┐     SWR fetch      ┌──────────────┐     Prisma query     ┌────────────┐
│  MapContainer│ ──────────────────►│ GET /api/    │ ───────────────────►│ PostgreSQL │
│  (client)   │◄────────────────── │ heatmap      │◄─────────────────── │            │
│             │   WeightedPoint[]   │              │   issues grouped    │            │
└──────┬──────┘                     └──────────────┘   by lat/lng        └────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│  deck.gl HeatmapLayer (GoogleMapsOverlay)   │
│  - data: [{position: [lng,lat], weight: N}] │
│  - intensity: based on issue count + age    │
│  - radiusPixels: 30-60 (zoom-adaptive)      │
└─────────────────────────────────────────────┘
```

**Pattern:** The `@vis.gl/react-google-maps` `<Map>` component renders the base map. A `useMap()` hook provides the map instance to a `<DeckGLOverlay>` component that creates a `GoogleMapsOverlay` with a `HeatmapLayer`. This replaces the deprecated native `google.maps.visualization.HeatmapLayer` (deprecated May 2025, sunset May 2026).

**Weight calculation:** Each issue contributes weight based on: `base(1) + upvotes(0.2 each) + age_factor(0-2, linear over SLA)`. Resolved issues subtract weight (cooling effect).

### AI Integration

```
┌──────────┐  Server Action    ┌────────────────┐   @google/genai   ┌──────────────┐
│  Client  │ ────────────────► │ actions/ai.ts  │ ────────────────► │  Gemini API  │
│  Form    │                   │ (use server)   │                   │              │
│          │◄──────────────────│                │◄──────────────────│  Flash/Pro   │
│          │  categorization   │  ai.service.ts │   structured JSON │              │
└──────────┘  result           └────────────────┘                   └──────────────┘
```

**Pattern:** All Gemini calls go through Server Actions (not API routes) because:
1. They're triggered by user mutations (report, resolve, generate letter)
2. Server Actions keep the API key server-side with zero client exposure
3. They integrate naturally with form submissions and `useFormStatus`

**Model selection:**
- **Gemini Flash** — Image categorization (fast, cheap, vision-capable), photo verification
- **Gemini Pro** — Complaint letter generation, admin insights summarization (better reasoning)

**Structured output:** Use Gemini's JSON mode with a schema to get typed responses:
```typescript
// ai.service.ts
const result = await model.generateContent({
  contents: [{ role: 'user', parts: [imagePart, { text: prompt }] }],
  generationConfig: { responseMimeType: 'application/json', responseSchema }
});
```

### File Upload

```
┌──────────┐  1. Select file   ┌──────────────┐  2. Request signed URL  ┌───────────────┐
│  Browser │ ────────────────► │  Client JS   │ ─────────────────────► │ Server Action │
│          │                   │              │◄───────────────────────│ upload.ts     │
│          │                   │              │  3. Return signed URL   │               │
│          │                   │              │                         └───────┬───────┘
│          │                   │              │  4. PUT file directly            │
│          │                   │              │ ─────────────────────────────┐   │ Supabase
│          │                   │              │                             ▼   │ admin SDK
│          │                   │              │                    ┌─────────────┴──┐
│          │                   │              │◄───────────────────│   Supabase     │
│          │                   │              │  5. Public URL     │   Storage      │
│          │                   └──────┬───────┘                    └────────────────┘
│          │                          │
│          │  6. Submit form with URL │
│          │◄─────────────────────────┘
└──────────┘
```

**Pattern:** Use Supabase signed upload URLs to bypass Next.js body size limits (default 1MB for Server Actions). The flow:
1. Client selects file and previews locally
2. Server Action generates a short-lived signed upload URL via Supabase admin SDK
3. Client uploads directly to Supabase Storage (no server relay)
4. Client receives the public URL and includes it in the issue creation form data
5. Issue creation Server Action stores the URL in the database

**Why not direct server action upload:** Next.js Server Actions have a 1MB body limit by default. Photos from phones are often 2-5MB. Signed URL pattern avoids this entirely.

### Proximity Verification

```typescript
// lib/geo.ts — Haversine formula
export function distanceMeters(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371000; // Earth radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) ** 2 +
    Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) *
    Math.sin(dLng/2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isWithinRadius(
  userLat: number, userLng: number,
  issueLat: number, issueLng: number,
  radiusMeters: number = 500
): boolean {
  return distanceMeters(userLat, userLng, issueLat, issueLng) <= radiusMeters;
}
```

**Pattern:** Verification requires user to be within 500m of the issue. The check:
1. Client obtains current position via `navigator.geolocation.getCurrentPosition()`
2. Client sends coordinates with upvote Server Action
3. Server re-validates distance (never trust client-only checks)
4. If within radius AND issue has < 3 verified upvotes → count vote
5. At 3 qualifying upvotes → transition issue to `VERIFIED` status

**Trust model:** Client position is self-reported (no GPS spoofing prevention at hackathon scope), but server-side distance check prevents trivial manipulation.

### Status Lifecycle

```
                    ┌──────────┐
         report     │ REPORTED │
         ────────►  │          │
                    └────┬─────┘
                         │ 3 upvotes within 500m
                         ▼
                    ┌──────────┐
                    │ VERIFIED │◄─────────────────┐
                    │          │                   │
                    └────┬─────┘                   │ reopen
                         │ repairer claims         │
                         ▼                         │
                    ┌──────────────┐               │
                    │ IN_PROGRESS  │               │
                    │              │               │
                    └────┬─────┘──┘               │
                         │ resolve + AI photo verify
                         ▼                         │
                    ┌──────────┐                   │
                    │ RESOLVED │───────────────────┘
                    │          │
                    └──────────┘
```

**Pattern:** Implement as a simple state machine in the service layer:

```typescript
// lib/services/issue.service.ts
const VALID_TRANSITIONS: Record<Status, Status[]> = {
  REPORTED:    ['VERIFIED'],
  VERIFIED:    ['IN_PROGRESS'],
  IN_PROGRESS: ['RESOLVED'],
  RESOLVED:    ['VERIFIED'],  // reopen goes back to VERIFIED (ADR-0002)
};

export function canTransition(from: Status, to: Status): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}
```

**Guards per transition:**
- `REPORTED → VERIFIED`: Automated (triggered when 3rd qualifying upvote lands)
- `VERIFIED → IN_PROGRESS`: Requires repairer role + explicit claim action
- `IN_PROGRESS → RESOLVED`: Requires claimer + resolution photo + AI verification pass
- `RESOLVED → VERIFIED`: Any authenticated user can reopen (with reason)

### Computed Scores

**Pattern:** Civic Health Score is computed on-read, never stored.

```typescript
// lib/services/heatmap.service.ts
export function computeCivicHealthScore(zoneIssues: Issue[]): number {
  const total = zoneIssues.length;
  if (total === 0) return 100; // No issues = perfect health

  const resolved = zoneIssues.filter(i => i.status === 'RESOLVED').length;
  const overdue = zoneIssues.filter(i => isOverdue(i)).length;

  // Score: 100 base, minus unresolved penalty, minus overdue penalty
  const resolutionRate = total > 0 ? resolved / total : 1;
  const overduePenalty = (overdue / Math.max(total - resolved, 1)) * 30;

  return Math.max(0, Math.min(100, Math.round(resolutionRate * 100 - overduePenalty)));
}
```

**Why computed not stored:**
- Zones derive from issue data — no stale cache to invalidate
- Score changes with every status transition, upvote, or time passage (aging)
- At hackathon scale (< 10k issues), computation is instant
- Simplifies architecture (no background workers, no sync bugs)

**Zone definition:** Divide city into grid cells (e.g., ~500m × 500m) using rounded lat/lng. Each cell gets a score. Color gradient: green (80-100) → yellow (50-79) → orange (25-49) → red (0-24).

## Data Flow

### Key Data Flows

#### 1. Issue Reporting Flow

```
User taps "Report" → LocationPicker (click map or use GPS)
  → Photo capture (camera/gallery)
  → Client requests signed upload URL (Server Action)
  → Client uploads photo to Supabase Storage
  → Client submits form (Server Action: createIssue)
    → AI categorizes photo (Gemini Flash: category, severity, description suggestion)
    → Prisma creates Issue record (status: REPORTED, with AI metadata)
    → Notification: nearby users pinged (optional)
  → SWR revalidates map data → new pin appears
```

#### 2. Verification Flow

```
User near issue taps "Verify" → Browser requests geolocation
  → Server Action: verifyIssue(issueId, userLat, userLng)
    → Haversine check: user within 500m? (reject if not)
    → Already voted? (reject if duplicate)
    → Create Upvote record
    → Count qualifying upvotes for this issue
    → If count >= 3 → transition to VERIFIED
    → Award XP to voter
  → SWR revalidates → status badge updates
```

#### 3. Heatmap Rendering Flow

```
Map component mounts → useHeatmapData() fires SWR GET /api/heatmap
  → Server aggregates: SELECT lat, lng, status, upvotes, created_at FROM issues
  → Compute weight per issue: f(status, upvotes, age)
  → Return WeightedPoint[] (only lat, lng, weight — minimal payload)
  → deck.gl HeatmapLayer renders with intensity gradient
  → On zoom change: adjust radiusPixels for visual consistency
  → Polling interval: 30s (or SWR revalidateOnFocus)
```

#### 4. AI Categorization Flow

```
Photo uploaded → createIssue Server Action calls ai.service.categorize()
  → Construct multimodal prompt: image + "Categorize this civic issue"
  → Gemini Flash responds with JSON: { category, severity, description, tags }
  → Store AI metadata in Issue record
  → If confidence < threshold → flag for manual review
  → Return to user: "AI suggests: Pothole (High severity) — confirm?"
```

## Anti-Patterns

| Anti-Pattern | Why It's Wrong | Correct Approach |
|-------------|---------------|-----------------|
| SSR the map component | Google Maps JS API requires `window`; SSR will crash or produce hydration mismatches | Use `'use client'` + dynamic import with `ssr: false` for map components |
| Store heatmap weights in DB | Stale instantly; requires triggers/crons to recompute | Compute on-read from live issue data |
| Upload photos through Server Actions | 1MB body limit; large photos fail silently | Use Supabase signed upload URLs (client → storage direct) |
| Trust client-side proximity only | Trivially spoofable with dev tools | Always re-verify distance server-side with Haversine |
| Single Gemini model for everything | Flash is fast but weak at reasoning; Pro is slow but smart | Flash for vision/categorization, Pro for text generation |
| Expose API key in client bundle | Google Maps key is okay (restricted by domain), but Gemini/Supabase service keys must never leak | All AI/storage admin calls in Server Actions or API routes only |
| Fat API routes with business logic | Hard to test, duplicated across routes | Thin route handlers that delegate to service layer |
| Poll heatmap every second | Wastes bandwidth; issues don't change that fast | SWR with 30s revalidation + `revalidateOnFocus` |
| Store role in JWT only | Role changes require re-login to take effect | Store role in DB, include in session via NextAuth callbacks |
| Use Google Maps native HeatmapLayer | Deprecated May 2025, sunset May 2026 | Use deck.gl `HeatmapLayer` via `@deck.gl/google-maps` overlay |
| Compute CivicHealth on every map tile | O(n) per zone per tile is expensive at scale | Pre-aggregate by zone grid, cache in-memory for 30s |

## Sources

- Google Maps JS API Heatmap deprecation notice (May 2025): https://developers.google.com/maps/documentation/javascript/heatmaplayer
- deck.gl GoogleMapsOverlay integration: https://deck.gl/docs/api-reference/google-maps/google-maps-overlay
- `@vis.gl/react-google-maps` deck.gl heatmap example: https://visgl.github.io/react-google-maps/examples/deckgl-heatmap
- `@google/genai` SDK documentation: https://googleapis.github.io/js-genai/release_docs/
- Supabase Storage signed URL upload pattern: https://medium.com/@olliedoesdev/signed-url-file-uploads-with-nextjs-and-supabase-74ba91b65fe0
- Next.js 14 Route Handlers documentation: https://nextjs.org/docs/14/app/building-your-application/routing/route-handlers
- Next.js API route best practices (2026): https://www.nextjs.org/blog/building-apis-with-nextjs
- NextAuth.js role-based access: https://www.alaminshaikh.com/blog/role-based-authorization-using-nextauth-and-nextjs-server-actions
- Haversine formula TypeScript implementation: https://dzone.com/articles/geographic-distance-calculator-using-typescript
- Server Actions for CRUD mutations: https://www.robinwieruch.de/next-server-actions/
