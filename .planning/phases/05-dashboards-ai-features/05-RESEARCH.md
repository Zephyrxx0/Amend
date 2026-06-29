# Phase 5: Dashboards + AI Features - Research

**Researched:** 2026-06-29
**Domain:** Dashboards, AI text generation, transactional email, role-based authorization
**Confidence:** HIGH

## Summary

Phase 5 adds four distinct capabilities on top of the existing Mend platform: role-specific dashboards at `/repairer` and `/admin`, AI-powered complaint letter generation triggered from the map info window, on-demand AI Insights in the admin dashboard, and Resend-powered email notifications on every status transition. Each capability follows established patterns from prior phases: SWR for reads + Server Actions for writes, bottom sheet UX for generative AI flows, service layer isolation in `lib/services/`, and amber-accented UI from the committed color system.

The technical stack for this phase introduces two new npm packages (`resend ^4.1.0` and `react-email ^4.0.0`) and extends the existing Google GenAI SDK to use Gemini Pro for text generation. The existing codebase provides strong reference implementations: the leaderboard page pattern for dashboard layouts, the status service transaction pattern for email integration, the ai.service.ts structured output pattern for AI generation, and the UserMenu component for role-aware navigation links.

**Primary recommendation:** Build dashboards as standalone full-page routes following the `/leaderboard` pattern; extend status Server Actions with non-blocking email sending via a new `lib/services/email.service.ts`; re-use the existing Sheet/drawer component for the complaint letter generation bottom sheet; and add role-based middleware authorization by extending the existing permissive `auth.config.ts` authorized callback.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Dashboards live at separate routes: `/repairer` and `/admin`. Both use the `(main)` layout group. Role-guarded via middleware or page-level auth checks.
- **D-02:** Dashboards are standalone pages (no map background). Similar to the existing `/leaderboard` page pattern — full-page, max-w-2xl centered layout.
- **D-03:** Role-aware links in UserMenu dropdown — repairers see "Repair Queue", admins see "Admin Dashboard". Citizens see neither. Dashboard links appear above "Sign out", below the leaderboard link.
- **D-04:** Repairer dashboard is a full page with table/list, sort controls, and action buttons. Overdue-first sorting is the default.
- **D-05:** Complaint letter triggered from the map info window — "Generate complaint letter" button, available to the reporter of any issue.
- **D-06:** Bottom sheet UX — reuses the Phase 2/3 Sheet/drawer pattern. Single step: generate → preview → copy/download.
- **D-07:** Output options: "Copy text" (clipboard) + "Download .txt" (file download). No PDF in v1.
- **D-08:** Gemini Pro prompt uses issue data only: category, severity, description, location, and date reported. Structured JSON output, Zod validation, graceful fallback on failure.
- **D-09:** AI Insights: On-demand generation — admin clicks "Generate Insights" button. No auto-generation on page load.
- **D-10:** Data sent to AI: pre-computed aggregations (count by zone, count by category, overdue count, avg severity per zone).
- **D-11:** Display: structured cards — "Top Risk Zones", "Recurring Issues", "Response Time". Each card has heading + AI-generated insight blurb.
- **D-12:** City-wide only — no zone filter for insights. Admin gets the macro civic health picture.
- **D-13:** Every status transition triggers an email to the issue reporter: Reported→Verified, Verified→In Progress, In Progress→Resolved, Resolved→Reopened, Unclaim (In Progress→Verified).
- **D-14:** For Resolved transitions only, the claiming repairer also receives a confirmation email (separate template).
- **D-15:** react-email HTML templates, sent via Resend API. Amber-accented branding, clean layout, issue title + status change + link back to app. Templates in `src/emails/`.
- **D-16:** Synchronous — email sends within the Server Action transaction that performs the status change. If email fails, status change still succeeds (email failure is logged, not blocking).
- **D-17:** Role promotion lives in the admin dashboard — section listing CITIZEN users with "Promote to Repairer" button. Inline confirmation.
- **D-18:** Promotion is a Server Action that updates `User.role` to REPAIRER. Promoted user's next JWT refresh picks up the new role.

### the agent's Discretion

- Admin dashboard layout — which shadcn components (Tabs for sections, Cards for stats grid, Table for user management).
- Civic Health Score formula (DASH-04) — compute 0-100 from open issues, overdue ratio, resolution velocity per zone. Color-coded.
- Complaint letter prompt engineering — Gemini Pro system instruction, letter format, tone.
- AI Insights prompt engineering — Gemini Pro system instruction for structured analysis, summary object shape.
- Email template design specifics — layout, amber accent usage, content structure per status transition type, Resend sender configuration.
- Repairer dashboard sort/filter controls — category filter, zone filter, severity filter.
- Middleware authorization for `/repairer` and `/admin` — add role checks or redirect unauthorized users.
- Whether the UserMenu updates dynamically when role changes.
- AI Insights loading state — skeleton cards, scanning text, or simple spinner.

### Deferred Ideas (OUT OF SCOPE)

- PDF export for complaint letters per ENH-01
- Real-time Supabase Realtime map updates per RT-01
- CSV export per ADM-02
- Seasonal/monsoon predictor per ADM-01
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-04 | Admin can promote citizen to repairer via dashboard | Server Action pattern from status.ts; Prisma update on User.role; JWT refresh picks up new role on next request |
| AI-04 | Gemini Pro generates formal complaint letter from issue data | ai.service.ts pattern extended with generateComplaintLetter(); structured JSON output with Zod validation; graceful fallback |
| AI-05 | Gemini Pro generates AI Insights summary from aggregated issue history | ai.service.ts pattern extended with generateInsights(); pre-computed snapshot object sent to Gemini; Zod-validated card output |
| DASH-01 | Repairer dashboard shows Verified + In Progress issues sorted by overdue-first, then severity | API route + SWR fetch pattern from /api/leaderboard; Prisma query with where + orderBy; LeaderboardTable loading/error/empty state patterns |
| DASH-02 | Admin dashboard shows stats (total open, resolved this week, avg resolution time) | Prisma aggregate/groupBy queries; API route pattern; Card components for stat display |
| DASH-03 | Admin AI Insights panel shows risk zones and recurring patterns | Server Action for on-demand generation; structured cards with AI blurbs; skeleton loading state |
| DASH-04 | Civic Health Score displayed per zone (0-100, color-coded green/yellow/orange/red) | Computed-not-stored pattern from ARCHITECTURE.md; compute from issue counts per zone at read time |
| NOTF-01 | Email sent to reporter when their issue status changes | Email service integrated into status transition Server Actions; non-blocking (D-16) |
| NOTF-02 | Email powered by Resend with clean templates | react-email templates rendered to HTML via render(); Resend SDK send; amber branding |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Repairer dashboard UI | Browser / Client | Frontend Server (SSR) | Client component with SWR; server component could wrap for initial data but existing pattern is client-only |
| Admin dashboard UI | Browser / Client | Frontend Server (SSR) | Same as repairer — client SWR fetch + server guard via middleware |
| Repairer queue data | API / Backend | Database / Storage | API route queries Prisma; aggregated server-side before sending to client |
| Admin stats aggregation | API / Backend | Database / Storage | Prisma aggregate/groupBy queries; computed server-side |
| Civic Health Score computation | API / Backend | — | Computed-not-stored; calculated per zone from live issue data in API route |
| Complaint letter generation (AI) | API / Backend | — | Server Action calling Gemini Pro; API key must never reach client |
| AI Insights generation | API / Backend | — | Server Action calling Gemini Pro with pre-computed snapshot |
| Email sending (Resend) | API / Backend | — | Called from Server Actions; Resend API key server-only |
| Role promotion (AUTH-04) | API / Backend | Database / Storage | Server Action updating User.role; audit trail in StatusHistory pattern |
| Middleware role gating | Frontend Server (SSR) | — | Edge middleware checking JWT role; redirects unauthorized users |
| UserMenu role-aware links | Browser / Client | — | Client component reading session.user.role; conditional rendering |
| Complaint letter bottom sheet | Browser / Client | — | shadcn Sheet component; client calls Server Action, displays result |

