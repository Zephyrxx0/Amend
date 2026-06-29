# Phase 3: Verification + Status Lifecycle - Research

**Researched:** 2026-06-29
**Domain:** Community verification, status state machine, AI photo comparison, geofencing
**Confidence:** HIGH

## Summary

Phase 3 adds the two most architecturally significant features to the Amend platform: the community verification chain (upvote → 3 upvotes within 500m → auto-verified) and the full status state machine (Reported → Verified → In Progress → Resolved, with Claim, AI-verified Resolve, Unclaim, and Reopen). Both surface through the existing map info window — the info window becomes the action hub. The Prisma schema gains two new models (Upvote, StatusHistory) and three new fields on Issue (claimedById, claimedAt, resolutionPhotoUrl). Concurrency control uses Prisma `$transaction` with interactive transactions and compound `@@unique` constraints. The Gemini AI service is extended with a photo comparison method that sends two images in one request with structured JSON output. SWR cache mutations provide optimistic UI updates with automatic rollback on server errors. The Sonner toast library is added for structured server-side guard error feedback.

**Primary recommendation:** Implement verification as a two-step pattern: (1) Server Action validates proximity + uniqueness inside a `$transaction`, (2) within the same transaction, count upvotes and auto-transition to VERIFIED on the 3rd qualifying vote. Use `@@unique([userId, issueId])` on Upvote for deduplication and `@@unique([claimedById])` guard on Issue for single-claimer enforcement. Return structured `{ code, message }` error objects from all Server Actions, rendered as Sonner toasts client-side.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Upvote proximity check (Haversine) | API/Backend | Browser (pre-check) | Server-side Haversine is authoritative. Browser pre-check avoids wasted roundtrips but MUST be re-verified server-side. |
| Geolocation accuracy check | Browser/Client | — | `navigator.geolocation.getCurrentPosition()` runs in the browser. Server can't verify GPS accuracy — it trusts the client's self-reported position per hackathon scope. |
| Upvote deduplication | Database/Storage | — | Compound unique constraint `@@unique([userId, issueId])` on Upvote model is the canonical guard. |
| Auto-transition on 3rd upvote | API/Backend | Database/Storage | `$transaction`: insert Upvote → count → if count >= 3, update Issue.status. Atomic — no race condition window. |
| Claim / Unclaim | API/Backend | Database/Storage | Server validates role + issue status. `$transaction` ensures only one claim at a time. |
| Resolve + AI photo comparison | API/Backend | — | Server Action uploads photo, calls Gemini for comparison, creates StatusHistory. AI is advisory — repairer always has final say. |
| Resolution photo upload | CDN/Static | API/Backend | Supabase Storage signed URL or base64 Server Action (reuses Phase 2 storage.service.ts pattern). |
| Status state machine guards | API/Backend | — | Service-layer `canTransition()` function validates transitions. Same guard runs in Server Actions. |
| Status history recording | Database/Storage | — | StatusHistory model records every transition with actor + timestamp + metadata (AI result, reopen reason). |
| Info window role-aware actions | Browser/Client | API/Backend | Client reads `session.user.role` from NextAuth and conditionally renders buttons per the UI-SPEC matrix. Server re-validates on action. |
| Heatmap weight on status change | API/Backend | — | Computed on-read in heatmap.service.ts. VERIFIED/IN_PROGRESS retain existing weight formula. RESOLVED subtracts 2.0 (existing). |
| Mini-map for accuracy correction | Browser/Client | — | Client-only UI. A lightweight Google Maps instance (or static tile with draggable pin) inside the expanded info window. Agent discretion on implementation. |
| Sonner toast error feedback | Browser/Client | — | `toast.error()` renders structured error messages. Toaster component mounted once in root layout. |
| Reopen | API/Backend | Database/Storage | Server validates reporter/resolver/admin role, transitions RESOLVED → VERIFIED per ADR-0002. |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Prisma | 6.8.0 | ORM, schema migrations, $transaction | Already installed. Interactive transactions handle race conditions on upvote + claim. `$queryRaw` for Haversine SQL if needed. |
| @prisma/client | 6.8.0 | Type-safe DB client | Auto-generated types. `Prisma.TransactionIsolationLevel.Serializable` for high-concurrency transitions. |
| SWR | 2.4.2 | Optimistic UI updates | `mutate()` with `optimisticData` + `rollbackOnError` for instant upvote count increment and auto-revert on server error. Already installed. |
| next-auth | 5.0.0-beta.25 | Session + role in client | Already installed. `useSession()` provides `session.user.role` for role-aware info window rendering. `"use server"` Server Actions read role from `auth()`. |
| @google/genai | 2.10.0 | AI photo comparison | Already installed. Extended with `comparePhotos()` method — sends two `inlineData` images + prompt, returns structured JSON with binary `match: boolean` and `confidence`. |
| zod | 3.23.0 | Server Action input validation | Already installed. Validates upvote coordinates, photo URLs, claim parameters server-side. |
| sonner | 2.0.7 | Toast notifications | New install. Standard shadcn-compatible toast library. `toast.error()` / `toast.success()` for structured error codes per D-11. `[VERIFIED: npm registry / Context7]` |
| @supabase/supabase-js | 2.45.0 | Resolution photo storage | Already installed. Reuses `storage.service.ts` base64 upload pattern from Phase 2. `[VERIFIED: existing codebase]` |
| browser-image-compression | 2.0.2 | Client-side photo compression | Already installed. Reuses Phase 2 compression pattern for resolution photos. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| lucide-react | latest | Icons for action buttons | Upvote (ThumbsUp), Claim (Briefcase), Resolve (CheckCircle), Unclaim (XCircle), Reopen (RotateCcw), Admin Verify (ShieldCheck), Camera, Image, Loader2. Already installed. |
| clsx + tailwind-merge | ^2.1.0 / ^2.5.0 | Conditional class composition | `cn()` utility for info window button states, AI badge colors. Already installed. |
| @vis.gl/react-google-maps | ^1.5.5 | Mini-map in accuracy correction | For the mini-map inside the expanded info window (D-04). Already installed. May use a lightweight static map or second Maps instance — agent discretion. |
| nanoid | ^5.0.0 | Resolution photo filenames | `nanoid(12)` for unique filenames in Supabase Storage. Already installed. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Prisma interactive $transaction | Raw SQL with `SELECT ... FOR UPDATE` | Interactive transaction is idiomatic Prisma and type-safe. Raw SQL adds complexity. `$transaction` is sufficient for hackathon concurrency. |
| SWR mutate() optimistic | useOptimistic (React 19) | useOptimistic is React 19 only. Next.js 14 uses React 18. SWR's `mutate()` with `optimisticData` is the standard pattern. |
| Sonner toast | react-hot-toast | Sonner is the shadcn-recommended toast library. react-hot-toast has similar API but less integration with shadcn ecosystem. |
| Gemini Flash for photo comparison | Gemini Pro | Flash is faster, cheaper, and vision-capable — sufficient for binary before/after comparison. Pro adds reasoning benefits but not needed for this task. |
| Server-side Haversine in SQL `$queryRaw` | JS-side Haversine (existing `lib/geo.ts`) | JS-side is simpler and already tested in Phase 2. For upvote proximity check (one point vs. one issue), JS-side Haversine adds negligible latency. SQL-side only needed if batch-querying many issues by distance. |
| Prisma `@@unique([userId, issueId])` | Application-level uniqueness check | DB constraint is the canonical guard. Application-level check has race condition window between check and insert. Use the constraint. |

