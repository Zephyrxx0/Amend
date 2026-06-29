# Phase 2: AI + Issue Reporting - Research

**Researched:** 2026-06-29
**Domain:** AI-powered issue reporting with photo upload, Gemini categorization, and map integration
**Confidence:** HIGH

## Summary

Phase 2 implements the zero-friction issue reporting flow: a user captures a photo, AI categorizes it, the user confirms, and a pin appears on the heatmap. The flow uses a 3-step bottom sheet (Photo → Review → Confirm) overlaid on the existing full-screen map from Phase 1. Three new external services are integrated: Gemini 1.5 Flash (photo categorization), Supabase Storage (photo hosting with signed URLs), and Google Maps Geocoding API (reverse geocoding for neighborhood labels). Client-side image compression keeps uploads under 500KB.

The architecture follows established Phase 1 patterns: SWR for reads (nearby issue queries), Server Actions for writes (issue creation, signed URL generation, AI categorization), and the service layer in `lib/services/`. All AI calls are server-side only — the Gemini API key never reaches the browser. The existing Prisma `Issue` model requires no schema changes; Phase 2 adds only writes. Three new packages are installed (`@google/genai`, `browser-image-compression`, `sharp`) and one shadcn component (`Sheet`). The existing `@supabase/supabase-js` (v2.108.2, already installed) handles storage operations.

**Primary recommendation:** Use a single Server Action (`createIssue`) that receives pre-validated form data + uploaded photo URL, calls Gemini for categorization server-side, and creates the Prisma record. Use SWR `mutate()` after creation to instantly reflect the new pin. Keep AI failure silent — the Zod-validated schema falls back to empty defaults, and the user edits manually.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Report flow uses a bottom sheet covering ~50-70% of screen. Map remains partially visible above.
- **D-02:** "Report issue" CTA is a fixed amber FAB, bottom-right (desktop) / bottom-center (mobile).
- **D-03:** 3 steps with progress dots: Photo → Review → Confirm. Active dot filled amber. Can go back, can't skip ahead.
- **D-04:** Dismissing mid-flow shows "Discard report?" confirmation. No auto-saving drafts.
- **D-05:** On submit: sheet closes, map auto-pans to new pin, pin animates in (scale-up + amber pulse). No separate success screen.
- **D-06:** During Gemini categorization: photo with amber scanning overlay (sweeping top-to-bottom). Skeleton placeholders for fields below.
- **D-07:** All fields on Review step are editable: category (dropdown of 6), severity (Low/Medium/High), description (text).
- **D-08:** Gemini failure → fields default empty/"Unknown". Silent degradation. No error message, no retry UI.
- **D-09:** "Skip AI & fill manually" link appears after 2 seconds of waiting. Jumps to Review step with empty fields.
- **D-10:** Severity scale: Low / Medium / High (stored as 1-3).
- **D-11:** Review step layout: small photo thumbnail (~120px) at top-left, category dropdown/severity selector/description below.
- **D-12:** Nearby issue check on Confirm step only — after AI categorization and user edits.
- **D-13:** Check radius: 100 meters using Haversine formula (existing `lib/geo.ts`).
- **D-14:** Nearby pins get temporary amber pulse ring (2s animation, fades). Compact scrollable list with category icon + title + relative time.
- **D-15:** User can always submit regardless of nearby issues. Advisory nudge only.
- **D-16:** Show all categories in duplicate check, sort same-category first.
- **D-17:** Photo input: camera-first with gallery fallback. Mobile: `<input capture="environment">`. Desktop: file picker.
- **D-18:** Client-side compression: target <500KB JPEG, max 1920px longest edge. "Optimizing..." overlay.
- **D-19:** After compression: preview replaces viewfinder. "Retake" button to discard and re-capture.
- **D-20:** Location in Step 1: browser geolocation requested immediately. Pin on map above sheet at user location. Draggable. Reverse-geocoded neighborhood label below pin.
- **D-21:** Geolocation denied/times out → pin defaults to current map center. No re-prompting.
- **D-22:** Neighborhood label uses Google Maps Geocoding API. Updates as pin drags. Falls back to "Mumbai" for unnamed areas.

### the agent's Discretion

- Exact FAB position on mobile (choose best with bottom sheet interaction).
- Bottom sheet snap points per step.
- Scanning animation implementation (CSS keyframes recommended for performance).
- "Skip AI" link exact copy and placement.
- Reverse geocoding debounce timing (300ms recommended).
- Compression quality vs size tradeoff (0.7-0.8 initial quality).
- Whether FAB hides during sheet presentation.
- Confirm step layout: duplicate list scroll vs push.

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope. Adjacent capabilities (Verification chain, Claim/Resolve, SLA badges, XP/gamification, Dashboards, Notifications) are explicitly out of scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| REPT-01 | User can report an issue by uploading a photo | Photo input flow (D-17), client-side compression (D-18), Supabase Storage upload via signed URL or Server Action |
| REPT-02 | Location auto-detected via browser geolocation (or manual pin drag) | Browser Geolocation API + Google Maps pin drag + reverse geocoding (D-20/D-21/D-22) |
| REPT-03 | Gemini Vision auto-categorizes photo into category + severity | `@google/genai` SDK v2.10.0 with Gemini 1.5 Flash, structured JSON output via `responseJsonSchema` |
| REPT-04 | User can edit AI-suggested category and severity before submit | Editable fields on Review step (D-07, D-11), Zod validation on submit |
| REPT-05 | Issue appears on map immediately after submission | SWR `mutate()` after Server Action success, auto-pan + pin animation (D-05) |
| REPT-06 | Photos compressed client-side before upload to Supabase Storage | `browser-image-compression` v2.0.2 with <500KB JPEG target, 1920px max |
| REPT-07 | Duplicate awareness — show existing nearby pins before confirming | Haversine 100m query (D-13), existing `lib/geo.ts`, pulse ring animation (D-14) |
| AI-01 | Gemini Flash categorizes issue photo → category + severity + description (JSON) | `ai.models.generateContent()` with `config.responseMimeType: "application/json"` + `responseJsonSchema` |
| AI-02 | Structured output mode with Zod validation and graceful fallback on parse failure | Zod v4 `safeParse()` on AI response, default fallback to empty/"Unknown" per D-08 |
| AI-03 | Request queue with exponential backoff for rate limit handling | Simple in-memory queue pattern; Gemini 1.5 Flash free-tier limits (~15 RPM) |
| INFR-03 | Photo storage on Supabase Storage with signed URLs | `createSignedUploadUrl()` server-side, direct client upload via signed URL, `getPublicUrl()` for retrieval |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Photo capture + compression | Browser / Client | — | Camera API and canvas-based compression are browser-only |
| AI photo categorization | API / Backend (Server Action) | — | Gemini API key must never reach client; structured output + Zod validation server-side |
| Image upload to storage | Browser / Client (upload) | API / Backend (signed URL generation) | Client uploads directly to Supabase to bypass Next.js body limits; server generates signed URL |
| Location detection + pin drag | Browser / Client | CDN (Google Maps JS) | Browser geolocation + Google Maps interaction are client-only |
| Reverse geocoding | Browser / Client (via Google Maps JS) | — | Uses `google.maps.Geocoder` loaded via existing APIProvider; cost-effective client-side call |
| Issue creation (DB write) | API / Backend (Server Action) | — | Mutations through Server Actions per established pattern; Prisma create + revalidation |
| Nearby issue query (duplicate check) | API / Backend | Database / Storage | SWR-powered GET endpoint; Haversine calculation can run client-side or server-side |
| Bottom sheet UI + progress dots | Browser / Client | — | shadcn Sheet is a React client component; step state is transient UI |
| FAB visibility + map pan/animation | Browser / Client | — | All map interactions are client-side via @vis.gl/react-google-maps |