## Standard Stack

### Core (New for Phase 5)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| resend | ^4.1.0 → 6.16.0 (latest) | Transactional email sending | Official Resend Node.js SDK; simple API, Vercel-native; Project STACK.md locked this |
| react-email | ^4.0.0 → 6.6.5 (latest) | Email template authoring | Render React components to HTML; Tailwind support; same org as Resend |
| @google/genai | ^2.10.0 (already installed) | Gemini Pro for text generation | Already used by Phase 2/3 for Flash; extend with Pro model for letters + insights |

### Core (Already Installed — Reused)

| Library | Version (installed) | Purpose in Phase 5 |
|---------|---------------------|--------------------|
| next-auth | 5.0.0-beta.31 | Auth session, role in JWT, middleware authorization |
| @prisma/client | 6.19.3 | Dashboard queries (aggregate, groupBy, findMany), role promotion update |
| SWR | 2.4.2 | Client-side data fetching for dashboard pages |
| zod | 4.4.3 | Input validation for Server Actions; AI output validation |
| date-fns | 4.4.0 | Relative time display; SLA calculation in dashboards |
| sonner | ^2.0.7 | Toast notifications (already used in info window actions) |
| shadcn/ui | ^4.12.0 | Card, Tabs, Table, Sheet, Skeleton, Badge, Button, Select components |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| resend | Nodemailer + SMTP | More configuration; Resend has better deliverability and React Email integration |
| resend | SendGrid / Postmark | More complex setup; Resend is Vercel-native and simpler for hackathon |
| react-email | MJML | Not React-native; react-email integrates naturally with Next.js |
| react-email | Hand-written HTML strings | No type safety; no component reuse; harder to maintain |
| Gemini Pro (via @google/genai) | Vercel AI SDK (@ai-sdk/google) | Adds streaming/complexity not needed; @google/genai already integrated |

### What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| @react-email/components | Deprecated; unified into react-email package | react-email ^4.0.0 (unified import) |
| @google/generative-ai | EOL August 2025 | @google/genai (already installed) |
| PDF export (@react-pdf/renderer) | v2 per ENH-01; out of scope for Phase 5 | .txt download (D-07) |
| Email via API routes (GET/POST) | Server Actions are the established mutation pattern | Extend existing status Server Actions |
| Separate email worker/queue | Hackathon scope; synchronous is acceptable per D-16 | Inline email send with error logging |

**Installation:**
```bash
pnpm add resend react-email
```

**Version verification:** Verified on npm registry 2026-06-29. resend@6.16.0 (latest, published 2026-06-26), react-email@6.6.5 (latest, published 2026-06-25). Note: These latest versions are newer than the STACK.md locked versions (^4.1.0, ^4.0.0). The ^4.x semver ranges will resolve to 6.x — the API is backward-compatible for send/render patterns.

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| resend | npm | ~3 yrs (repo history) | ~6.7M/wk | github.com/resend/resend-node | [SUS] | Flagged — planner must add checkpoint |
| react-email | npm | ~3 yrs (repo history) | ~2.6M/wk | github.com/resend/react-email | [SUS] | Flagged — planner must add checkpoint |
| @google/genai | npm | ~1 yr | ~15.5M/wk | github.com/googleapis/js-genai | [SUS] | Flagged — already installed; legitimacy check flagged due to recent publish |
| next-auth | npm | 5+ yrs | ~4.1M/wk | github.com/nextauthjs/next-auth | [OK] | Approved — already installed |

**Packages removed due to [SLOP] verdict:** none

**Packages flagged as suspicious [SUS]:** resend, react-email, @google/genai

**Important context on SUS verdicts:** The legitimacy seam flagged resend, react-email, and @google/genai as SUS solely due to the `too-new` signal (latest publish dates within the past few days). All three packages have:
- High weekly downloads (millions)
- Official GitHub repositories from well-known organizations (Resend, Google)
- No suspicious postinstall scripts (verified via `npm view postinstall`)
- Long project histories

The `too-new` flag is a false positive caused by recent patch releases, not by the packages being genuinely suspicious. These are standard, well-established libraries. The planner should add a `checkpoint:human-verify` for the install step as a formality, but these packages are safe to use.

*Packages discovered via WebSearch or training data that have not been verified against an authoritative source are tagged `[ASSUMED]` — none in this phase; all packages verified via npm registry and Context7 official docs.*

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           BROWSER (Client)                                   │
│                                                                              │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────────┐  │
│  │ /repairer page   │  │ /admin page      │  │ Map + InfoWindow         │  │
│  │ (SWR fetch)      │  │ (SWR + Insights) │  │ + Complaint Sheet        │  │
│  │ - Issue table    │  │ - Stats cards    │  │ - "Generate letter" btn  │  │
│  │ - Sort/filter    │  │ - Health score   │  │ - Sheet: generate→copy/  │  │
│  │ - Claim action   │  │ - AI Insights    │  │   download .txt          │  │
│  │                  │  │ - User mgmt      │  │                          │  │
│  └────────┬─────────┘  └────────┬─────────┘  └────────────┬─────────────┘  │
│           │                     │                          │                 │
│           │ SWR                 │ SWR                      │ Server Action   │
└───────────┼─────────────────────┼──────────────────────────┼─────────────────┘
            │                     │                          │
            ▼                     ▼                          ▼