**Installation:**
```bash
pnpm add sonner@^2.0.7
```

All other packages are already installed in the project. `sonner` is the only new addition for Phase 3.

**Version verification:** [VERIFIED: npm registry]
- `sonner@2.0.7` — published 2025-08-02, ~45M weekly downloads, source: `github.com/emilkowalski/sonner`
- `swr@2.4.2` — already installed, verified via existing `node_modules`
- All other packages verified against existing `package.json` and `CLAUDE.md` stack lock

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| sonner | npm | ~1 yr (published Aug 2025) | ~45M/wk | github.com/emilkowalski/sonner | [OK] | Approved |
| All others | npm | already installed | — | — | [OK] | Already installed in Phases 1-2 |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

*All Phase 3 packages are either already installed or verified as legitimate. `sonner` is a well-established library (~45M weekly downloads, maintained by emilkowalski, used by shadcn/ui ecosystem).*

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        BROWSER (Client)                              │
│                                                                      │
│  ┌─────────────────────┐  ┌───────────────────────────────────┐     │
│  │ IssuePins (InfoWin) │  │ Resolve Bottom Sheet (new)        │     │
│  │ ┌─────────────────┐ │  │ ┌───────────┐  ┌──────────────┐  │     │
│  │ │ Role-aware      │ │  │ │ Step 1:   │  │ Step 2: AI   │  │     │
│  │ │ actions:        │ │  │ │ Photo     │→│ Comparison   │  │     │
│  │ │ Upvote/Claim/   │ │  │ │ Capture   │  │ + Confirm    │  │     │
│  │ │ Resolve/Reopen  │ │  │ └───────────┘  └──────────────┘  │     │
│  │ └────────┬────────┘ │  └──────────────┬────────────────────┘     │
│  └──────────┼──────────┘                 │                          │
│             │ Server Actions             │ Server Actions           │
└─────────────┼────────────────────────────┼──────────────────────────┘
              │                            │
              ▼                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     NEXT.JS 14 APP ROUTER                            │
│  ┌──────────────────────┐  ┌──────────────────────────────────┐    │
│  │ Server Actions        │  │ API Routes                       │    │
│  │ app/actions/          │  │ GET /api/issues (unchanged)      │    │
│  │  verify.ts (new)     │  │                                  │    │
│  │  status.ts (new)     │  │                                  │    │
│  │  upload.ts (extend)  │  │                                  │    │
│  └──────────┬───────────┘  └──────────────────────────────────┘    │
│             │                                                       │
│  ┌──────────┴───────────────────────────────────────────────────┐  │
│  │                    SERVICE LAYER                              │  │
│  │  ┌─────────────────┐  ┌───────────────┐  ┌────────────────┐  │  │
│  │  │ verification.    │  │ status.       │  │ ai.service.ts  │  │  │
│  │  │ service.ts (new) │  │ service.ts    │  │ (extend:       │  │  │
│  │  │ • upvoteIssue()  │  │ (new)         │  │  comparePhotos)│  │  │
│  │  │ • checkProximity │  │ • claimIssue  │  └───────┬────────┘  │  │
│  │  │ • canTransition  │  │ • resolveIssue│          │            │  │
│  │  └────────┬─────────┘  │ • unclaim     │          │            │  │
│  │           │            │ • reopen      │          │            │  │
│  │           │            │ • adminVerify │          │            │  │
│  │           │            │ • recordStatus│          │            │  │
│  │           │            │   History     │          │            │  │
│  │           │            └───────┬───────┘          │            │  │
│  └───────────┼────────────────────┼──────────────────┼────────────┘  │
└──────────────┼────────────────────┼──────────────────┼──────────────┘
               │                    │                  │
               ▼                    ▼                  ▼
┌────────────────────┐  ┌───────────────────┐  ┌──────────────┐
│  Prisma +          │  │  Supabase         │  │  Gemini AI   │
│  PostgreSQL        │  │  Storage          │  │  (Flash)     │
│  • Upvote (new)    │  │  • resolution     │  │  • photo     │
│  • StatusHistory   │  │    photos         │  │    comparison│
│  │   (new)         │  │    (new bucket or │  │  • advisory  │
│  • Issue.claimedBy │  │    same bucket)   │  │    result    │
│  │   Id (new)      │  │                   │  │              │
└────────────────────┘  └───────────────────┘  └──────────────┘
```

### Pattern 1: State Machine with Guards

**What:** A service-layer state machine that validates transitions before executing them. The `canTransition()` function checks `VALID_TRANSITIONS[from]?.includes(to)`. Role-specific guards (isClaimingRepairer, isAdmin) run before the transition check. All guards return structured error codes.

**When to use:** Every status mutation Server Action (claim, resolve, unclaim, reopen, admin verify).

**Example:**
```typescript
// Source: .planning/research/ARCHITECTURE.md (adapted with D-11 error codes)
// lib/services/status.service.ts
"use server";

import { IssueStatus } from "@prisma/client";
import type { Role } from "@prisma/client";

const VALID_TRANSITIONS: Record<IssueStatus, IssueStatus[]> = {
  REPORTED:    ["VERIFIED"],
  VERIFIED:    ["IN_PROGRESS"],
  IN_PROGRESS: ["RESOLVED", "VERIFIED"], // VERIFIED = unclaim
  RESOLVED:    ["VERIFIED"],             // VERIFIED = reopen (ADR-0002)
};