## Standard Stack

### Core (New for Phase 2)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @google/genai | ^2.10.0 | Gemini AI SDK | Official Google SDK; replaces deprecated @google/generative-ai (EOL Aug 2025); supports structured JSON output via `responseJsonSchema` |
| browser-image-compression | ^2.0.2 | Client-side image compression | 1.17M weekly downloads; Web Worker support; supports JPEG/PNG/WebP; `maxSizeMB` + `maxWidthOrHeight` exactly match D-18 requirements |
| sharp | ^0.34.3 | Server-side image processing | 64M weekly downloads; optional server-side fallback for processing; used if Supabase image transforms needed |

### Supporting (New for Phase 2)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| heic2any | ^0.0.4 | HEIC→JPEG conversion | Only if iOS auto-conversion fails; 828K weekly downloads; lightweight but adds 50KB bundle |

### Already Installed (Phase 1 carry-forward)
| Library | Version | Purpose |
|---------|---------|---------|
| @supabase/supabase-js | 2.108.2 | Supabase Storage client (signed URL upload + public URL retrieval) |
| zod | 4.4.3 | Schema validation for AI output + form data |
| swr | 2.4.2 | Client data fetching for nearby issues |
| date-fns | 4.4.0 | Relative time display ("Reported 2 days ago") in duplicate list |
| lucide-react | latest | Icons (camera, map pin, category icons) |
| nanoid | 5.1.6 | Short IDs for uploaded photo filenames |

### shadcn/ui Components
| Component | Install Command | Purpose |
|-----------|----------------|---------|
| Sheet | `npx shadcn add sheet` | Bottom sheet for the 3-step report flow (D-01) |

### Installation

```bash
pnpm add @google/genai browser-image-compression sharp
pnpm add -D heic2any  # optional HEIC fallback
npx shadcn add sheet
```