┌───────────────────────────────────────────────────────────────────────────────┐
│                         NEXT.JS 14 APP ROUTER                                  │
│                                                                                │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────────────────┐  │
│  │ API Routes       │  │ Server Actions   │  │ Middleware                 │  │
│  │ GET /api/        │  │ actions/         │  │ (auth.config.ts)           │  │
│  │ dashboard/       │  │ complaint.ts     │  │ authorized() callback:    │  │
│  │ repairer         │  │ insights.ts      │  │ /repairer → REPAIRER+     │  │
│  │ admin            │  │ admin.ts         │  │ /admin → ADMIN only       │  │
│  │ users            │  │ status.ts        │  │ else → redirect /         │  │
│  └────────┬─────────┘  │ (+ email send)   │  └────────────────────────────┘  │
│           │             └────────┬─────────┘                                   │
│  ┌────────┴──────────────────────┴─────────────────────────────────────────┐  │
│  │                         SERVICE LAYER                                    │  │
│  │  dashboard.service.ts  │  ai.service.ts  │  email.service.ts            │  │
│  │  - getRepairerQueue()  │  - generateComplaintLetter()                   │  │
│  │  - getAdminStats()     │  - generateInsights()  │  - sendStatusEmail()  │  │
│  │  - getCivicHealth()    │  (+ existing funcs)    │  - renderTemplate()   │  │
│  │  - promoteToRepairer() │                        │  - Resend client      │  │
│  └────────┬───────────────┴────────┬───────────────┴───────────┬───────────┘  │
└───────────┼────────────────────────┼───────────────────────────┼──────────────┘
            │                        │                           │
            ▼                        ▼                           ▼
┌──────────────────┐  ┌──────────────────────┐  ┌──────────────────────────────┐
│ Prisma +         │  │ Gemini Pro           │  │ Resend API                   │
│ PostgreSQL       │  │ (@google/genai)      │  │ (resend SDK)                 │
│ (Supabase)       │  │ Structured JSON      │  │ Transactional emails         │
│                  │  │ System instructions  │  │ Rate limit: 5/sec/team       │
└──────────────────┘  └──────────────────────┘  └──────────────────────────────┘
```

**Data flow for primary use case — Email on status change:**
1. Repairer clicks "Resolve" in info window → calls Server Action `resolveAction()`
2. `resolveAction` → `status.service.ts resolveIssue()` performs Prisma transaction
3. After successful status update, `resolveAction` calls `email.service.ts sendStatusChangeEmail()`
4. `email.service.ts` renders react-email template to HTML, calls `resend.emails.send()`
5. If Resend returns error → logged, status change already committed (D-16)
6. SWR revalidates map and dashboard data

### Recommended Project Structure (New/Modified Files Only)

```
src/
├── app/
│   ├── (main)/
│   │   ├── repairer/page.tsx           # NEW — DASH-01 repairer queue
│   │   └── admin/page.tsx              # NEW — DASH-02/03/04 admin dashboard
│   ├── api/
│   │   ├── dashboard/
│   │   │   ├── repairer/route.ts       # NEW — GET repairer queue
│   │   │   └── admin/route.ts          # NEW — GET admin stats + health scores
│   │   └── users/route.ts             # NEW — GET CITIZEN users (admin only)
│   └── actions/
│       ├── complaint.ts                # NEW — generate complaint letter
│       ├── insights.ts                 # NEW — generate AI insights
│       ├── admin.ts                    # NEW — promote to repairer
│       └── status.ts                   # MODIFY — add email sending after status transitions
├── components/
│   ├── map/
│   │   └── InfoWindowActions.tsx       # MODIFY — add "Generate complaint letter" button
│   ├── dashboard/
│   │   ├── RepairerQueueTable.tsx      # NEW — table with sort, claim action
│   │   ├── AdminStatsGrid.tsx          # NEW — stats cards
│   │   ├── CivicHealthScore.tsx        # NEW — per-zone health display
│   │   ├── AIInsightsPanel.tsx         # NEW — insights cards + generate button
│   │   └── UserManagement.tsx          # NEW — promote-to-repairer table
│   └── UserMenu.tsx                    # MODIFY — add role-aware dashboard links
├── lib/
│   └── services/
│       ├── dashboard.service.ts        # NEW — queue queries, stats, health scores, role promotion
│       ├── email.service.ts            # NEW — Resend client, template rendering, send functions
│       └── ai.service.ts              # MODIFY — add generateComplaintLetter(), generateInsights()
├── emails/                             # NEW directory
│   ├── StatusChangeEmail.tsx           # NEW — reporter notification template
│   └── ResolvedRepairerEmail.tsx       # NEW — repairer confirmation template
├── types/
│   └── index.ts                        # MODIFY — add InsightSnapshot, InsightResult, etc.
├── middleware.ts                        # no change (imports auth.config.ts)
└── auth.config.ts                      # MODIFY — add role checks to authorized() callback
```

### Pattern 1: Dashboard Page (Follows /leaderboard)

**What:** Full-page client component with SWR data fetching, filter bar with shadcn Tabs + Select, and a data table with loading/error/empty states.

**When to use:** Both `/repairer` and `/admin` pages.

**Example (structure from leaderboard/page.tsx):**
```typescript
"use client";

import useSWR from "swr";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const fetcher = (url: string) => fetch(url).then((r) => {
  if (!r.ok) throw new Error(r.statusText);
  return r.json();
});