export type GuardError = { code: string; message: string } | null;

export function canTransition(
  from: IssueStatus,
  to: IssueStatus
): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function guardClaim(
  issue: { status: IssueStatus; claimedById: string | null },
  userId: string,
  userRole: Role
): GuardError {
  if (userRole !== "REPAIRER" && userRole !== "ADMIN") {
    return { code: "ISSUE_NOT_VERIFIED", message: "Only repairers can claim issues." };
  }
  if (issue.status !== "VERIFIED") {
    return { code: "ISSUE_NOT_VERIFIED", message: "This issue must be verified before claiming." };
  }
  if (issue.claimedById && issue.claimedById !== userId) {
    return { code: "ISSUE_ALREADY_CLAIMED", message: "Another repairer has already claimed this issue." };
  }
  return null;
}
```

### Pattern 2: Transactional Upvote with Auto-Transition

**What:** A Prisma `$transaction` that atomically inserts an Upvote, counts qualifying upvotes for the issue, and auto-transitions to VERIFIED when the count reaches 3. The `@@unique([userId, issueId])` constraint prevents duplicates at the database level.

**When to use:** Every upvote Server Action.

**Example:**
```typescript
// Source: [CITED: Context7 /prisma/prisma - $transaction + @@unique constraints]
// lib/services/verification.service.ts
"use server";

import { prisma } from "@/lib/db";
import { haversineDistance } from "@/lib/geo";
import type { GuardError } from "./status.service";
import { IssueStatus } from "@prisma/client";

const VERIFICATION_RADIUS = 500; // meters
const REQUIRED_UPVOTES = 3;

export async function upvoteIssue(
  issueId: string,
  userId: string,
  userLat: number,
  userLng: number
): Promise<{ success: boolean; newStatus?: IssueStatus; upvoteCount?: number; error?: GuardError }> {
  // 1. Load issue for proximity check
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    select: { lat: true, lng: true, status: true },
  });
  if (!issue) return { success: false, error: { code: "NOT_FOUND", message: "Issue not found." } };

  // 2. Proximity guard (server-side, authoritative)
  const distance = haversineDistance(userLat, userLng, issue.lat, issue.lng);
  if (distance > VERIFICATION_RADIUS) {
    return { success: false, error: { code: "UPVOTE_TOO_FAR", message: "Move closer to verify — you must be within 500m." } };
  }

  // 3. Atomic upvote insert + count + conditional status transition
  try {
    const result = await prisma.$transaction(async (tx) => {
      // Insert upvote (fails with P2002 if duplicate — caught below)
      await tx.upvote.create({
        data: { userId, issueId, lat: userLat, lng: userLng },
      });

      // Count qualifying upvotes
      const count = await tx.upvote.count({ where: { issueId } });

      // Auto-transition on 3rd upvote
      if (count >= REQUIRED_UPVOTES && issue.status === IssueStatus.REPORTED) {
        await tx.issue.update({
          where: { id: issueId },
          data: { status: IssueStatus.VERIFIED },
        });
        // Record status history
        await tx.statusHistory.create({
          data: {
            issueId,
            fromStatus: IssueStatus.REPORTED,
            toStatus: IssueStatus.VERIFIED,
            changedById: userId,
            metadata: { trigger: "community_verification", upvoteCount: count },
          },
        });
        return { newStatus: IssueStatus.VERIFIED as const, upvoteCount: count };
      }

      return { upvoteCount: count };
    });

    return { success: true, ...result };
  } catch (err: any) {
    if (err?.code === "P2002") {
      return { success: false, error: { code: "UPVOTE_ALREADY_CAST", message: "You've already verified this issue." } };
    }
    throw err;
  }
}
```

### Pattern 3: SWR Optimistic Update with Rollback

**What:** The client immediately updates the UI (upvote count, button state) before the Server Action completes. If the server returns an error, SWR automatically rolls back to the previous state via `rollbackOnError: true`.

**When to use:** Upvote actions. The user taps "Upvote" → button instantly shows "Upvoted ✓" and count increments → Server Action fires → SWR revalidates. On error, rollback.

**Example:**
```typescript
// Source: [CITED: Context7 /vercel/swr-site - mutation.mdx + /vercel/swr-site - rollbackOnError]
// In IssuePins.tsx or a child action component
import { useSWRConfig } from "swr";
import { upvoteIssue } from "@/app/actions/verify";

function UpvoteButton({ issue }: { issue: IssueWithCategory }) {
  const { mutate } = useSWRConfig();

  const handleUpvote = async () => {
    const optimisticIssue = {
      ...issue,
      _upvoteCount: (issue._upvoteCount ?? 0) + 1,
      _hasUpvoted: true,
    };

    mutate(
      "/api/issues",
      async (currentData: IssueWithCategory[] | undefined) => {
        if (!currentData) return;
        const res = await upvoteIssue(issue.id, session.user.id, userLat, userLng);
        if (!res.success) throw new Error(res.error?.code ?? "UPVOTE_FAILED");
        return currentData.map((i) =>
          i.id === issue.id
            ? { ...i, _upvoteCount: res.upvoteCount, status: res.newStatus ?? i.status }
            : i
        );
      },
      {
        optimisticData: (currentData: IssueWithCategory[] | undefined) =>
          currentData?.map((i) =>
            i.id === issue.id ? { ...i, _upvoteCount: (i._upvoteCount ?? 0) + 1, _hasUpvoted: true } : i
          ),
        rollbackOnError: true,
        revalidate: true,
      }
    );
  };

  return <button onClick={handleUpvote}>Upvote</button>;
}
```

### Pattern 4: Gemini Photo Comparison (Advisory)

**What:** Send both the original and resolution photos in a single Gemini Flash request. The model returns structured JSON: `{ match: boolean, confidence: "high" | "medium" | "low", explanation: string }`. The AI result is advisory — the repairer always has the final say per D-09.

**When to use:** Step 2 of the resolve flow (AI comparison before confirming resolution).

**Example:**
```typescript
// Source: [CITED: Context7 /googleapis/js-genai - structured JSON output + multimodal]
// Extend lib/services/ai.service.ts
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";

export const PhotoComparisonSchema = z.object({
  match: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
  explanation: z.string().max(300),
});