**Version verification:** All package versions confirmed against npm registry on 2026-06-29.

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| @google/genai | npm | 5 days (published 2026-06-24) | 15.5M/wk | github.com/googleapis/js-genai | SUS | Flagged — too-new (but Google official SDK, 15M+ downloads) |
| browser-image-compression | npm | 3+ yrs (published 2023-03-06) | 1.17M/wk | github.com/Donaldcwl/browser-image-compression | OK | Approved |
| sharp | npm | 7 days (published 2026-06-19) | 64.8M/wk | github.com/lovell/sharp | SUS | Flagged — too-new (but Lovell's sharp is well-established, just new version) |
| @supabase/supabase-js | npm | 14 days (published 2026-06-15) | 20.6M/wk | github.com/supabase/supabase-js | SUS | Flagged — too-new (Supabase official SDK, already installed in project) |
| heic2any | npm | 3+ yrs (published 2023-03-29) | 828K/wk | github.com/alexcorvi/heic2any | OK | Approved |
| zod | npm | 8 weeks (published 2026-05-04) | 209M/wk | github.com/colinhacks/zod | OK | Approved (already installed) |

**Packages removed due to SLOP verdict:** none
**Packages flagged as suspicious (SUS):** `@google/genai`, `sharp`, `@supabase/supabase-js` — all are official SDKs from Google, Lovell, and Supabase respectively with millions of weekly downloads. The "too-new" flag reflects very recent publishes (June 2026) which is normal for actively maintained SDKs at the time of this project.

**SUS verdict handling:** These packages are well-known and installed from official sources. No additional verification needed for hackathon scope. The planner may add a `checkpoint:human-verify` task for `@google/genai` if the user prefers to verify the specific version.

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          BROWSER (Client)                                │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │                     REPORT FLOW (Bottom Sheet)                     │   │
│  │                                                                    │   │
│  │  Step 1: PHOTO          Step 2: REVIEW         Step 3: CONFIRM    │   │
│  │  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐    │   │
│  │  │ Camera/Gallery│      │ AI Results   │      │ Nearby List  │    │   │
│  │  │ → Compress   │  ──► │ (editable)   │  ──► │ + Submit     │    │   │
│  │  │ → Pin + Label│      │ Scanning UX  │      │              │    │   │
│  │  └──────────────┘      └──────────────┘      └──────────────┘    │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌─────────────┐  ┌──────────────────┐  ┌──────────────────────────┐   │
│  │ Map (above  │  │ FAB (amber,      │  │ Geocoding: reverse       │   │
│  │ sheet)      │  │ fixed position)  │  │ lookup on pin drag       │   │
│  └─────────────┘  └──────────────────┘  └──────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
         │                    │                        │
         │ SWR fetch          │ Server Action          │ google.maps.Geocoder
         │ (nearby issues)    │ (createIssue)          │ (already loaded)
         ▼                    ▼                        ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    NEXT.JS 14 APP ROUTER (Server)                        │
│                                                                          │
│  ┌─────────────────────────┐  ┌──────────────────────────────────────┐  │
│  │ Server Action            │  │ Service Layer                        │  │
│  │ app/actions/issues.ts    │  │ lib/services/                        │  │
│  │  • createIssue(formData) │  │  • ai.service.ts    (Gemini calls)   │  │
│  │  • getSignedUploadUrl()  │  │  • issue.service.ts (createIssue,    │  │
│  │                          │  │                      findNearby)     │  │
│  │ API Route                 │  │  • storage.service.ts(Supabase ops) │  │
│  │ app/api/issues/nearby/   │  └──────────────────────────────────────┘  │
│  │  route.ts (GET)          │                                            │
│  └─────────────────────────┘                                            │
└─────────────────────────────────────────────────────────────────────────┘
         │                    │                        │
         ▼                    ▼                        ▼
┌──────────────┐  ┌──────────────────┐  ┌──────────────────────────────┐
│ Prisma +     │  │ Supabase         │  │ Gemini AI                    │
│ PostgreSQL   │  │ Storage          │  │ (1.5 Flash)                  │
│ (Issue CRUD) │  │ (Photo hosting)  │  │ (Categorization)             │
└──────────────┘  └──────────────────┘  └──────────────────────────────┘
```

### Data Flow: Issue Creation (Complete Pipeline)

```
1. User taps FAB → Sheet opens (Step 1: Photo)
2. Browser requests geolocation → pin appears on map above sheet
3. User captures/picks photo → browser-image-compression compresses to <500KB JPEG
4. User adjusts pin (drag) → Google Maps Geocoder reverse-geocodes → neighborhood label updates (debounced 300ms)
5. User taps "Next" → Step 2: Review
6. Sheet sends photo to Server Action `categorizeIssue(imageBase64)` → Gemini Flash returns JSON
7. Client displays AI results with editable fields; "Skip AI" available after 2s
8. User taps "Next" → Step 3: Confirm
9. SWR fetches nearby issues via GET /api/issues/nearby?lat=X&lng=Y&radius=100
10. Nearby pins pulse, compact list shown; user can always submit
11. User taps "Submit" → Server Action `createIssue(formData)`
    a. Zod validates form data
    b. Server requests signed upload URL from Supabase (Server Action `getSignedUploadUrl`)
    c. Client uploads compressed photo directly to Supabase via signed URL (fetch PUT)
    d. Client receives publicUrl, calls Server Action `createIssue({...formData, photoUrl})`
    e. Prisma creates Issue record
    f. SWR cache invalidated (mutate)
12. Sheet closes → map auto-pans to new pin → pin animates in (scale-up + amber pulse)
```

### Recommended Project Structure

```
src/
├── app/
│   ├── (main)/
│   │   ├── page.tsx                       # Existing map page — add FAB + Sheet here
│   │   └── layout.tsx                     # No changes needed
│   ├── api/
│   │   └── issues/
│   │       ├── route.ts                   # Existing GET — unchanged
│   │       └── nearby/
│   │           └── route.ts               # NEW: GET /api/issues/nearby?lat=&lng=&radius=
│   └── actions/
│       ├── issues.ts                      # NEW: createIssue Server Action
│       └── storage.ts                     # NEW: getSignedUploadUrl Server Action
├── components/
│   ├── map/
│   │   ├── MapContainer.tsx               # MODIFY: add FAB + Sheet integration
│   │   └── ReportFlow.tsx                 # NEW: orchestrates 3-step bottom sheet
│   ├── report/
│   │   ├── PhotoStep.tsx                  # NEW: camera/gallery + compression + pin drag
│   │   ├── ReviewStep.tsx                 # NEW: AI results display with editable fields
│   │   ├── ConfirmStep.tsx                # NEW: nearby issues list + submit button
│   │   ├── ScanningOverlay.tsx            # NEW: amber sweeping overlay animation
│   │   └── ProgressDots.tsx               # NEW: 3-step progress indicator
│   ├── map/
│   │   └── PulseRing.tsx                  # NEW: temporary amber pulse ring on nearby pins
│   └── ui/
│       └── sheet.tsx                      # NEW: shadcn Sheet component (npx shadcn add sheet)
├── lib/
│   └── services/
│       ├── ai.service.ts                  # NEW: Gemini categorization + Zod validation
│       ├── issue.service.ts               # MODIFY: add createIssue, findNearby
│       └── storage.service.ts             # NEW: Supabase signed URL generation
├── hooks/
│   ├── useIssues.ts                       # Existing — may extend with useNearbyIssues
│   └── useGeolocation.ts                  # NEW: browser geolocation with permission handling
└── types/
    └── index.ts                           # MODIFY: add CreateIssueInput, AIResult types
```

### Pattern 1: Server Action for AI Categorization + Issue Creation

**What:** A single `'use server'` function that receives compressed photo (as base64 or after upload URL) + form data, calls Gemini for categorization, validates with Zod, creates the Prisma record, and revalidates the cache.

**When to use:** Every issue submission. Photo is already uploaded to Supabase at this point (client uploads first, then submits the public URL with form data).

**Example:**
```typescript
// src/lib/services/ai.service.ts
"use server";

import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export const AIResultSchema = z.object({
  category: z.enum(["Pothole", "Streetlight", "Garbage", "Water Leakage", "Illegal Dumping", "Damaged Signage"]),
  severity: z.enum(["Low", "Medium", "High"]),
  description: z.string().max(200),
});

export type AIResult = z.infer<typeof AIResultSchema>;

const FALLBACK_RESULT: AIResult = {
  category: "Pothole",  // will be "Unknown" display in UI
  severity: "Medium",
  description: "",
};

export async function categorizePhoto(imageBase64: string, mimeType: string): Promise<AIResult> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: [
        {
          parts: [
            { inlineData: { mimeType, data: imageBase64 } },
            {
              text: `Analyze this photo of a civic issue in Mumbai. Identify:
1. The category (one of: Pothole, Streetlight, Garbage, Water Leakage, Illegal Dumping, Damaged Signage)
2. The severity (Low, Medium, or High — consider safety impact and urgency)
3. A one-line description of what you see (max 200 characters)

Respond with valid JSON only.`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING, description: "Issue category" },
            severity: { type: Type.STRING, description: "Low, Medium, or High" },
            description: { type: Type.STRING, description: "One-line description, max 200 chars" },
          },
          propertyOrdering: ["category", "severity", "description"],
        },
      },
    });

    const text = response.text;
    if (!text) return FALLBACK_RESULT;

    const parsed = JSON.parse(text);
    const result = AIResultSchema.safeParse(parsed);

    if (result.success) return result.data;
    return FALLBACK_RESULT;
  } catch (error) {
    console.error("[ai.service] Gemini categorization failed:", (error as Error).message);
    return FALLBACK_RESULT; // D-08: silent degradation
  }
}
```

### Pattern 2: Client-Side Photo Compression

**What:** Inline compression immediately after photo selection using `browser-image-compression` with Web Worker support.

**When to use:** Step 1 (Photo step) — runs immediately after camera capture or gallery pick, before the user sees the photo preview.

**Example:**
```typescript
// Used inside PhotoStep.tsx
import imageCompression from "browser-image-compression";