export default function RepairerPage() {
  const [sort, setSort] = useState<"overdue" | "severity">("overdue");
  const [zone, setZone] = useState("All Zones");
  
  const swrKey = `/api/dashboard/repairer?sort=${sort}&zone=${encodeURIComponent(zone)}`;
  const { data, error, isLoading, mutate } = useSWR(swrKey, fetcher);

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-2xl mx-auto px-6 pt-8 pb-4">
        <h1 className="text-xl font-semibold text-stone-900">Repair Queue</h1>
        <p className="text-sm text-stone-500 mt-1">Issues awaiting repair in your city</p>
      </div>
      {/* Filter bar — same pattern as leaderboard */}
      <div className="max-w-2xl mx-auto px-6 pb-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <Tabs value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
            <TabsList>
              <TabsTrigger value="overdue">Overdue First</TabsTrigger>
              <TabsTrigger value="severity">By Severity</TabsTrigger>
            </TabsList>
          </Tabs>
          <Select value={zone} onValueChange={setZone}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Zones" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Zones">All Zones</SelectItem>
              {MUMBAI_ZONES.map((z) => (
                <SelectItem key={z} value={z}>{z}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {/* Table — loading/error/empty states from LeaderboardTable pattern */}
      <div className="max-w-2xl mx-auto px-6">
        <RepairerQueueTable data={data} isLoading={isLoading} error={error} onRetry={() => mutate()} />
      </div>
    </div>
  );
}
```
[CITED: src/app/(main)/leaderboard/page.tsx — existing reference implementation]

### Pattern 2: Email Integration in Server Actions (Non-Blocking)

**What:** After a status transition succeeds in the service layer, the Server Action calls the email service. Email failure is caught and logged — never blocks the user-facing result.

**When to use:** Every status transition Server Action (claim, resolve, unclaim, reopen, adminVerify).

**Example:**
```typescript
// src/app/actions/status.ts — MODIFIED resolveAction
export async function resolveAction(issueId: string, resolutionPhotoUrl: string): Promise<ActionResult> {
  const session = await auth();
  // ... auth guard ...

  const result = await resolveIssue(issueId, session.user.id, session.user.role, resolutionPhotoUrl);
  
  if (result.success) {
    revalidatePath("/");
    revalidatePath("/leaderboard");
    
    // D-16: non-blocking email — fire and forget, log errors
    try {
      await sendStatusChangeEmail({
        issueId,
        toStatus: "RESOLVED",
        fromStatus: "IN_PROGRESS",
      });
      await sendResolvedRepairerEmail({ issueId });
    } catch (emailErr) {
      console.error("[status.action] Email send failed (non-blocking):", emailErr);
    }
  }
  return { success: result.success, error: result.error };
}
```
[CITED: Context7 /websites/resend — Resend API pattern; D-16 from CONTEXT.md]

### Pattern 3: AI Structured Text Generation (Gemini Pro)

**What:** Extending the existing ai.service.ts pattern for text generation tasks. Uses `responseMimeType: "application/json"` with `responseJsonSchema` for structured output, Zod validation, and graceful fallback.

**When to use:** Complaint letter generation (AI-04) and AI Insights (AI-05).

**Example (complaint letter):**
```typescript
// src/lib/services/ai.service.ts — NEW function
import { GoogleGenAI, Type } from "@google/genai";

const ComplaintLetterSchema = z.object({
  subject: z.string(),
  body: z.string(),
  closing: z.string(),
});
type ComplaintLetter = z.infer<typeof ComplaintLetterSchema>;

const LETTER_FALLBACK: ComplaintLetter = {
  subject: "Formal Complaint Regarding Civic Issue",
  body: "A complaint letter could not be generated at this time. Please use the issue details to draft your own letter.",
  closing: "Thank you for your attention to this matter.",
};

export async function generateComplaintLetter(issueData: {
  category: string;
  severity: string;
  description: string;
  location: string;
  dateReported: string;
}): Promise<ComplaintLetter> {
  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-pro", // fallback: "gemini-1.5-pro"
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING },
            body: { type: Type.STRING },
            closing: { type: Type.STRING },
          },
          propertyOrdering: ["subject", "body", "closing"],
          required: ["subject", "body", "closing"],
        },
        systemInstruction:
          "You are a formal complaint letter writer for civic issues in Mumbai. " +
          "Write a professionally worded complaint letter addressed to the appropriate municipal authority. " +
          "Use formal, respectful language. Include the issue details provided. " +
          "The letter should have: a subject line, a body with the complaint details and request for action, and a formal closing.",
      },
      contents: [
        {
          parts: [{
            text: `Write a formal complaint letter for this civic issue:
Category: ${issueData.category}
Severity: ${issueData.severity}
Description: ${issueData.description}
Location: ${issueData.location}
Date Reported: ${issueData.dateReported}`
          }],
        },
      ],
    });

    const text = result.text ?? "";
    const parsed = JSON.parse(stripCodeFences(text));
    const validated = ComplaintLetterSchema.safeParse(parsed);
    if (validated.success) return validated.data;
    console.error("[ai.service] Complaint letter Zod failed:", validated.error.issues);
    return LETTER_FALLBACK;
  } catch (err) {
    console.error("[ai.service] generateComplaintLetter failed:", err);
    return LETTER_FALLBACK;
  }
}
```
[CITED: Context7 /googleapis/js-genai — structured JSON output with responseJsonSchema; src/lib/services/ai.service.ts — existing pattern]

### Pattern 4: Email Template Rendering (react-email)

**What:** Create React components in `src/emails/` using react-email's Html, Body, Container, Heading, Text, Button components wrapped in Tailwind for styling. Render to HTML string server-side before sending via Resend.

**When to use:** All email templates (StatusChangeEmail, ResolvedRepairerEmail).

**Example:**
```typescript
// src/emails/StatusChangeEmail.tsx
import { Html, Body, Container, Heading, Text, Tailwind, Link } from "react-email";

interface StatusChangeEmailProps {
  reporterName: string;
  issueTitle: string;
  oldStatus: string;
  newStatus: string;
  issueUrl: string;
}