export type PhotoComparisonResult = z.infer<typeof PhotoComparisonSchema>;

export const COMPARISON_FALLBACK: PhotoComparisonResult = {
  match: false,
  confidence: "low",
  explanation: "AI comparison unavailable.",
};

export async function comparePhotos(
  beforeBase64: string,
  afterBase64: string,
  beforeMime: string = "image/jpeg",
  afterMime: string = "image/jpeg"
): Promise<PhotoComparisonResult> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            match: { type: Type.BOOLEAN, description: "Whether the two photos show the same location/scene with the civic issue fixed in the second photo." },
            confidence: { type: Type.STRING, description: "Confidence level: high, medium, or low." },
            explanation: { type: Type.STRING, description: "Brief explanation of the comparison." },
          },
          propertyOrdering: ["match", "confidence", "explanation"],
          required: ["match", "confidence", "explanation"],
        },
        systemInstruction:
          "You are a civic issue verification system. Compare these two photos of the same location. " +
          "The first photo shows a reported civic issue. The second photo was taken after a repair was attempted. " +
          "Determine if the second photo shows the issue has been fixed. " +
          "Respond with JSON only: match (boolean), confidence (high/medium/low), explanation (max 300 chars).",
      },
      contents: [
        {
          parts: [
            { text: "Compare these two photos. Has the civic issue in the BEFORE photo been fixed in the AFTER photo?" },
            { inlineData: { mimeType: beforeMime, data: beforeBase64 } },
            { inlineData: { mimeType: afterMime, data: afterBase64 } },
          ],
        },
      ],
    });

    const text = result.text ?? "";
    const parsed = JSON.parse(stripCodeFences(text));
    const validated = PhotoComparisonSchema.safeParse(parsed);

    if (validated.success) return validated.data;
    return COMPARISON_FALLBACK;
  } catch (err) {
    console.error("[ai.service] comparePhotos failed:", err);
    return COMPARISON_FALLBACK;
  }
}
```

### Pattern 5: Structured Server Action Error Returns

**What:** All Phase 3 Server Actions return `{ success: boolean; error?: { code: string; message: string } }` instead of throwing. Client components catch the error object and render Sonner toasts. This pattern is already established by `createIssue` in Phase 2 — Phase 3 extends it with specific error codes.

**When to use:** All Phase 3 mutation Server Actions.

**Example:**
```typescript
// Source: [CITED: Context7 /vercel/next.js - Server Action error handling + existing app/actions/issues.ts]
// app/actions/verify.ts (new)
"use server";

import { auth } from "@/lib/auth";
import { upvoteIssue } from "@/lib/services/verification.service";
import { revalidatePath } from "next/cache";