async function compressPhoto(file: File): Promise<File> {
  const options = {
    maxSizeMB: 0.5,            // D-18: <500KB
    maxWidthOrHeight: 1920,    // D-18: max 1920px
    useWebWorker: true,        // non-blocking
    initialQuality: 0.75,      // good quality/size tradeoff
    fileType: "image/jpeg",    // force JPEG output (handles HEIC → JPEG via browser)
  };

  try {
    const compressed = await imageCompression(file, options);
    return compressed;
  } catch (error) {
    console.error("Compression failed, using original:", error);
    return file; // graceful fallback
  }
}
```

**HEIC handling note:** Setting `fileType: 'image/jpeg'` forces `browser-image-compression` to re-encode as JPEG. Additionally, the file input should use `accept="image/jpeg,image/png,image/webp"` which triggers iOS to auto-convert HEIC photos to JPEG in the file picker (per Pitfall #6 from PITFALLS.md). The `heic2any` package is an optional fallback but likely unnecessary with this input constraint.

### Pattern 3: Supabase Storage Upload via Signed URL

**What:** Server generates a signed upload URL (valid 2 hours), client uploads directly to Supabase bypassing Next.js body limits. This is the recommended pattern from ARCHITECTURE.md.

**When to use:** Step 3 (Confirm step) — the compressed photo blob is uploaded before the Server Action creates the issue record.

**Server-side (Server Action):**
```typescript
// src/app/actions/storage.ts
"use server";

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function getSignedUploadUrl(filename: string): Promise<{
  signedUrl: string;
  token: string;
  path: string;
}> {
  const { data, error } = await supabase.storage
    .from("issue-photos")
    .createSignedUploadUrl(filename);

  if (error) throw new Error(`Failed to create signed URL: ${error.message}`);
  return { signedUrl: data!.signedUrl, token: data!.token, path: data!.path };
}

export async function getPhotoUrl(path: string): Promise<string> {
  const { data } = supabase.storage.from("issue-photos").getPublicUrl(path);
  return data.publicUrl;
}
```

**Client-side upload:**
```typescript
// Inside PhotoStep or ConfirmStep
async function uploadPhoto(compressedFile: File): Promise<string> {
  const filename = `issues/${nanoid()}.jpg`;

  // 1. Get signed URL from server
  const { signedUrl, token, path } = await getSignedUploadUrl(filename);

  // 2. Upload directly to Supabase
  const response = await fetch(signedUrl, {
    method: "PUT",
    headers: { "Content-Type": "image/jpeg" },
    body: compressedFile,
  });

  if (!response.ok) throw new Error("Upload failed");

  // 3. Return public URL for storage in Issue record
  const publicUrl = await getPhotoUrl(path);
  return publicUrl;
}
```

**Alternative simpler pattern (hackathon-appropriate):** Upload via Server Action. Next.js 14 Server Actions handle up to 4.5MB body size — since compressed photos are <500KB, this is viable and avoids the signed URL complexity.

```typescript
// Simpler: Server Action receives file directly
"use server";
export async function uploadPhotoServerSide(fileBase64: string): Promise<string> {
  const buffer = Buffer.from(fileBase64, "base64");
  const filename = `issues/${nanoid()}.jpg`;

  const { error } = await supabase.storage
    .from("issue-photos")
    .upload(filename, buffer, { contentType: "image/jpeg" });

  if (error) throw error;

  const { data } = supabase.storage.from("issue-photos").getPublicUrl(filename);
  return data.publicUrl;
}
```

**Recommendation:** Use the simpler Server Action approach for hackathon. Signed URLs add complexity without benefit when photos are already <500KB.

### Pattern 4: Nearby Issue Query (Duplicate Awareness)

**What:** API endpoint that returns issues within 100m using Haversine distance calculation, sorted by same-category first.

**When to use:** Step 3 (Confirm step) — fetched client-side via SWR when the user reaches the Confirm step.

**Server-side (API Route):**
```typescript
// src/app/api/issues/nearby/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { haversineDistance } from "@/lib/geo";