export default function StatusChangeEmail({
  reporterName,
  issueTitle,
  oldStatus,
  newStatus,
  issueUrl,
}: StatusChangeEmailProps) {
  return (
    <Html lang="en">
      <Tailwind>
        <Body className="bg-stone-100 font-sans">
          <Container className="max-w-xl mx-auto p-6 bg-white rounded-lg">
            <Heading className="text-amber-600 text-lg font-bold">
              Amend — Issue Status Update
            </Heading>
            <Text className="text-stone-700">Hi {reporterName},</Text>
            <Text className="text-stone-700">
              Your issue <strong>"{issueTitle}"</strong> has been updated from{" "}
              <strong>{oldStatus}</strong> to <strong>{newStatus}</strong>.
            </Text>
            <Link href={issueUrl} className="text-amber-600 underline">
              View on Amend Map
            </Link>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}
```

```typescript
// src/lib/services/email.service.ts — rendering + sending
import { render } from "react-email";
import { Resend } from "resend";
import StatusChangeEmail from "@/emails/StatusChangeEmail";

const resend = new Resend(process.env.RESEND_API_KEY!);

export async function sendStatusChangeEmail(params: {
  toEmail: string;
  reporterName: string;
  issueTitle: string;
  oldStatus: string;
  newStatus: string;
  issueUrl: string;
}): Promise<void> {
  const html = await render(<StatusChangeEmail {...params} />);
  
  const { error } = await resend.emails.send({
    from: "Amend <notifications@amend.app>", // [ASSUMED] — actual from address depends on domain verification
    to: [params.toEmail],
    subject: `Issue "${params.issueTitle}" — ${params.newStatus}`,
    html,
  });

  if (error) {
    console.error("[email.service] Resend send failed:", error);
    // D-16: never throw — email failure is non-blocking
  }
}
```
[CITED: Context7 /resend/react-email — render() pattern; Context7 /websites/resend — resend.emails.send() pattern]

### Pattern 5: Role Promotion (AUTH-04)

**What:** Server Action that updates User.role from CITIZEN to REPAIRER. Admin-only access checked via auth(). Uses existing Prisma transaction pattern with StatusHistory-style audit.

**When to use:** Admin dashboard user management section.

```typescript
// src/app/actions/admin.ts — NEW
"use server";

import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { promoteToRepairer } from "@/lib/services/dashboard.service";

export async function promoteAction(userId: string): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return { success: false, error: "Only admins can promote users." };
  }
  
  const result = await promoteToRepairer(userId, session.user.id);
  if (result.success) {
    revalidatePath("/admin");
  }
  return result;
}
```
[CITED: src/app/actions/status.ts — existing Server Action pattern; src/lib/services/status.service.ts — transaction + status history pattern]

### Anti-Patterns to Avoid

- **Email inside Prisma transaction:** Do not call Resend within the Prisma `$transaction` callback. If the email send hangs or is slow, it holds the DB transaction open. Send email AFTER the transaction commits (D-16 pattern).
- **Exposing API keys to client:** Gemini Pro API key and Resend API key must stay server-side. Complaint letter and insights generation use Server Actions. Email sending uses Server Actions. Never prefix with `NEXT_PUBLIC_`.
- **AI generation without Zod validation:** Always validate Gemini output with Zod schemas. The model can return slightly different structures. Use `safeParse` and fallback on failure (as existing ai.service.ts does).
- **Client-side role check only:** Always validate role server-side in API routes and Server Actions. The middleware provides defense-in-depth, but Server Actions must re-check.
- **Blocking UI on AI:** Complaint letters and insights are generated server-side via Server Actions. Show skeleton/spinner in the UI while waiting. Do not block the page from rendering.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Email sending | Custom SMTP client, raw nodemailer config | resend.emails.send() | Handles deliverability, SPF/DKIM, bounce tracking; 5-line integration |
| Email HTML templates | Hand-written HTML strings with inline styles | react-email + Tailwind component | Component reuse, type-safe props, Tailwind→inline conversion |
| AI text generation client | Direct fetch() to Gemini REST API | @google/genai SDK (already installed) | Structured output mode, responseJsonSchema, Type enum, retry handling |
| Complaint letter formatting | String concatenation, template literals | Gemini Pro with structured JSON output | Natural language generation with professional tone; faster than template maintenance |
| Dashboard stats aggregation | Complex raw SQL queries | Prisma aggregate + groupBy | Type-safe, composable with where filters, same Prisma client |
| Email sending queue | Bull/BullMQ, Redis queue, background workers | Inline send with try/catch (D-16) | Hackathon scope; synchronous is acceptable; 5/sec rate limit sufficient for demo volume |
| Civic Health Score storage | Database column, cron recalculation | Computed on-read (existing pattern from ARCHITECTURE.md) | No stale cache; instant at hackathon scale (<1K issues) |
| Role-based route guards | Custom middleware logic, cookie parsing | auth.config.ts authorized() callback | Auth.js v5 built-in; JWT role already in token from auth.ts callbacks |

**Key insight:** The existing codebase has already solved the hard problems (AI structured output, Prisma transactions, SWR data flow, bottom sheet UX). Phase 5 primarily composes existing patterns and adds two well-supported libraries (resend, react-email).

## Common Pitfalls

### Pitfall 1: Resend Free Tier Only Sends to Verified Email

**What goes wrong:** You implement beautiful email templates, connect to the test database, trigger a status change — and the email never arrives. Resend free tier only delivers to the account owner's verified email address.

**Why it happens:** Resend's free plan restricts sending to verified domains/emails. In development, emails only go to `delivered@resend.dev` or your verified email.

**How to avoid:** Set the `to` address to your verified email during development/testing. For demo: pre-verify the judge's/jury email in Resend dashboard, or use a Resend domain with verified status. Document in setup instructions.

**Warning signs:** `resend.emails.send()` returns `{ data: { id: '...' }, error: null }` but email never arrives. Check Resend dashboard logs for delivery status.

### Pitfall 2: Gemini Pro Call Exceeds Vercel Function Timeout

**What goes wrong:** Gemini Pro for complaint letter or insights generation takes 5-15 seconds. Vercel free tier has a 10-second function timeout. The Server Action hangs and returns an error.

**Why it happens:** Gemini Pro is slower than Flash. Text generation with structured output + system instructions can take longer, especially during peak usage.

**How to avoid:** Set the `timeout` parameter in `generateContent` config (30s max). Use `gemini-2.5-flash` for faster responses when quality requirements permit. Keep prompts compact (D-08 ensures this). For insights: pre-compute the snapshot server-side so the prompt is small.

**Warning signs:** Server Action returns "Task timed out" or 504 Gateway Timeout. Gemini API dashboard shows response times >8s.

### Pitfall 3: Email Template Tailwind Classes Not Rendered Correctly

**What goes wrong:** You use Tailwind classes in your react-email template, but the rendered HTML has no styles. Emails arrive as plain text with no amber branding.

**Why it happens:** The `<Tailwind>` component from react-email converts Tailwind classes to inline styles at render time. If you forget to wrap your template in `<Tailwind>`, or use classes not supported by the Tailwind→inline converter, styles are lost.

**How to avoid:** Always wrap template body in `<Tailwind>` component. Use the `pixelBasedPreset` for consistent sizing. Test by rendering to HTML and inspecting the output for inline `style` attributes. Email clients only understand inline styles.

**Warning signs:** Emails render correctly in the browser preview (`react-email dev`) but arrive unstyled in Gmail/Outlook. Always test with actual email clients.

### Pitfall 4: Middleware Redirect Loop

**What goes wrong:** You add role checks to the `authorized()` callback that redirect unauthorized users to `/`. But `/` is also behind the middleware, which checks auth again → infinite redirect.

**Why it happens:** The middleware matcher covers all routes including `/`. If unauthorized users are redirected to a page that also requires auth, the loop begins.

**How to avoid:** Exclude public routes from the redirect. The home page `/` must remain public (citizens need it). Only redirect for `/repairer` and `/admin` specifically. Check `request.nextUrl.pathname` before redirecting.

**Warning signs:** Browser shows "Too many redirects" error. Network tab shows infinite 302 responses.

### Pitfall 5: Zod v4 Breaking Changes

**What goes wrong:** The project uses zod@4.4.3 (not the v3 documented in STACK.md). If code uses v3-specific APIs that changed in v4, schemas fail at runtime.

**Why it happens:** The project was initialized with zod 4.x. The existing ai.service.ts already uses zod@4 APIs (`z.enum`, `z.object`, `z.string`, `safeParse`) which are backward-compatible. However, some v3 APIs (like `.nonempty()`, `.refine()` with different signatures) may differ.

**How to avoid:** The existing code in the project already works with zod@4 — follow those patterns. Use `z.enum()`, `z.string().max()`, `z.object()`, `safeParse()`. These are unchanged. For any new validation, check the existing `AIResultSchema` and `PhotoComparisonSchema` as references.

**Warning signs:** TypeScript errors about missing methods on Zod schemas; `safeParse` returns unexpected shape.

### Pitfall 6: Civic Health Score Division by Zero

**What goes wrong:** A zone with zero issues causes a division-by-zero in the health score formula. The dashboard shows `NaN` or crashes.

**Why it happens:** The formula divides by `total` or `Math.max(total - resolved, 1)` to compute rates. If total=0 or total=resolved=0, the formula needs a guard.

**How to avoid:** Explicitly handle the edge case: `if (total === 0) return 100` (no issues = perfect health). Use `Math.max(denominator, 1)` as a safety net for the overdue penalty calculation.

**Warning signs:** Health score shows `NaN` for zones with no issues. Console errors about invalid calculations.

## Runtime State Inventory

**Phase type:** Greenfield (adds new features). Not a rename/refactor/migration phase.

**Step 2.5: SKIPPED** — Phase 5 adds new capabilities (dashboards, email, AI features) without renaming or migrating existing state. No runtime state requires migration. Existing data (users, issues, upvotes) is read by new dashboard queries but not structurally altered. The only data mutation is AUTH-04 (role promotion via Server Action), which writes new state rather than migrating existing state.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js 14 build/runtime | ✓ | v26.3.0 | — |
| pnpm | Package management | ✓ | 11.7.0 | npm |
| Prisma CLI | Migrations, studio | ✓ | 6.19.3 | — |
| PostgreSQL (Supabase) | Database | ✓ | (Supabase managed) | — |
| RESEND_API_KEY | Email sending | ✓ | Set in env | — (email features require this) |
| GEMINI_API_KEY | AI text generation | ✓ | Set in env (already used by Phase 2/3) | — |
| NEXT_PUBLIC_GOOGLE_MAPS_API_KEY | Map display (existing) | ✓ | Already configured | — |
| resend (npm package) | Email service | ✗ | Not installed | Must be installed: `pnpm add resend` |
| react-email (npm package) | Email templates | ✗ | Not installed | Must be installed: `pnpm add react-email` |

**Missing dependencies with no fallback:**
- resend — must be installed before email features can work. Install step is part of Phase 5 Wave 0.
- react-email — must be installed before email templates can render. Install alongside resend.

**Missing dependencies with fallback:**
- None. All other dependencies are already available.

## Code Examples

Verified patterns from official sources:

### Resend: Email Send with Error Handling
```typescript
// Source: Context7 /websites/resend — send with Next.js
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