export async function upvoteAction(issueId: string, userLat: number, userLng: number) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to verify." } };
  }

  const result = await upvoteIssue(issueId, session.user.id, userLat, userLng);
  if (result.success) {
    revalidatePath("/");
  }
  return result;
}
```

### Anti-Patterns to Avoid
- **Trusting client-side proximity only:** The browser geolocation check is a pre-filter, not a gate. Always re-verify Haversine distance server-side. `[CITED: PITFALLS.md #3, #10]`
- **Checking uniqueness in application code instead of DB constraint:** An application-level `findFirst` then `create` has a race condition. Use `@@unique([userId, issueId])` on Upvote and catch `P2002`. `[CITED: Context7 /prisma/prisma]`
- **Using `findMany` + `count` + `update` outside a transaction:** The auto-transition on the 3rd upvote must be atomic. Wrap in `$transaction`. Otherwise two concurrent 3rd upvotes could both see count=2. `[CITED: PITFALLS.md #10]`
- **Returning exceptions from Server Actions for expected errors:** Network errors should throw, but business logic errors (UPVOTE_TOO_FAR, ISSUE_ALREADY_CLAIMED) should return structured error objects that the client displays as toasts. `[CITED: Context7 /vercel/next.js]`
- **Showing disabled buttons instead of hiding invalid actions:** Per D-10, the info window shows only actions the user CAN perform. Don't show grayed-out "Resolve" to a citizen. `[CITED: 03-CONTEXT.md D-10]`
- **AI blocking the resolve flow:** Per D-09, the "Confirm resolve" button is always enabled. The repairer submits regardless of AI result. AI is recorded in StatusHistory but never gates. `[CITED: 03-CONTEXT.md D-09]`

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Upvote deduplication | Application-level check + insert | Prisma `@@unique([userId, issueId])` + catch `P2002` | DB constraint is atomic — no race condition window between check and insert. `[CITED: Context7 /prisma/prisma]` |
| Race condition on 3rd upvote → Verified | Sequential count-then-update | Prisma `$transaction` with interactive callback | Two concurrent 3rd upvotes would both see count=2 and both try to transition. `$transaction` makes count+update atomic. `[CITED: Context7 /prisma/prisma]` |
| Claim concurrency (two repairers claiming same issue) | Application-level "if not claimed" check | `@@unique` constraint on `claimedById` or `$transaction` with `findFirst` + `update` | The constraint causes one of two concurrent claims to fail with P2002 — the other succeeds. Deterministic. |
| Server error feedback UI | Custom toast/alert component | Sonner `toast.error()` / `toast.success()` | Standard shadcn-compatible toast library. Accessible, animated, with built-in positioning and auto-dismiss. `[CITED: Context7 /emilkowalski/sonner]` |
| Optimistic upvote count update | Custom state management with rollback logic | SWR `mutate()` with `optimisticData` + `rollbackOnError: true` | SWR already manages the cache. `mutate()` is the idiomatic way to do optimistic updates. Rollback is automatic. `[CITED: Context7 /vercel/swr-site]` |
| Gemini photo comparison prompt | Custom HTTP fetch + JSON parse | `@google/genai` SDK with `responseJsonSchema` | Structured output mode guarantees valid JSON matching the schema. No markdown fence stripping needed (unlike Phase 2's categorization). `[CITED: Context7 /googleapis/js-genai]` |
| Mini-map accuracy correction | Custom canvas drawing + coordinate math | @vis.gl/react-google-maps (already installed) or a static Google Maps tile | Don't reimplement map rendering. Use existing maps infrastructure; the mini-map is a read-only map with one draggable marker. `[CITED: 03-CONTEXT.md D-05 agent discretion]` |
| Status history recording | Manual `INSERT` statements or JSON column blobs | Prisma `StatusHistory` model with typed relations | Typed model provides queryable history. The `metadata` JSON field stores unstructured data (AI comparison result, reopen reason). `[CITED: ADR-0001, ADR-0002]` |

**Key insight:** Three of the four critical concurrency problems (duplicate upvote, race-to-verify, race-to-claim) are solved by Prisma's `$transaction` and `@@unique` constraints — no external locking library needed. The fourth (stale UI state after another user's action) is solved by SWR's `revalidateOnFocus`.

## Runtime State Inventory

> Phase 3 is a greenfield feature addition — it introduces new models (Upvote, StatusHistory) and extends an existing model (Issue). No rename/refactor/migration of existing runtime state is needed.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | No existing Upvote or StatusHistory data. No existing claimedById values — all issues start as REPORTED with null claimedById. | None — greenfield additions. Prisma migrations create new tables. |
| Live service config | No external services embed the string "Mend" or "Amend" in Phase 3 scope. | None. |
| OS-registered state | No OS-level registrations. | None. |
| Secrets/env vars | No new env vars required. GEMINI_API_KEY and SUPABASE_SERVICE_ROLE_KEY already exist from Phase 2. | None. |
| Build artifacts | No build artifacts affected. | None. |

**Nothing found in category:** All five categories checked — no runtime state migration needed for Phase 3.

## Common Pitfalls

### Pitfall 1: Upvote Race Condition on Auto-Verify
**What goes wrong:** Two users upvote simultaneously when the issue has 2 existing upvotes. Both fast-paths see `count = 2`, both try to transition to VERIFIED. One succeeds, the other sees a stale status.
**Why it happens:** Application-level count-then-update has a TOCTOU (time-of-check-time-of-use) race window between the `count()` and the `update()`.
**How to avoid:** Wrap the entire upvote flow (insert Upvote → count → conditional update Issue.status) inside a Prisma `$transaction` with isolation level `Serializable`. The database serializes concurrent transactions — one succeeds, the other sees the updated state. `[CITED: Context7 /prisma/prisma - interactive transactions with Serializable isolation]`
**Warning signs:** Verified transition fired twice in status history; upvote count shows 4 when it should show 3.

### Pitfall 2: Browser Geolocation Times Out During Accuracy Check
**What goes wrong:** When the info window opens and immediately requests geolocation for the accuracy check, the browser takes >10s (slow GPS, indoor environment, VPN). The UI hangs waiting for position.
**Why it happens:** Desktop browsers use WiFi triangulation which can be slow. Mobile GPS needs clear sky view. `getCurrentPosition()` with `enableHighAccuracy: true` takes longer.
**How to avoid:** Set `timeout: 10000` (10s) in `getCurrentPosition()` options. If the timeout fires, fall back to proximity-only check (no accuracy gating). Show "Locating you..." text for up to 5s, then degrade gracefully. Use `maximumAge: 0` for fresh position. `[CITED: MDN Web API docs — Geolocation.getCurrentPosition]`
**Warning signs:** Info window stays in "Locating you..." state indefinitely; upvote button never appears on desktop.

### Pitfall 3: Gemini Photo Comparison Returns Unparseable JSON
**What goes wrong:** Even with `responseJsonSchema`, Gemini occasionally wraps JSON in markdown fences or adds preamble text. `JSON.parse()` throws, and the comparison fails silently.
**Why it happens:** LLMs are non-deterministic. Despite structured output mode, edge cases produce malformed responses (especially with complex multimodal prompts).
**How to avoid:** Use Gemini's `responseMimeType: "application/json"` with `responseJsonSchema` (this is the strongest enforcement available). Still wrap in try/catch. Strip markdown fences before parsing (reuse Phase 2's `stripCodeFences()` function). Fall back to `COMPARISON_FALLBACK` on failure. The UI shows no AI badge on failure — silent degradation per Phase 2 D-08 pattern. `[CITED: Context7 /googleapis/js-genai + existing ai.service.ts]`
**Warning signs:** "Confirm resolve" button shows no AI badge; console errors from `JSON.parse()`.

### Pitfall 4: SWR Cache Stale After Another User's Action
**What goes wrong:** User A opens info window showing "2 upvotes". User B (another citizen) upvotes at the same time, making it 3. User A still sees "2 upvotes" and the upvote button. They tap — server rejects with `UPVOTE_ALREADY_CAST` (because the issue is now VERIFIED, upvotes on verified issues may be blocked or counted differently depending on implementation).
**Why it happens:** SWR cache is local. Another user's mutation doesn't push to User A's cache. SWR revalidates on focus/interval but not instantly cross-user.
**How to avoid:** Accept as a known limitation for hackathon scope. SWR's `revalidateOnFocus: true` (already set in `useIssues`) catches this when the user switches tabs and returns. The server-side guard returns the correct error code and the client renders a Sonner toast. The info window stays open — on next SWR revalidation, it shows the updated state. For v2: Supabase Realtime subscriptions to push status changes. `[CITED: existing useIssues.ts + PITFALLS.md #10]`
**Warning signs:** Users report "I upvoted but it didn't count" (actually: someone else got the 3rd upvote first).

### Pitfall 5: Sonner Toasts Not Appearing (Missing Toaster Mount)
**What goes wrong:** Sonner `toast.error()` is called but no toast appears. The Toaster component was not mounted in the root layout, or was mounted inside a component that unmounts.
**Why it happens:** Sonner requires a single `<Toaster />` component mounted in the layout that persists across navigations. If it's inside a page component, it unmounts on navigation.
**How to avoid:** Mount `<Toaster />` once in `app/layout.tsx` (the root layout), outside the children. Set `position="top-right"` for desktop, `richColors` for accessible error styling. `[CITED: Context7 /emilkowalski/sonner - Toaster setup]`
**Warning signs:** Console shows `toast.error()` called but nothing visible; "Toaster not found" warnings.

## Code Examples

### Prisma Schema Extensions (Phase 3 additions)