export async function GET(request: NextRequest) {
  const lat = parseFloat(request.nextUrl.searchParams.get("lat") ?? "");
  const lng = parseFloat(request.nextUrl.searchParams.get("lng") ?? "");
  const categoryId = request.nextUrl.searchParams.get("categoryId");
  const radius = parseFloat(request.nextUrl.searchParams.get("radius") ?? "100");

  if (isNaN(lat) || isNaN(lng)) {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  // Bounding box pre-filter for performance (>5000 issues before this matters)
  const latDelta = radius / 111320;
  const lngDelta = radius / (111320 * Math.cos((lat * Math.PI) / 180));

  const candidates = await prisma.issue.findMany({
    where: {
      lat: { gte: lat - latDelta, lte: lat + latDelta },
      lng: { gte: lng - lngDelta, lte: lng + lngDelta },
    },
    include: { category: true, reporter: { select: { name: true } } },
  });

  // Filter by Haversine distance + sort same-category first (D-16)
  const nearby = candidates
    .filter((issue) => haversineDistance(lat, lng, issue.lat, issue.lng) <= radius)
    .map((issue) => ({
      ...issue,
      distance: haversineDistance(lat, lng, issue.lat, issue.lng),
    }))
    .sort((a, b) => {
      if (categoryId && a.categoryId === categoryId && b.categoryId !== categoryId) return -1;
      if (categoryId && a.categoryId !== categoryId && b.categoryId === categoryId) return 1;
      return a.distance - b.distance;
    });

  return NextResponse.json(nearby);
}
```

### Pattern 5: Bottom Sheet with Progress Steps

**What:** shadcn Sheet component (`side="bottom"`) with 3-step progress dots, controlled by local React state.

**When to use:** The entire report flow. Sheet is opened when FAB is tapped, closed on submit or user dismissal.

**Component skeleton:**
```typescript
// src/components/report/ReportFlow.tsx
"use client";

import { useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { PhotoStep } from "./PhotoStep";
import { ReviewStep } from "./ReviewStep";
import { ConfirmStep } from "./ConfirmStep";
import { ProgressDots } from "./ProgressDots";
import type { AIResult } from "@/types";

type ReportStep = "photo" | "review" | "confirm";

interface ReportData {
  photoFile: File | null;
  photoPreview: string | null;
  lat: number;
  lng: number;
  neighborhood: string;
  aiResult: AIResult | null;
}

export function ReportFlow({ open, onOpenChange, mapCenter }) {
  const [step, setStep] = useState<ReportStep>("photo");
  const [data, setData] = useState<ReportData>({
    photoFile: null, photoPreview: null,
    lat: mapCenter.lat, lng: mapCenter.lng,
    neighborhood: "Mumbai",
    aiResult: null,
  });

  function nextStep() {
    if (step === "photo") setStep("review");
    else if (step === "review") setStep("confirm");
  }

  function prevStep() {
    if (step === "review") setStep("photo");
    else if (step === "confirm") setStep("review");
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[65vh] rounded-t-2xl">
        <ProgressDots current={step} />

        {step === "photo" && <PhotoStep data={data} setData={setData} onNext={nextStep} />}
        {step === "review" && <ReviewStep data={data} setData={setData} onNext={nextStep} onBack={prevStep} />}
        {step === "confirm" && <ConfirmStep data={data} onBack={prevStep} onOpenChange={onOpenChange} />}
      </SheetContent>
    </Sheet>
  );
}
```

### Anti-Patterns to Avoid

- **Don't use `responseType: "application/json"` (old API):** The `@google/genai` v2 SDK uses `config.responseMimeType: "application/json"` with `config.responseJsonSchema`. The old `generationConfig.responseMimeType` top-level property is still supported but `config` is the preferred structure.
- **Don't call Gemini from the client:** The API key must remain server-side. Always route Gemini calls through Server Actions or API routes.
- **Don't store AI categorization results as they come:** Always validate through Zod first. Unvalidated JSON from Gemini will eventually break.
- **Don't upload full-resolution photos:** Always compress client-side first. Even if Gemini can handle larger images, latency and bandwidth costs matter.
- **Don't use `google.maps.Geocoder` without debounce:** Pin drag fires rapidly; debounce to 300ms to avoid hitting rate limits and incurring costs.
- **Don't SSR the map or sheet components:** Both require browser APIs. Dynamic import with `ssr: false` for map; `"use client"` for sheet.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Client-side image compression | Custom canvas resize + quality reduction | `browser-image-compression` | Web Worker support, EXIF handling, cross-browser JPEG encoding, progress events — weeks of edge cases already solved |
| HEIC/HEIF → JPEG conversion | Custom HEIC decoder | Input `accept="image/jpeg,image/png"` (forces iOS auto-conversion) + `browser-image-compression` with `fileType: 'image/jpeg'` | iOS auto-converts in file picker when JPEG is required; `browser-image-compression` re-encodes if needed |
| File upload to cloud storage | Direct API route with fs write | Supabase Storage with Server Action upload (or signed URL pattern) | Built-in CDN, RLS policies, signed URLs for security; no server disk management |
| Reverse geocoding | Custom address database | `google.maps.Geocoder` (already loaded via APIProvider) | Free within Google Maps $200/month credit; already loaded; accurate Mumbai neighborhood data |
| Haversine distance calculation | Manual trigonometry | Existing `src/lib/geo.ts` `haversineDistance()` | Already implemented and tested in Phase 1 |
| Bottom sheet UI | Custom CSS animations + gesture handling | shadcn `Sheet` component (Radix Dialog) | Accessible, animated, backdrop blur, swipe-to-dismiss — already in the shadcn ecosystem |
| Multi-step form state | Custom reducer | React `useState` with step enum + data object | Simple 3-step flow doesn't warrant a state machine library; `useState` + callback props is sufficient |
| Gemini API rate limiting | Custom retry logic with Redis | Simple async function wrapper with exponential backoff | At hackathon scale (<50 reports/day), basic retry with 1s/2s/4s delays is sufficient; no external queue needed |

**Key insight:** The compressed photo + AI pipeline has many small failure modes (HEIC encoding, network timeout, JSON parse failure, rate limiting). Each has a well-tested library or established pattern. Hand-rolling any of these introduces bugs that are hard to reproduce and even harder to debug across different mobile devices.

## Common Pitfalls

### Pitfall 1: Gemini Returns Unparseable JSON Despite `responseJsonSchema`

**What goes wrong:** Even with `responseJsonSchema` configured, Gemini occasionally returns malformed JSON, extra text outside the JSON, or markdown-wrapped JSON blocks. The app crashes on `JSON.parse()`.

**Why it happens:** LLMs are non-deterministic. Structured output mode reduces but doesn't eliminate malformed responses, especially on edge-case images (blurry, dark, ambiguous).

**How to avoid:** Always wrap `JSON.parse(response.text)` in try/catch. Strip markdown code fences (```` ```json ````) before parsing. Always validate with Zod `safeParse()` — never use `parse()`. Fall back to the `FALLBACK_RESULT` object (empty/default values) per D-08. Log the raw response for debugging.

**Warning signs:** Intermittent "Failed to categorize" in production; different results for identical photos; blank fields appearing for ~5% of submissions.

### Pitfall 2: iPhone HEIC Photos Break the Upload Pipeline

**What goes wrong:** iPhone users capture photos in HEIC format. The browser can't display them as preview, Canvas can't process them for compression, and Gemini can't analyze them.

**Why it happens:** iPhones default to HEIC since iOS 11 (2017). While Safari auto-converts in some file picker scenarios, this is not guaranteed — especially with `capture="environment"` (direct camera).

**How to avoid:**
1. Set `accept="image/jpeg,image/png,image/webp"` on the file input — this forces iOS to auto-convert HEIC to JPEG in the file picker
2. `browser-image-compression` with `fileType: 'image/jpeg'` re-encodes to JPEG regardless of input format
3. As a safety net, check `file.type` after compression and fall back to `heic2any` if still HEIC
4. Test with a real iPhone on both camera capture and gallery pick flows

**Warning signs:** Photo preview broken on Chrome for iOS photos; Gemini returning "cannot process this image"; upload succeeding but photoUrl stored as `undefined`.

### Pitfall 3: Gemini Rate Limiting During Demo

**What goes wrong:** Rapid-fire issue creation during demo hits Gemini free-tier rate limit (~15 RPM for Flash). Reports fail silently because of D-08 (no error UI), leaving users confused about why their issue shows "Unknown" category.

**Why it happens:** Free tier rate limits are per-project, not per-user. During a demo session, multiple people testing simultaneously can exhaust the quota quickly.

**How to avoid:**
1. Implement a client-side queue: only one AI request in flight at a time
2. Add jitter to retries: 1s, 2s, 4s delays with exponential backoff
3. Pre-seed demo data so demo flow works without live AI
4. The "Skip AI" button (D-09) is the ultimate safety valve — it should always work

**Warning signs:** First 2-3 reports categorized correctly, then all subsequent ones show "Unknown" category; console shows 429 errors.

### Pitfall 4: Geocoding API Costs on Pin Drag

**What goes wrong:** Dragging the location pin fires dozens of geocoding requests per second, burning through the Google Maps $200/month credit rapidly (~$5 per 1000 geocoding requests).

**Why it happens:** The pin drag event fires continuously during drag. Without debouncing, each pixel of movement triggers a new Geocoder request.

**How to avoid:** Debounce geocoding calls to 300ms (or longer). Only call `geocoder.geocode()` when the pin has moved at least 50 meters from the last geocoded position. Cache recent geocode results in a simple Map keyed by rounded coordinates.

**Warning signs:** Google Cloud billing emails during development; "You have exceeded your daily request quota" errors; neighborhood label flickering rapidly during drag.

### Pitfall 5: Browser Geolocation Returns Stale/Wrong Position

**What goes wrong:** On desktop, `navigator.geolocation.getCurrentPosition()` returns IP-based location (accuracy 1-50km). The pin appears kilometers away from the user's actual location.

**Why it happens:** Desktop browsers use WiFi AP triangulation or IP geolocation. Mobile browsers with GPS can also return cached positions if `maximumAge` is not set to 0.

**How to avoid:**
1. Use `enableHighAccuracy: true` with `timeout: 10000` and `maximumAge: 0`
2. Check `position.coords.accuracy` — if > 500m, the position is unreliable
3. Per D-21: if geolocation fails or times out, default to the current map center (user was looking at the area)
4. The user can always drag the pin to the correct location (D-20) — this is the primary correction mechanism

**Warning signs:** Pin appearing in wrong city on desktop; accuracy value showing 5000+ meters; "Permission denied" errors on HTTP (non-HTTPS) connections.

### Pitfall 6: Zod v4 Breaking Changes

**What goes wrong:** Code written expecting Zod v3 API may use methods or types that changed in v4. The project has Zod v4.4.3 installed.

**Why it happens:** Zod v4 introduced internal refactoring, smaller bundle size ("Zod Mini"), and some API changes. Basic APIs (`z.object`, `z.string`, `z.enum`, `.safeParse()`, `.parse()`) are unchanged, but advanced features may differ.

**How to avoid:** Stick to the basic Zod APIs documented in this research. Verify that `z.enum()` works with string arrays in v4 (it does). Don't use `z.nativeEnum()` or other v3-specific advanced features without checking v4 compatibility.

**Warning signs:** TypeScript errors about missing exports; runtime errors about undefined methods.

## Code Examples

### Reverse Geocoding with Debounce

```typescript
// Used in PhotoStep.tsx for pin drag geocoding
import { useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { useEffect, useRef, useState } from "react";

export function useReverseGeocode(lat: number, lng: number) {
  const [neighborhood, setNeighborhood] = useState<string>("Mumbai");
  const lastGeocoded = useRef<{ lat: number; lng: number } | null>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  // @vis.gl/react-google-maps already loads the geocoding library via APIProvider
  const map = useMap();

  useEffect(() => {
    if (!map || !window.google?.maps?.Geocoder) return;

    // Don't geocode if position hasn't moved significantly (~50m)
    if (lastGeocoded.current) {
      const moved = haversineDistance(lastGeocoded.current.lat, lastGeocoded.current.lng, lat, lng);
      if (moved < 50) return;
    }

    // Debounce 300ms
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const geocoder = new google.maps.Geocoder();
      const result = await geocoder.geocode({ location: { lat, lng } });

      if (result.results?.[0]) {
        const components = result.results[0].address_components;
        // Find neighborhood: sublocality > sublocality_level_1 > locality
        const hood = components.find((c) =>
          c.types.includes("sublocality_level_1") || c.types.includes("sublocality")
        );
        const city = components.find((c) => c.types.includes("locality"));

        setNeighborhood(hood?.long_name ?? city?.long_name ?? "Mumbai");
      }

      lastGeocoded.current = { lat, lng };
    }, 300);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [lat, lng, map]);

  return neighborhood;
}
```

### FAB Component

```typescript
// src/components/report/ReportFab.tsx
"use client";

import { useSession } from "next-auth/react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReportFabProps {
  onClick: () => void;
  visible: boolean; // whether sheet is open (may hide FAB per discretion)
}

export function ReportFab({ onClick, visible }: ReportFabProps) {
  const { data: session } = useSession();
  const label = session ? "Report issue" : "Sign in to report";

  return (
    <button
      onClick={onClick}
      disabled={visible}
      className={cn(
        "fixed z-20 flex items-center gap-2 rounded-full bg-amber-500 px-5 py-3.5",
        "text-sm font-medium text-white shadow-lg shadow-amber-500/25",
        "transition-all duration-300 hover:bg-amber-600 hover:shadow-amber-500/40",
        "focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 focus-visible:outline-none",
        "bottom-6 right-6 md:bottom-8 md:right-8", // bottom-right on all screens
        visible && "scale-0 opacity-0" // discretion: hide FAB when sheet open
      )}
      aria-label={label}
    >
      <Plus className="h-5 w-5" aria-hidden />
      <span>{label}</span>
    </button>
  );
}
```

### Scanning Overlay Animation (CSS-only)

```css
/* ScanningOverlay.module.css — amber sweeping effect top-to-bottom */
.scanningOverlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(245, 158, 11, 0.15) 45%,
    rgba(245, 158, 11, 0.25) 50%,
    rgba(245, 158, 11, 0.15) 55%,
    transparent 100%
  );
  background-size: 100% 200%;
  animation: scanSweep 1.8s ease-in-out infinite;
  pointer-events: none;
  border-radius: 0.5rem;
}

@keyframes scanSweep {
  0% { background-position: 0% -100%; }
  100% { background-position: 0% 200%; }
}
```

### Prisma Issue Creation (Service Layer)

```typescript
// src/lib/services/issue.service.ts — ADD to existing file
import { prisma } from "@/lib/db";
import type { IssueWithCategory } from "@/types";

export interface CreateIssueInput {
  title: string;
  description: string | null;
  categoryId: string;
  photoUrl: string | null;
  lat: number;
  lng: number;
  reporterId: string;
  severity: number; // 1=Low, 2=Medium, 3=High
}

export async function createIssue(input: CreateIssueInput): Promise<IssueWithCategory> {
  // Find category by name (from AI output) or by ID
  const category = await prisma.category.findFirst({
    where: { name: input.categoryId },
  });

  if (!category) throw new Error(`Category not found: ${input.categoryId}`);

  return prisma.issue.create({
    data: {
      title: input.title,
      description: input.description,
      categoryId: category.id,
      photoUrl: input.photoUrl,
      lat: input.lat,
      lng: input.lng,
      reporterId: input.reporterId,
      status: "REPORTED",
    },
    include: { category: true },
  }) as Promise<IssueWithCategory>;
}

// NEW: find nearby issues for duplicate awareness
export async function findNearbyIssues(
  lat: number,
  lng: number,
  radiusMeters: number = 100
): Promise<IssueWithCategory[]> {
  const latDelta = radiusMeters / 111320;
  const lngDelta = radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180));

  return prisma.issue.findMany({
    where: {
      lat: { gte: lat - latDelta, lte: lat + latDelta },
      lng: { gte: lng - lngDelta, lte: lng + lngDelta },
    },
    include: { category: true },
    take: 20,
  }) as Promise<IssueWithCategory[]>;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@google/generative-ai` SDK (EOL Aug 2025) | `@google/genai` v2.10.0 unified SDK | Nov 2024 | New API surface: `ai.models.generateContent()` with `config` object; `responseJsonSchema` replaces `responseSchema`; `Type` enum for schema definition |
| `responseMimeType: "application/json"` with manual prompting | `responseJsonSchema` with `Type` enum schema | 2024 | Structured output is now enforced by the model — JSON is guaranteed valid and schema-conformant (but still validate) |
| Google Maps native HeatmapLayer | deck.gl HeatmapLayer via @deck.gl/google-maps | May 2025 | Already implemented in Phase 1; no Phase 2 impact |
| NextAuth v4 Pages Router | NextAuth v5 beta JWT strategy | 2024 | Already implemented in Phase 1; session available in middleware and Server Actions |

**Deprecated/outdated:**
- `@google/generative-ai`: EOL Aug 2025 — use `@google/genai` exclusively
- `google.maps.visualization.HeatmapLayer`: Removed May 2026 — not relevant to Phase 2 (heatmap already on deck.gl)
- `@react-email/components`: Unified into `react-email` v4.0.0 — not needed in Phase 2

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest + React Testing Library (via Next.js default) |
| Config file | none — see Wave 0 |
| Quick run command | `pnpm test -- --testPathPattern="phase-02"` |
| Full suite command | `pnpm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REPT-01 | Photo upload → compression → preview renders | integration | `pnpm test -- -t "photo upload"` | ❌ Wave 0 |
| REPT-02 | Geolocation → pin appears at correct coords → draggable | integration | `pnpm test -- -t "location auto-detect"` | ❌ Wave 0 |
| REPT-03 | Gemini categorizes photo → returns valid AIResult | unit | `pnpm test -- -t "categorize photo"` | ❌ Wave 0 |
| REPT-04 | User edits AI fields → data persists to submit | unit | `pnpm test -- -t "edit ai fields"` | ❌ Wave 0 |
| REPT-05 | Issue appears on map after submit → SWR cache updated | integration | `pnpm test -- -t "issue appears on map"` | ❌ Wave 0 |
| REPT-06 | Photo compressed to <500KB → JPEG format verified | unit | `pnpm test -- -t "photo compression"` | ❌ Wave 0 |
| REPT-07 | Nearby issues shown within 100m → same-category sorted first | unit | `pnpm test -- -t "nearby issues"` | ❌ Wave 0 |
| AI-01 | Gemini returns valid JSON with category + severity + description | unit | `pnpm test -- -t "ai categorization"` | ❌ Wave 0 |
| AI-02 | Malformed AI output → Zod catch → fallback to defaults | unit | `pnpm test -- -t "ai fallback"` | ❌ Wave 0 |
| AI-03 | Rate limit → exponential backoff → eventual success | unit (mock) | `pnpm test -- -t "ai retry"` | ❌ Wave 0 |
| INFR-03 | Photo uploaded to Supabase → public URL accessible | integration | `pnpm test -- -t "supabase upload"` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `pnpm test -- --testPathPattern="phase-02"` (unit tests only)
- **Per wave merge:** `pnpm test` (full suite)
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/phase-02/ai.service.test.ts` — covers AI-01, AI-02, AI-03 (mock Gemini responses)
- [ ] `tests/phase-02/issue.service.test.ts` — covers REPT-07 (nearby query), REPT-05 (creation)
- [ ] `tests/phase-02/compression.test.ts` — covers REPT-06 (size + dimensions verification)
- [ ] `tests/phase-02/ReportFlow.test.tsx` — covers REPT-01, REPT-02, REPT-04 (component integration)
- [ ] `tests/phase-02/setup.ts` — shared test fixtures (mock files, coordinates, AI responses)
- [ ] Framework config: `jest.config.ts` or `vitest.config.ts` — if none detected, add vitest (lighter than Jest for React)

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No (Phase 1 implemented) | NextAuth v5 JWT session already in place |
| V3 Session Management | No (Phase 1 implemented) | JWT strategy, middleware auth gate |
| V4 Access Control | Yes | Server Action checks `session.user.id` before creating issue; FAB shows "Sign in to report" for unauthenticated users |
| V5 Input Validation | Yes | Zod v4 validation on all form inputs + AI output; photo file type validation before upload; coordinate bounds check (Mumbai area) |
| V6 Cryptography | No | No custom cryptography in Phase 2 |
| V7 Error Handling | Yes | AI errors must not leak API keys; all `console.error` in production stripped; `FALLBACK_RESULT` object returns safe defaults |
| V8 Data Protection | Yes | Gemini API key server-side only (never in `NEXT_PUBLIC_*`); Supabase storage bucket with RLS policies; signed URLs expire after 2 hours |
| V10 Malicious Code | Yes | Photo uploads validated for MIME type; base64 processing before Gemini (no arbitrary file execution) |

### Known Threat Patterns for Next.js + Gemini + Supabase

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| API key exposure via client bundle | Information Disclosure | Gemini API key in `GEMINI_API_KEY` (not `NEXT_PUBLIC_*`); Server Actions keep it server-side |
| Malicious file upload (non-image, oversized) | Denial of Service | Client-side: `accept="image/*"` on input. Server-side: validate MIME type before Supabase upload; check file size < 5MB |
| CSRF on issue creation | Tampering | Next.js Server Actions have built-in CSRF protection via `Next-Action` header |
| Injection via AI-generated description | Cross-Site Scripting | Zod validates description length; React auto-escapes rendered text; Prisma parameterized queries prevent SQL injection |
| Spam issue creation | Denial of Service | Server-side: check `session.user.id` exists; optional: rate limit per user (out of scope for hackathon) |
| Exposure of Supabase service role key | Privilege Escalation | `SUPABASE_SERVICE_ROLE_KEY` used only in Server Actions (server-side); client uses anon key only (already configured in Phase 1) |
| Gemini prompt injection via photo | Spoofing | Gemini only processes image pixels + text prompt; no user-supplied text reaches the prompt; the system prompt is hardcoded server-side |
| Signed URL reuse | Information Disclosure | Signed URLs expire after 2 hours; URLs are used immediately (upload + getPublicUrl); public URLs don't contain tokens |

## Runtime State Inventory

> This is a greenfield feature addition phase (adding new UI + services to existing app). No rename/refactor/migration. Runtime State Inventory is not applicable.

**Step 2.5: SKIPPED** — Phase 2 is net-new feature addition. No existing runtime state to migrate.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js dev server | ✓ | v26.3.0 | — |
| pnpm | Package management | ✓ | 11.7.0 | npm 11.16.0 |
| Gemini API key | AI categorization (REPT-03, AI-01) | ✗ | — | **BLOCKING** — must be configured before implementation. Add `GEMINI_API_KEY` to `.env.local`. No fallback; AI categorization is core to Phase 2. |
| Google Maps Geocoding API | Reverse geocoding (REPT-02, D-22) | ✓ (via existing API key) | — | Already loaded via `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` in APIProvider |
| Supabase Storage | Photo upload (REPT-06, INFR-03) | ✓ (via existing keys) | — | `SUPABASE_SERVICE_ROLE_KEY` + `NEXT_PUBLIC_SUPABASE_URL` already configured |
| Next.js dev server | Development | ✓ | 14.2.25 (installed) | — |
| Prisma | Database access | ✓ | 6.19.3 (installed) | — |
| PostgreSQL (Supabase) | Issue storage | ✓ | (via Supabase project) | — |
| shadcn Sheet component | Bottom sheet UI (D-01) | ✗ | — | Installable: `npx shadcn add sheet` |

**Missing dependencies with no fallback:**
- **Gemini API key (`GEMINI_API_KEY`):** Must be obtained from Google AI Studio (https://aistudio.google.com/apikey) and added to `.env.local`. Free tier sufficient for development. The `env.ts` validation must be updated to include this key.

**Missing dependencies with fallback:**
- **shadcn Sheet:** Install via CLI; no alternative needed.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `@google/genai` v2.10.0 uses `config.responseJsonSchema` (not top-level `responseSchema`) for structured output | Standard Stack, AI Pattern | Medium — API surface may have changed since docs were published; verify with `npm view @google/genai` and test call before full implementation |
| A2 | `browser-image-compression` with `fileType: 'image/jpeg'` handles HEIC→JPEG conversion automatically | Photo Compression | Medium — only works if browser supports HEIC decoding (Safari does, Chrome doesn't). Fall back to `accept="image/jpeg,image/png"` to force iOS auto-conversion |
| A3 | Supabase Storage bucket `issue-photos` can be created with public read + RLS write policy via the existing `SUPABASE_SERVICE_ROLE_KEY` | Storage Upload | Low — standard Supabase operation; bucket creation is a one-time setup step |
| A4 | Google Maps Geocoding API is included in the $200/month free credit and won't incur costs at hackathon scale (~500 requests max) | Geocoding | Low — well within free tier limits |
| A5 | Zod v4 `safeParse()` returns same shape as v3 (`{ success: boolean, data?: T, error?: ZodError }`) | AI Validation | Low — confirmed via Context7 docs; basic API is unchanged |
| A6 | The `config.responseMimeType: "application/json"` with `responseJsonSchema` is available on Gemini 1.5 Flash (not just 2.5/3.0 models) | AI Pattern | Medium — verify during implementation; if not supported on 1.5 Flash, fall back to prompt-only JSON with manual parsing + Zod validation |
| A7 | Next.js Server Actions can receive up to 4.5MB body (sufficient for <500KB compressed photos in base64) | Storage Upload | Low — Server Actions handle 4.5MB; compressed photos are ~300-500KB (~700KB base64) |

## Open Questions

1. **Gemini API key availability**
   - What we know: Missing from `.env.local`. Required for AI-01, AI-02, AI-03.
   - What's unclear: Does the user have a Gemini API key? If not, can the AI flow be mocked with fallback defaults for development?
   - Recommendation: Add `GEMINI_API_KEY` to `.env.example` with setup instructions. During implementation, always code against the fallback path (D-08) so the app works without AI during development.

2. **Gemini 1.5 Flash model name**
   - What we know: Context7 docs reference `gemini-3-flash-preview` and `gemini-2.5-flash` as example model names. The CONTEXT.md says "Gemini 1.5 Flash."
   - What's unclear: Is `gemini-1.5-flash` the correct model ID string in the @google/genai SDK, or has it been superseded by `gemini-2.5-flash`?
   - Recommendation: Test with `gemini-2.5-flash` first (newer, faster), fall back to `gemini-1.5-flash` if needed. Both support vision + structured output.

3. **Supabase Storage bucket setup**
   - What we know: A bucket named `issue-photos` with public read access is needed. The bucket doesn't exist yet.
   - What's unclear: Should bucket creation be a manual Supabase dashboard step or automated in a seed/setup script?
   - Recommendation: Document bucket creation as a one-time manual step in setup instructions. For hackathon, dashboard setup is faster than scripting it.

4. **FAB interaction with bottom sheet**
   - What we know: D-02 says FAB is "always visible for logged-in users." The agent's discretion includes whether it hides during sheet presentation.
   - What's unclear: If the FAB stays visible above the sheet, it can be tapped again (opening a second sheet). If it hides, the user must dismiss the sheet to see it again.
   - Recommendation: Hide the FAB when the sheet is open (scale-to-0 animation). This prevents double-sheet bugs and keeps the UI clean. The user dismisses the sheet via swipe-down or the close button.

## Sources

### Primary (HIGH confidence)
- [VERIFIED: npm registry] All package versions confirmed via `npm view` on 2026-06-29
- [CITED: github.com/googleapis/js-genai] — `@google/genai` SDK v2 API: `ai.models.generateContent()` with `config.responseMimeType` and `responseJsonSchema`
- [CITED: github.com/Donaldcwl/browser-image-compression] — compression API: `imageCompression(file, options)` with `maxSizeMB`, `maxWidthOrHeight`, `useWebWorker`, `fileType`
- [CITED: github.com/supabase/supabase-js] — Storage API: `createSignedUploadUrl()`, `uploadToSignedUrl()`, `getPublicUrl()`, `upload()`
- [CITED: ui.shadcn.com] — Sheet component: `SheetContent` with `side="bottom"`, controlled via `open`/`onOpenChange`
- [CITED: nextjs.org/docs/14] — Server Actions: `'use server'` with FormData, Zod validation, `useActionState`, `revalidatePath()`
- [CITED: context7.com/googlemaps/js-api-loader] — `google.maps.Geocoder().geocode({ location })` for reverse geocoding, `importLibrary('geocoding')`
- [CITED: .planning/research/PITFALLS.md] — Pitfall #6 (HEIC handling), Pitfall #7 (image preprocessing), Pitfall #13 (Supabase signed URLs)

### Secondary (MEDIUM confidence)
- [CITED: colinhacks/zod] — Zod v4 basic API unchanged from v3 for object schemas, enums, `safeParse()`

### Tertiary (LOW confidence)
- [ASSUMED] `config.responseJsonSchema` available on Gemini 1.5 Flash (model support may vary)
- [ASSUMED] Server Action body size limit of 4.5MB in Next.js 14 (needs verification)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages verified on npm registry; official SDKs from Google, Supabase, shadcn
- Architecture: HIGH — follows established Phase 1 patterns; no new architectural decisions; Server Actions + SWR pattern confirmed
- Pitfalls: HIGH — all major pitfalls from PITFALLS.md apply; additional Phase 2-specific pitfalls identified from Context7 docs
- AI integration: MEDIUM — Gemini SDK API is well-documented but model support for `responseJsonSchema` on 1.5 Flash needs runtime verification
- Validation: MEDIUM — test infrastructure needs Wave 0 setup; test patterns are standard

**Research date:** 2026-06-29
**Valid until:** 2026-07-13 (2 weeks — fast-moving AI SDK may update)