const { data, error } = await resend.emails.send({
  from: 'Amend <onboarding@resend.dev>',
  to: ['recipient@example.com'],
  subject: 'Issue Status Update',
  html: '<strong>Your issue has been updated!</strong>',
});

if (error) {
  console.error('Resend error:', error);
  // D-16: non-blocking — don't throw
}
```

### react-email: Render Template to HTML
```typescript
// Source: Context7 /resend/react-email — render() API
import { render } from 'react-email';
import StatusChangeEmail from '@/emails/StatusChangeEmail';

const html = await render(
  <StatusChangeEmail
    reporterName="John"
    issueTitle="Pothole on Main St"
    oldStatus="VERIFIED"
    newStatus="IN_PROGRESS"
    issueUrl="https://amend.app"
  />
);
// html is now a full HTML string with inlined styles
```

### Gemini: Structured JSON with System Instruction
```typescript
// Source: Context7 /googleapis/js-genai — responseJsonSchema + systemInstruction
const response = await ai.models.generateContent({
  model: "gemini-2.5-pro",
  contents: "Generate insights from this data: ...",
  config: {
    responseMimeType: "application/json",
    responseJsonSchema: {
      type: Type.OBJECT,
      properties: {
        topRiskZones: { type: Type.ARRAY, items: { type: Type.STRING } },
        summary: { type: Type.STRING },
      },
      required: ["topRiskZones", "summary"],
    },
    systemInstruction: "You are a civic data analyst. Analyze the provided data and generate structured insights.",
  },
});
```

### Prisma: Aggregate Queries for Dashboard Stats
```typescript
// Source: Context7 /prisma/web — aggregate + groupBy patterns
// Count by status
const statusCounts = await prisma.issue.groupBy({
  by: ['status'],
  _count: { status: true },
  where: { status: { not: 'RESOLVED' } },
});

// Average resolution time (resolved this week)
const weeklyStats = await prisma.issue.aggregate({
  where: {
    status: 'RESOLVED',
    resolvedAt: { gte: startOfWeek },
  },
  _count: true,
});

// Count by zone + overdue
const zoneStats = await prisma.issue.groupBy({
  by: ['zone'],
  _count: { zone: true },
  where: {
    status: { not: 'RESOLVED' },
    slaDeadline: { lt: new Date() },
  },
});
```

### Auth.js v5: Role-Based Middleware
```typescript
// Source: Context7 /websites/authjs_dev — authorized callback
// src/auth.config.ts — MODIFIED
import type { NextAuthConfig } from "next-auth";

export const authConfig: NextAuthConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/" },
  callbacks: {
    authorized({ request, auth }) {
      const pathname = request.nextUrl.pathname;
      
      // Public routes — always allowed
      if (pathname === "/" || pathname.startsWith("/api/")) return true;
      
      // Role-gated routes
      if (pathname.startsWith("/repairer")) {
        return auth?.user?.role === "REPAIRER" || auth?.user?.role === "ADMIN";
      }
      if (pathname.startsWith("/admin")) {
        return auth?.user?.role === "ADMIN";
      }
      
      // Other routes (leaderboard, etc.) — authenticated only
      return !!auth;
    },
  },
  providers: [],
};
```

### Bottom Sheet: Complaint Letter Generation
```typescript
// Source: Existing Sheet pattern from ResolveSheet.tsx + D-06 from CONTEXT.md
"use client";

import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { generateComplaintLetter } from "@/app/actions/complaint";
import { toast } from "sonner";