```prisma
// Source: [CITED: Context7 /prisma/prisma - @@unique constraints + existing schema.prisma]
// Add to prisma/schema.prisma

model Upvote {
  id        String   @id @default(cuid())
  userId    String
  issueId   String
  lat       Float    // user's position at time of upvote (for audit)
  lng       Float
  createdAt DateTime @default(now())

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  issue Issue @relation(fields: [issueId], references: [id], onDelete: Cascade)

  @@unique([userId, issueId]) // prevents duplicate upvotes at DB level
  @@index([issueId])          // fast count per issue
}

model StatusHistory {
  id          String   @id @default(cuid())
  issueId     String
  fromStatus  IssueStatus
  toStatus    IssueStatus
  changedById String
  changedAt   DateTime @default(now())
  metadata    Json?    // { trigger: "community_verification", upvoteCount: 3, aiResult: {...}, reopenReason: "..." }

  issue   Issue @relation(fields: [issueId], references: [id], onDelete: Cascade)
  changer User  @relation(fields: [changedById], references: [id])

  @@index([issueId, changedAt])
}

// Extend Issue model
model Issue {
  // ... existing fields ...
  claimedById       String?       // FK to User — who currently claims this issue
  claimedAt         DateTime?     // when the claim happened
  resolutionPhotoUrl String?       // URL of the resolution photo

  claimedBy   User?           @relation("ClaimedBy", fields: [claimedById], references: [id])
  upvotes     Upvote[]
  statusHistory StatusHistory[]
}
```

### NextAuth TypeScript Augmentation for Role

```typescript
// Source: [CITED: Context7 /nextauthjs/next-auth - module augmentation + existing src/types/next-auth.d.ts]
// Already exists in src/types/next-auth.d.ts — verified working.
// No changes needed for Phase 3. Session.user.role is typed as Role.
```

### Sonner Toaster Setup

```tsx
// Source: [CITED: Context7 /emilkowalski/sonner]
// app/layout.tsx — add inside <body>
import { Toaster } from "sonner";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster
          position="top-right"
          richColors
          duration={4000}
          visibleToasts={3}
        />
      </body>
    </html>
  );
}
```

### Info Window Action Button Rendering (Role-Aware)

```tsx
// Source: [VERIFIED: existing IssuePins.tsx + 03-UI-SPEC.md Surface 1-6 matrix]
// Extend the info window actions section in IssuePins.tsx
function InfoWindowActions({
  issue,
  session,
  userProximity,
  accuracyGood,
  hasUpvoted,
}: {
  issue: IssueWithCategory & { _upvoteCount?: number; _hasUpvoted?: boolean };
  session: Session | null;
  userProximity: number | null; // meters, null = not yet checked
  accuracyGood: boolean | null; // null = unchecked, true = <500m, false = >500m
  hasUpvoted: boolean;
}) {
  const role = session?.user?.role;

  // Unauthenticated
  if (!session) {
    return (
      <button onClick={() => signIn("google")} className="w-full text-xs text-amber-700 bg-amber-50 hover:bg-amber-100 rounded px-2 py-1.5">
        Sign in to verify
      </button>
    );
  }

  // REPORTED — upvote flow
  if (issue.status === "REPORTED") {
    // Admin sees Verify + Upvote
    if (role === "ADMIN") {
      return (
        <div className="space-y-2">
          <button onClick={handleAdminVerify} className="w-full text-sm bg-amber-500 text-white rounded py-2">
            <ShieldCheck className="inline w-4 h-4 mr-1" /> Verify
          </button>
          <UpvoteButton issue={issue} hasUpvoted={hasUpvoted} />
        </div>
      );
    }

    // Accuracy check needed
    if (accuracyGood === false) {
      return <AccuracyCorrectionMiniMap />;
    }

    // Too far
    if (userProximity !== null && userProximity > 500) {
      return <p className="text-xs text-stone-600 text-center">Move closer to verify (within 500m)</p>;
    }

    // Eligible to upvote
    return <UpvoteButton issue={issue} hasUpvoted={hasUpvoted} />;
  }

  // VERIFIED — claim flow
  if (issue.status === "VERIFIED") {
    if (role === "REPAIRER" || role === "ADMIN") {
      return <ClaimButton issue={issue} userId={session.user.id} />;
    }
    return null; // D-10: hide invalid actions
  }

  // IN_PROGRESS — resolve/unclaim flow
  if (issue.status === "IN_PROGRESS") {
    if (issue.claimedById === session.user.id) {
      return (
        <div className="space-y-2">
          <p className="text-xs text-stone-600">In Progress · Claimed by you</p>
          <button onClick={openResolveSheet} className="w-full text-sm bg-amber-500 text-white rounded py-2">
            <CheckCircle className="inline w-4 h-4 mr-1" /> Resolve
          </button>
          <UnclaimButton issue={issue} />
        </div>
      );
    }
    return <p className="text-xs text-stone-600">In Progress · Claimed by {issue.claimedBy?.name}</p>;
  }

  // RESOLVED — reopen flow
  if (issue.status === "RESOLVED") {
    const canReopen =
      issue.reporterId === session.user.id ||
      issue.claimedById === session.user.id ||
      role === "ADMIN";
    if (canReopen) {
      return <ReopenButton issue={issue} />;
    }
    return null; // D-10: hide invalid actions
  }

  return null;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Application-level upvote dedup | Prisma `@@unique` constraint | Always (best practice) | Atomic, no race condition. |
| Sequential count + update for auto-verify | Prisma `$transaction` with `Serializable` isolation | Always | Atomic transition, no double-verify bug. |
| `@google/generative-ai` SDK | `@google/genai` SDK v2.10.0 | Phase 2 (already adopted) | Structured output with `responseJsonSchema`. No migration needed. |
| Google Maps native HeatmapLayer | deck.gl HeatmapLayer | Phase 1 (already adopted) | No impact on Phase 3 — heatmap is unchanged. |

**Deprecated/outdated:**
- `@google/generative-ai`: EOL August 2025. Already replaced with `@google/genai` in Phase 2. Phase 3 photo comparison uses the new SDK. `[CITED: STACK.md]`
- Sonner v0.x (pre-2.0): v2.0.7 has breaking changes in Toaster props. Use `richColors` instead of custom classNames. `[CITED: Context7 /emilkowalski/sonner]`

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Prisma 6.8.0 supports interactive `$transaction` with `Serializable` isolation level on Supabase PostgreSQL. | Standard Stack, Pattern 2 | If Supabase doesn't support Serializable isolation on the free tier, fall back to `RepeatableRead` which still prevents the upvote race condition. |
| A2 | Gemini Flash (`gemini-2.5-flash`) is available and supports structured JSON output with `responseJsonSchema` as of June 2026. | Pattern 4 | If the model is unavailable, fall back to `gemini-1.5-flash` which also supports structured output. The comparison prompt works with either model. |
| A3 | The mini-map for accuracy correction uses a lightweight Google Maps instance — a second `Map` component from `@vis.gl/react-google-maps` inside the info window. | Don't Hand-Roll | If a second Maps instance causes API key billing or performance issues, the agent discretion alternative is a static map tile with CSS-positioned pin. Both are viable. |
| A4 | The existing `useGeolocation` hook (with `enableHighAccuracy: true, timeout: 10000, maximumAge: 0`) is sufficient for Phase 3. It returns `accuracy` in meters. No modifications needed. | Common Pitfalls #2 | The hook already implements the recommended pattern. If timeout behavior needs tuning, the `timeout` value can be adjusted. |
| A5 | Resolution photos are uploaded to the same Supabase Storage bucket (`issue-photos`) as report photos, using a different path prefix (`resolutions/` vs `issues/`). | Code Examples | If bucket policies differ, a separate bucket can be created. The `storage.service.ts` upload pattern is bucket-agnostic. |

**If this table is empty:** All claims in this research were verified or cited — no user confirmation needed.

## Open Questions

1. **Mini-map implementation approach**
   - What we know: D-04 requires a mini-map inside the expanded info window with a draggable pin. Agent discretion on implementation.
   - What's unclear: Whether a second Google Maps `<Map>` instance inside an `InfoWindow` causes billing issues, layout constraints, or performance problems.
   - Recommendation: Use a simplified approach — render a static map tile (Google Static Maps API or a lightweight tile) with a CSS-positioned draggable pin. This avoids a second Maps JS SDK load. The planner should include a spike task if the static approach proves inadequate.

2. **SWR cache key for upvote count**
   - What we know: `useIssues()` fetches `/api/issues` with category filter. Upvote counts need to be part of the issue data to enable optimistic updates on the list.
   - What's unclear: Whether to include upvote counts in the existing `/api/issues` response (adds a count subquery) or create a separate endpoint.
   - Recommendation: Include `_count: { select: { upvotes: true } }` in the existing `listIssues()` Prisma query. This avoids a second API call and works naturally with SWR's `mutate()` on the list key. The count is `_count.upvotes`, surfaced in the TypeScript type as `IssueWithCategory & { _count: { upvotes: number } }`.

3. **Unclaim optional reason**
   - What we know: D-13 says repairer taps "Unclaim" → inline confirm. Agent discretion on whether to ask for an optional reason.
   - What's unclear: Whether a reason field adds value or friction.
   - Recommendation: No reason field. The action is a simple confirm-or-cancel. If the user wants to record a reason, it can be added to the StatusHistory metadata manually later. Keep the MVP minimal per hackathon constraints.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js build + Server Actions | ✓ | (project runtime) | — |
| pnpm | Package installation | ✓ | (project package manager) | — |
| PostgreSQL (Supabase) | Database for Upvote, StatusHistory, Issue extensions | ✓ | (existing Phase 1 setup) | — |
| Supabase Storage | Resolution photo upload | ✓ | (existing Phase 2 setup) | — |
| Gemini API | AI photo comparison | ✓ | (existing Phase 2 setup, same key) | — |
| Google Maps API | Mini-map in accuracy correction (if using Maps instance) | ✓ | (existing Phase 1 setup, same key) | Static map tile if Maps instance unfeasible |
| sonner (npm) | Toast notifications | ✗ | 2.0.7 (to be installed) | — |
| Prisma CLI | Schema migration | ✓ | (existing) | — |

**Missing dependencies with no fallback:**
- sonner — must be installed as Wave 0 dependency. `pnpm add sonner@^2.0.7`

**Missing dependencies with fallback:**
- None.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest + React Testing Library (assumed from Next.js create-next-app) or Vitest |
| Config file | To be determined — check existing `jest.config.*` or `vitest.config.*` in project |
| Quick run command | `pnpm test -- --testPathPattern="verification|status"` |
| Full suite command | `pnpm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| VERF-01 | User can upvote a nearby issue | integration | `pnpm test -- -t "verification.service"` | ❌ Wave 0 |
| VERF-02 | Upvote requires user within 500m (server-side Haversine) | unit | `pnpm test -- -t "proximity check"` | ❌ Wave 0 |
| VERF-03 | Geolocation accuracy check rejects >500m accuracy | unit | `pnpm test -- -t "accuracy check"` | ❌ Wave 0 |
| VERF-04 | 3 upvotes from unique users auto-transitions to Verified | integration | `pnpm test -- -t "auto-verify"` | ❌ Wave 0 |
| VERF-05 | Admin can manually promote an issue to Verified | integration | `pnpm test -- -t "admin verify"` | ❌ Wave 0 |
| STAT-01 | Issue status flow: Reported → Verified → In Progress → Resolved | unit | `pnpm test -- -t "status state machine"` | ❌ Wave 0 |
| STAT-02 | Repairer must Claim before In Progress | integration | `pnpm test -- -t "claim guard"` | ❌ Wave 0 |
| STAT-03 | Only one repairer can claim an issue at a time | integration | `pnpm test -- -t "claim concurrency"` | ❌ Wave 0 |
| STAT-04 | Repairer can Unclaim, reverting to Verified | integration | `pnpm test -- -t "unclaim"` | ❌ Wave 0 |
| STAT-05 | Resolve requires resolution photo + AI verification | integration | `pnpm test -- -t "resolve"` | ❌ Wave 0 |
| STAT-06 | Resolved issues can be Reopened back to Verified | integration | `pnpm test -- -t "reopen"` | ❌ Wave 0 |
| STAT-07 | Status history timeline recorded with changedBy and timestamp | unit | `pnpm test -- -t "status history"` | ❌ Wave 0 |
| AI-06 | AI compares resolution photo against original | integration | `pnpm test -- -t "photo comparison"` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `pnpm test -- --testPathPattern="(verification|status)" --bail`
- **Per wave merge:** `pnpm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/verification.service.test.ts` — covers VERF-01, VERF-02, VERF-04
- [ ] `tests/status.service.test.ts` — covers STAT-01 through STAT-07
- [ ] `tests/ai.service.test.ts` — extend existing with AI-06 (photo comparison)
- [ ] `tests/actions/verify.test.ts` — covers Server Action integration
- [ ] `tests/actions/status.test.ts` — covers claim/resolve/reopen Server Actions
- [ ] `tests/components/IssuePins.test.tsx` — covers info window role-aware actions
- [ ] Test framework config — confirm jest vs vitest, create if absent

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | yes | NextAuth v5 JWT session strategy. All mutations require valid session via `auth()`. `[VERIFIED: existing auth.ts]` |
| V3 Session Management | yes | JWT strategy with role in token. Session callback surfaces role to client. Middleware protects API routes. `[VERIFIED: existing auth.ts + middleware.ts]` |
| V4 Access Control | yes | Role-based guards: claim requires REPAIRER/ADMIN, resolve requires claiming repairer, admin verify requires ADMIN, reopen requires reporter/resolver/admin. All guards validated server-side. `[CITED: 03-CONTEXT.md D-06/D-10 + Architecture Patterns]` |
| V5 Input Validation | yes | Zod schemas for all Server Action inputs (lat/lng coordinates, photo URLs, issue IDs). `[CITED: Context7 /vercel/next.js - Server Action validation]` |
| V6 Cryptography | no | No cryptographic operations introduced in Phase 3. |