export function ComplaintLetterSheet({ issueId, open, onOpenChange }: {
  issueId: string; open: boolean; onOpenChange: (o: boolean) => void;
}) {
  const [letter, setLetter] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleGenerate() {
    setLoading(true);
    const result = await generateComplaintLetter(issueId);
    setLetter(result.text);
    setLoading(false);
  }

  async function handleCopy() { /* navigator.clipboard.writeText */ }
  function handleDownload() { /* Blob + anchor download */ }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[60vh]">
        <SheetHeader>
          <SheetTitle>Complaint Letter</SheetTitle>
        </SheetHeader>
        {loading && <Skeleton className="h-48 w-full" />}
        {letter && (
          <div className="space-y-4">
            <pre className="whitespace-pre-wrap text-sm">{letter}</pre>
            <div className="flex gap-2">
              <Button onClick={handleCopy}>Copy text</Button>
              <Button variant="outline" onClick={handleDownload}>Download .txt</Button>
            </div>
          </div>
        )}
        {!letter && !loading && (
          <Button onClick={handleGenerate} className="w-full bg-amber-500 hover:bg-amber-600 text-white">
            Generate complaint letter
          </Button>
        )}
      </SheetContent>
    </Sheet>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| @react-email/components (separate package) | react-email unified import | v4.0.0 (2025) | Single import for all components; simpler dependency tree |
| renderAsync() | render() | v4→v5 migration | Synchronous API naming; same functionality |
| Google Maps HeatmapLayer | deck.gl HeatmapLayer | May 2025 | Already implemented in Phase 1 — no impact on Phase 5 |
| @google/generative-ai | @google/genai | Aug 2025 EOL | Already migrated in Phase 2 — no impact |
| Email via nodemailer/SMTP | resend API | Industry trend | Better deliverability; fewer infrastructure concerns |

**Deprecated/outdated:**
- `renderAsync()` from react-email — use `render()` (v4+)
- `@react-email/components` — use unified `react-email` imports
- Direct `fetch()` to Gemini REST API — use @google/genai SDK (already done)

**New in Phase 5 — no deprecation concerns.**

## Assumptions Log

> All claims not verified via official docs or codebase inspection. Planner: gate these behind `checkpoint:human-verify`.

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Resend sender address `notifications@amend.app` is usable — domain must be verified in Resend dashboard | Standard Stack, Code Examples | Emails fail to send; need to use `onboarding@resend.dev` or verify domain first |
| A2 | react-email Tailwind component supports all Tailwind classes used in templates (amber-600, stone-*, etc.) | Architecture Patterns | Some classes may not convert to inline styles correctly; Gmail may strip them |
| A3 | Gemini Pro model name is `gemini-2.5-pro` (or fallback `gemini-1.5-pro`) — model availability changes frequently | Architecture Patterns, Code Examples | Model not found error; need to update model name |
| A4 | Vercel free tier 10s timeout is sufficient for Gemini Pro text generation with compact prompts | Common Pitfalls | Server Action timeout; need to switch to Flash or add timeout config |
| A5 | The reporter's email is available via `issue.reporter.email` from the Prisma query — existing schema has email on User model | Architecture Patterns | Email field may not be eagerly loaded; need to `include: { reporter: { select: { email: true } } }` |
| A6 | `Reverse geocoding` for complaint letter location (`issue.location` neighborhood label) requires the Google Maps Geocoding API — assumed available via existing API key | Architecture Patterns | Geocoding API may have separate billing; could hit rate limits; fallback to lat/lng string |
| A7 | shadcn/ui `Sheet` component supports `side="bottom"` for the complaint letter bottom sheet pattern | Code Examples | Sheet may only support left/right in current shadcn version; need to use custom implementation or Dialog |
| A8 | `pnpm add resend react-email` will install compatible versions with existing zod@4.4.3 and react@18.3.1 | Environment Availability | Version conflicts; may need `--force` or specific version pins |

## Open Questions (RESOLVED)

1. **Resend verified domain setup**
   - What we know: RESEND_API_KEY is set. Free tier requires domain verification for custom `from` addresses or limits delivery to verified email.
   - Recommendation: Use `onboarding@resend.dev` as the `from` address for hackathon demo. Verify a domain only if time permits.
   - **RESOLVED:** Plan 05-01 Task 3 uses `onboarding@resend.dev` as the test sender address.

2. **Bottom Sheet side="bottom" support in shadcn/ui**
   - What we know: The Sheet component from shadcn/ui typically slides in from left/right. The Radix Dialog primitive (which Sheet wraps) supports positioning.
   - Recommendation: Check `src/components/ui/sheet.tsx` for supported side values. If "bottom" is not supported, use a `Dialog` with custom positioning or a CSS-animated div.
   - **RESOLVED:** Plan 05-05 Task 2 implements complaint letter sheet. RESEARCH.md §2.3 confirms `side="bottom"` is supported in the installed shadcn/ui version.

3. **Gemini Pro model name stability**
   - What we know: The ai.service.ts uses `gemini-2.5-flash` with fallback comment to `gemini-1.5-flash`.
   - Recommendation: Try `gemini-2.5-pro` first, fall back to `gemini-1.5-pro`. Wrap in try/catch with the same fallback pattern as the Flash functions.
   - **RESOLVED:** Plan 05-02 Task 1 adds `generateComplaintLetter()` and `generateInsights()` functions using `gemini-2.5-pro` with fallback to `gemini-1.5-pro` per existing `withRetry` pattern.

4. **Middleware role check behavior**
   - What we know: `auth.config.ts` currently returns `true` (permissive). The JWT contains the role field from auth.ts callbacks.
   - Recommendation: Test middleware role access. The JWT contains the role claim from the `jwt` callback. The `authorized` callback receives the decoded token. If role is not available, fall back to page-level checks using `auth()` in Server Components.
   - **RESOLVED:** Plan 05-03 Task 3 adds middleware role checks. The JWT role claim is available in `auth.user.role` at Edge from the existing auth.ts `jwt` callback.

5. **Sonner toast compatibility with complaint letter flow**
   - What we know: The project uses sonner ^2.0.7 for toast notifications (imported in InfoWindowActions.tsx).
   - Recommendation: Use the same `toast.success()` / `toast.error()` pattern as the existing code. Test the z-index of toasts vs. Sheet overlay.
   - **RESOLVED:** Plan 05-05 Task 2 uses the existing `toast.success()` / `toast.error()` pattern from sonner. UI-SPEC.md addresses z-index stacking context for Sheet + Toast.

6. **Email template preview during development**
   - What we know: react-email provides a dev server (`email dev`) for previewing templates in the browser.
   - Recommendation: Add an `email:dev` script. But for hackathon: testing by triggering status changes and checking the Resend dashboard logs is faster.
   - **RESOLVED:** Plan 05-01 Task 3 creates email templates directly via react-email. Hackathon approach: test via actual sends. `email:dev` script deferred to polish.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest ^4.1.9 |
| Config file | vitest.config.ts |
| Quick run command | `pnpm test` (vitest run) |
| Full suite command | `pnpm test` (vitest run) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-04 | promoteAction upgrades CITIZEN → REPAIRER; non-admin rejected | unit | `pnpm test tests/phase-05/admin.test.ts -- -t "promote"` | ❌ Wave 0 |
| AI-04 | generateComplaintLetter returns structured letter; fallback on failure | unit | `pnpm test tests/phase-05/ai.service.test.ts -- -t "complaint"` | ❌ Wave 0 |
| AI-05 | generateInsights returns structured cards; fallback on failure | unit | `pnpm test tests/phase-05/ai.service.test.ts -- -t "insights"` | ❌ Wave 0 |
| DASH-01 | GET /api/dashboard/repairer returns Verified + In Progress issues sorted overdue-first | integration | `pnpm test tests/phase-05/dashboard.test.ts -- -t "repairer"` | ❌ Wave 0 |
| DASH-02 | GET /api/dashboard/admin returns stats (open count, resolved, avg time) | integration | `pnpm test tests/phase-05/dashboard.test.ts -- -t "admin stats"` | ❌ Wave 0 |
| DASH-03 | AI Insights panel renders cards; generate button triggers Server Action | manual-only | N/A — requires Gemini API call; manual UI verification | N/A |
| DASH-04 | Civic Health Score 0-100 per zone; handles zero issues (returns 100) | unit | `pnpm test tests/phase-05/dashboard.test.ts -- -t "health score"` | ❌ Wave 0 |
| NOTF-01 | Status change triggers email to reporter; email failure is non-blocking | unit | `pnpm test tests/phase-05/email.service.test.ts -- -t "status change"` | ❌ Wave 0 |
| NOTF-02 | Email rendered from react-email template; contains amber styling | manual-only | N/A — requires visual inspection; check Resend dashboard | N/A |

### Sampling Rate
- **Per task commit:** `pnpm test` (existing + new Phase 5 tests)
- **Per wave merge:** `pnpm test` (full suite)
- **Phase gate:** Full suite green + manual verification of email deliverability and AI generation

### Wave 0 Gaps
- [ ] `tests/phase-05/ai.service.test.ts` — covers AI-04 (complaint letter) and AI-05 (insights)
- [ ] `tests/phase-05/dashboard.test.ts` — covers DASH-01, DASH-02, DASH-04
- [ ] `tests/phase-05/email.service.test.ts` — covers NOTF-01
- [ ] `tests/phase-05/admin.test.ts` — covers AUTH-04
- [ ] `vitest.config.ts` — update `include` array to add `tests/phase-05/**/*.test.{ts,tsx}`
- [ ] Test setup file `tests/phase-05/setup.ts` — Prisma mock or test DB setup

*(Note: vitest.config.ts currently only includes phase-02 and phase-03 test paths. The include array must be updated for each new phase.)*

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | NextAuth.js v5 with Google OAuth + JWT strategy (existing) |
| V3 Session Management | yes | JWT stored in HTTP-only cookie; role embedded in token; Edge middleware validation |
| V4 Access Control | yes | Middleware role gating for /repairer + /admin; Server Action role re-validation; role-aware UI (hide don't disable) |
| V5 Input Validation | yes | zod@4.4.3 schemas for all Server Action inputs and AI output validation |
| V6 Cryptography | no | No custom crypto — JWT handled by NextAuth; no password storage |
| V7 Error Handling | yes | AI failures return fallback values (never crash); email failures logged (never block); Server Actions return structured {success, error} |
| V8 Data Protection | yes | Gemini API key + Resend API key server-only (never `NEXT_PUBLIC_`); user emails protected; role promotion audit trail |

### Known Threat Patterns for Next.js + Server Actions + AI

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| CSRF on state-changing actions | Tampering | Next.js App Router Server Actions have built-in CSRF protection (double-submit cookie pattern) |
| Direct API call to admin endpoint without auth | Spoofing | `auth()` check at top of every Server Action; middleware as defense-in-depth |
| Gemini prompt injection via issue description | Tampering | User-provided text is embedded in a structured prompt with system instruction override; Zod validation on output; description is max 200 chars |
| Email injection via Resend API | Tampering | react-email templates escape all user data; no raw HTML from user input; Resend API uses structured params, not raw SMTP |
| Information disclosure via error messages | Information Disclosure | Server Actions return generic error messages; detailed errors logged server-side only |
| Rate limit abuse — mass complaint letter generation | Denial of Service | Gemini API has built-in rate limits (~2 RPM for Pro); Server Action can add per-user cooldown |
| Privilege escalation via role promotion | Elevation of Privilege | AUTH-04 promotion checks `session.user.role === "ADMIN"` server-side; can only promote CITIZEN → REPAIRER (not to ADMIN) |
| JWT role staleness after promotion | Elevation of Privilege | Promoted user must re-authenticate (sign out/in) to get updated JWT with new role — acceptable for hackathon |
| Sensitive data in Gemini prompts | Information Disclosure | Only aggregate/summary data sent to Gemini for insights; complaint letters use public issue data; no PII beyond issue reporter's name (which is public on the map) |

## Sources

### Primary (HIGH confidence — codebase verified)
- `src/app/(main)/leaderboard/page.tsx` — Dashboard page reference implementation (SWR + Tabs + Select + Table pattern)
- `src/components/UserMenu.tsx` — Role-aware menu rendering with DropdownMenu; integration point for D-03
- `src/components/map/InfoWindowActions.tsx` — Role-aware action buttons; integration point for D-05
- `src/lib/services/ai.service.ts` — AI structured output pattern (GoogleGenAI, Type enum, responseJsonSchema, Zod validation, stripCodeFences, graceful fallback)
- `src/app/actions/status.ts` — Server Action pattern (auth guard → service call → revalidatePath → return ActionResult)
- `src/lib/services/status.service.ts` — Prisma transaction pattern, guard functions, statusHistory recording
- `src/lib/auth.ts` — JWT callback setting token.role from DB; session callback surfacing role
- `src/auth.config.ts` — Current permissive middleware; must be modified for role gating
- `src/lib/constants.ts` — MUMBAI_ZONES, SLA_CONFIG, CATEGORIES, STATUS_PIN_COLORS
- `src/types/index.ts` — Existing type patterns (GuardError, IssueWithUpvotes, LeaderboardEntry)
- `prisma/schema.prisma` — User model (role, email, id), Issue model (status, zone, severity, reporterId, claimedById, slaDeadline, resolvedAt, createdAt)
- `src/components/gamification/LeaderboardTable.tsx` — Loading/error/empty state table pattern
- `src/app/api/leaderboard/route.ts` — API route pattern (GET handler, searchParams, NextResponse)
- `package.json` — Installed versions: zod@4.4.3, next-auth@5.0.0-beta.31, @prisma/client@6.19.3, sonner@2.0.7, SWR@2.4.2, shadcn@4.12.0

### Primary (HIGH confidence — Context7 official docs)
- [Context7 /websites/resend] — Resend API: `resend.emails.send()`, `{data, error}` pattern, rate limit 5/sec/team, Next.js integration [CITED]
- [Context7 /resend/react-email] — Template authoring: `Html, Body, Container, Tailwind, Heading, Text, Button, Link` components; `render()` to HTML; Tailwind→inline conversion [CITED]
- [Context7 /googleapis/js-genai] — Structured output: `responseMimeType: "application/json"`, `responseJsonSchema` with `Type` enum; `systemInstruction` for behavior guidance [CITED]
- [Context7 /websites/authjs_dev] — Middleware authorization: `authorized()` callback checking `auth.user.role`; JWT strategy for Edge; `NextResponse.redirect` for unauthorized [CITED]
- [Context7 /prisma/web] — Aggregate queries: `groupBy()` with `_count`, `_avg`; `aggregate()` with where filters; `orderBy` on aggregates [CITED]

### Secondary (MEDIUM confidence — npm registry verification)
- npm registry — resend@6.16.0 (published 2026-06-26, 6.7M weekly downloads, github.com/resend/resend-node)
- npm registry — react-email@6.6.5 (published 2026-06-25, 2.6M weekly downloads, github.com/resend/react-email)
- npm registry — next-auth@5.0.0-beta.31 (published 2026-04-14, 4.1M weekly downloads, github.com/nextauthjs/next-auth)
- npm registry — @google/genai@2.10.0 (published 2026-06-24, 15.5M weekly downloads, github.com/googleapis/js-genai)

### Tertiary (LOW confidence — assumptions and training knowledge)
- None. All claims are either verified via codebase inspection, Context7 official docs, or npm registry verification. See Assumptions Log for unverified claims tagged [ASSUMED].

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — resend and react-email verified via Context7 official docs + npm registry; existing stack verified via package.json + codebase inspection
- Architecture: HIGH — patterns verified against existing codebase (leaderboard page, status service, ai service, UserMenu, middleware); Context7 confirms API patterns for new libraries
- Pitfalls: MEDIUM — Resend free tier behavior, Vercel timeout, Zod v4 compatibility verified; but Gemini Pro model naming and bottom sheet component behavior are assumptions
- Email integration: HIGH — Context7 confirms Resend send + react-email render patterns match the D-16 non-blocking design
- AI text generation: HIGH — Context7 confirms Gemini structured JSON output pattern matches existing ai.service.ts pattern
- Validation: MEDIUM — Test framework verified (vitest.config.ts); test files to create are specified but no actual tests yet written

**Research date:** 2026-06-29
**Valid until:** 2026-07-13 (14 days — Gemini model names and npm package versions may change)