### Known Threat Patterns for Next.js 14 + Prisma + Supabase

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| GPS spoofing for upvote proximity bypass | Spoofing | Server-side Haversine re-validation of user-reported coordinates. Hackathon scope: accept client-reported position as best-effort. `[CITED: PITFALLS.md #3]` |
| Multiple account upvote gaming (same person, 3 Google accounts) | Repudiation | `@@unique([userId, issueId])` prevents same-user duplicate. Multi-account gaming is acknowledged as out-of-scope for hackathon (PITFALLS.md #11). |
| Direct API call to claim/resolve bypassing UI guards | Elevation of Privilege | Server-side role + status validation in every Server Action. UI hides invalid actions (D-10), server returns structured error codes (D-11). `[CITED: 03-CONTEXT.md D-10/D-11]` |
| Race condition: two users claim same VERIFIED issue | Denial of Service | `$transaction` with `findFirst` + `update` ensures only one claim succeeds. The second gets `ISSUE_ALREADY_CLAIMED`. `[CITED: Context7 /prisma/prisma]` |
| Malformed photo data sent to Gemini comparison | Tampering | Zod validation on base64 string and MIME type. Gemini call wrapped in try/catch with silent fallback. `[CITED: existing ai.service.ts]` |
| Resolution photo upload with malicious content | Tampering | Supabase Storage bucket with RLS. File type validated before upload. Content-type set to `image/jpeg`. `[VERIFIED: existing storage.service.ts]` |
| Stale session role after admin promotion/demotion | Elevation of Privilege | NextAuth JWT strategy — role changes require session refresh. Acknowledge as hackathon limitation. For production: force session update on role change. |

## Sources

### Primary (HIGH confidence)
- Existing codebase files (read directly — HIGH confidence):
  - `src/lib/geo.ts` — Haversine implementation, verified working in Phase 2
  - `src/lib/constants.ts` — STATUS_PIN_COLORS, CATEGORIES, MUMBAI_CENTER
  - `prisma/schema.prisma` — Current Issue, User, Category models; needs Upvote + StatusHistory + field extensions
  - `src/lib/auth.ts` — NextAuth v5 config with JWT strategy, role in session, Google provider
  - `src/types/next-auth.d.ts` — TypeScript module augmentation for role in session
  - `src/app/actions/issues.ts` — Existing Server Action pattern (returns `{ success, error }`)
  - `src/hooks/useIssues.ts` — SWR hook with revalidateOnFocus: true
  - `src/hooks/useGeolocation.ts` — Geolocation hook with enableHighAccuracy, timeout, accuracy field
  - `src/lib/services/issue.service.ts` — Existing service layer pattern, listIssues, createIssue
  - `src/lib/services/storage.service.ts` — Supabase Storage upload pattern (base64 → buffer → upload)
  - `src/lib/services/ai.service.ts` — Gemini structured output pattern, stripCodeFences, try/catch fallback
  - `src/components/map/IssuePins.tsx` — Info window with w-52, status dot, "Sign in to verify" button
  - `.planning/research/ARCHITECTURE.md` — State machine pattern, service layer, SWR + Server Actions
  - `.planning/research/PITFALLS.md` — Pitfalls #3 (geolocation), #8 (Prisma no PostGIS), #9 (NextAuth role), #10 (race conditions), #11 (verification gaming)
  - `.planning/research/STACK.md` — Locked versions, don't-use list
  - `docs/adr/0001-claim-resolve-lifecycle.md` — ADR-0001: mandatory claim + AI-verified resolve
  - `docs/adr/0002-reopen-resolved-issues.md` — ADR-0002: reopen → Verified

### Secondary (MEDIUM confidence)
- Context7 /prisma/prisma — `$transaction` with isolation levels, `@@unique` constraints, P2002 error handling
- Context7 /vercel/swr-site — `mutate()` with `optimisticData`, `rollbackOnError`, bound vs global mutate
- Context7 /googleapis/js-genai — Multimodal input with multiple `inlineData` images, `responseJsonSchema` structured output
- Context7 /nextauthjs/next-auth — JWT callback role persistence, TypeScript module augmentation, session callback
- Context7 /vercel/next.js — Server Action callable from event handlers, `useActionState`, structured error returns
- Context7 /emilkowalski/sonner — Toaster component setup, `toast.error()` / `toast.success()`, positioning
- MDN Web API docs — `Geolocation.getCurrentPosition()` with `enableHighAccuracy`, `timeout`, `maximumAge`, `accuracy`

### Tertiary (LOW confidence)
- None — all claims are either verified against existing codebase, cited from official docs via Context7, or explicitly marked as [ASSUMED] in the Assumptions Log.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages verified against npm registry. Sonner verified as legitimate (~45M weekly downloads, shadcn-recommended).
- Architecture: HIGH — patterns derived from existing codebase patterns (service layer, Server Actions, SWR) and official docs (Prisma transactions, NextAuth sessions).
- Pitfalls: HIGH — PITFALLS.md already documents the relevant pitfalls (#3, #8, #9, #10, #11). Phase 3-specific pitfalls verified against official docs.

**Research date:** 2026-06-29
**Valid until:** 2026-07-29 (30 days — stable stack, no external API changes expected)
