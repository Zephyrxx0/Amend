# Phase 5: Dashboards + AI Features - Context

**Gathered:** 2026-06-29
**Status:** Ready for planning

## Phase Boundary

Phase 5 adds four capabilities on top of the existing map + verification + gamification system: (1) role-specific dashboards for repairers and admins at separate routes `/repairer` and `/admin`, (2) AI-powered complaint letter generation triggered from the map info window, (3) on-demand AI Insights in the admin dashboard, and (4) Resend-powered email notifications on every status change. The map remains the home page; dashboards are standalone pages accessed via role-aware links in the UserMenu.

## Implementation Decisions

### Dashboard Architecture & Navigation

- **D-01:** Dashboards live at separate routes: `/repairer` and `/admin`. Both use the `(main)` layout group. Clean separation, role-guarded via middleware or page-level auth checks.
- **D-02:** Dashboards are standalone pages (no map background). Similar to the existing `/leaderboard` page pattern — full-page, max-w-2xl centered layout. The map is one tap/back away.
- **D-03:** Role-aware links in UserMenu dropdown — repairers see "Repair Queue", admins see "Admin Dashboard". Citizens see neither of these. Existing items (name, role chip, XP, badges, "View Leaderboard", "Sign out") remain unchanged. Dashboard links appear above "Sign out", below the leaderboard link.
- **D-04:** Repairer dashboard is a full page with table/list, sort controls, and action buttons. Matches the leaderboard page pattern (header + filter bar + data table). Overdue-first sorting is the default.

### Complaint Letter Generation Flow

- **D-05:** Triggered from the map info window — "Generate complaint letter" button, available to the reporter of any issue. The button appears in the info window alongside existing actions (upvote, claim, etc.) for the reporter role.
- **D-06:** Bottom sheet UX — reuses the Phase 2/3 Sheet/drawer pattern. Tap button → sheet slides up → AI generates in sheet (with scanning/skeleton loading) → preview + copy/download buttons. The sheet is simpler than the report/resolve flows (single step, no progress dots).
- **D-07:** Output options: "Copy text" (clipboard) + "Download .txt" (triggers file download). No PDF in v1 (ENH-01 is v2). Both buttons appear after generation completes.
- **D-08:** Gemini Pro prompt uses issue data only: category, severity, description, location (reverse-geocoded neighborhood label), and date reported. Keeps the prompt compact for fast generation. Follows existing AI patterns: structured JSON output, Zod validation, graceful fallback on failure (FALLBACK text instead of unparseable result).

### AI Insights Panel

- **D-09:** On-demand generation — admin clicks a "Generate Insights" button in the admin dashboard. Analysis runs via Gemini Pro, results display in the panel. No auto-generation on page load — admin controls when to spend the API call.
- **D-10:** Data sent to AI: current snapshot of open issues (count by zone, count by category, overdue count, avg severity per zone). Pre-computed aggregations, not raw issue rows — the service layer prepares a summary object before prompting Gemini.
- **D-11:** Display: structured cards with AI-generated summaries. Card layout: "Top Risk Zones" (ranked list with overdue count and severity), "Recurring Issues" (category breakdown with counts), "Response Time" (avg resolution time). Each card has a heading + a 2-3 sentence AI-generated insight blurb.
- **D-12:** City-wide only — no zone filter for insights. Admin gets the macro civic health picture.

### Email Notifications

- **D-13:** Every status transition triggers an email to the issue reporter: Reported→Verified, Verified→In Progress, In Progress→Resolved, and Resolved→Reopened (per ADR-0002). Unclaim (In Progress→Verified) also triggers — it's a status regression the reporter should know about.
- **D-14:** For Resolved transitions only, the claiming repairer also receives a confirmation email (separate template). Reporter gets "Your issue was resolved", repairer gets "Issue resolved — thank you".
- **D-15:** react-email HTML templates, sent via Resend API. Amber-accented branding, clean layout, issue title + status change + link back to the app (map view). Templates authored in `src/emails/` directory using react-email ^4.0.0 patterns.
- **D-16:** Synchronous — email sends within the Server Action transaction that performs the status change. If the email fails (Resend API error), the status change still succeeds (email failure is logged, not blocking). The action completes and the user gets normal SWR revalidation.

### Admin Role Promotion (AUTH-04)

- **D-17:** Role promotion lives in the admin dashboard — a section listing all users with CITIZEN role, with a "Promote to Repairer" button per user. Inline action with confirmation: "Promote [name] to Repairer?" → Confirm/Cancel.
- **D-18:** Promotion is a Server Action that updates `User.role` to REPAIRER. Audit trail via StatusHistory pattern (or simple metadata). The promoted user's next JWT refresh picks up the new role — no forced session invalidation needed.

### the agent's Discretion

- Admin dashboard layout — which shadcn components (Tabs for sections, Cards for stats grid, Table for user management).
- Civic Health Score formula (DASH-04) — compute 0-100 from open issues, overdue ratio, resolution velocity per zone. Color-coded per REQUIREMENTS.md (green/yellow/orange/red thresholds).
- Complaint letter prompt engineering — Gemini Pro system instruction, letter format (formal salutation, body, closing), tone.
- AI Insights prompt engineering — Gemini Pro system instruction for structured analysis, the summary object shape sent to the model.
- Email template design specifics — layout, amber accent usage, content structure per status transition type, Resend sender configuration.
- Repairer dashboard sort/filter controls — whether to add category filter, zone filter, or severity filter beyond the default overdue-first + severity sort.
- Middleware authorization for `/repairer` and `/admin` — currently permissive (all routes open). Add role checks or redirect unauthorized users.
- Whether the UserMenu updates dynamically when role changes (JWT refresh on next request vs. forced revalidation).
- AI Insights loading state — skeleton cards, scanning text, or simple spinner while Gemini generates.

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project intent & design
- `.planning/PROJECT.md` — Core value (heatmap), constraints (hackathon ~5 days), key decisions (Role-based dashboards, Civic Health Score computed, Gemini Flash for vision / Pro for text), out of scope
- `PRODUCT.md` — Brand personality ("easy, convenient, minimal"), anti-references, design principles
- `DESIGN.md` — "Committed" color rule (amber), "Choreographed" motion, flat layouts
- `CONTEXT.md` — Ubiquitous language: Issue, Report, Upvote, Claim, Resolve, Citizen, Repairer, Admin, Dashboard, Civic Health Score, Insight, Complaint Letter

### Architecture Decision Records (locked)
- `docs/adr/0001-claim-resolve-lifecycle.md` — **ADR-0001**: Mandatory Claim + AI-verified Resolve. Status transitions that trigger emails are defined by this ADR.
- `docs/adr/0002-reopen-resolved-issues.md` — **ADR-0002**: Reopen → Verified. Reopen triggers email notification per D-13.

### Prior phases (carries forward)
- `.planning/phases/01-foundation-map-core/01-CONTEXT.md` — D-01 through D-22 locking auth surface, roles (CITIZEN/REPAIRER/ADMIN), demo city (Mumbai), 6 categories, heatmap color (amber), filter chips, WebGL2 fallback, JWT session strategy, inline auth button morph. All D-xx decisions remain active constraints.
- `.planning/phases/02-ai-issue-reporting/02-CONTEXT.md` — D-01 through D-22 locking bottom sheet pattern, AI advisory (never gate), SWR+Server Actions, service layer in `lib/services/`, severity scale (1-3), amber committed color. The bottom sheet pattern is reused for complaint letter generation (D-06).
- `.planning/phases/03-verification-status-lifecycle/03-CONTEXT.md` — D-01 through D-13 locking upvote interaction, geolocation accuracy checks, claim/resolve flow, AI verify (advisory), status guards, reopen behavior. Status transitions that trigger emails are defined here.
- `.planning/phases/04-sla-gamification/04-CONTEXT.md` — D-01 through D-15 locking SLA config, overdue display, XP model, badges, leaderboard. The leaderboard page pattern informs dashboard design. The UserMenu with XP/badges is the integration point for new dashboard links. MUMBAI_ZONES constant used for zone data.

### Research
- `.planning/research/STACK.md` — Locked tech stack: Next.js 14.2.25, Prisma 6, @google/genai ^2.10.0 (Gemini Pro for AI-04/AI-05), resend ^4.1.0, react-email ^4.0.0, Zod, shadcn/ui, date-fns ^4.1.0
- `.planning/research/ARCHITECTURE.md` — Service layer pattern, SWR reads + Server Action writes, computed-not-stored (Civic Health Score), API route pattern for `/api/leaderboard` (replicates for `/api/insights`)
- `.planning/research/PITFALLS.md` — Pitfall #6 (Gemini structured output — Zod validation + graceful fallback for letters/insights), Pitfall #14 (Resend rate limits + error handling), Pitfall #10 (Prisma transactions for email + status change atomicity)

### Requirements traceability
- `.planning/REQUIREMENTS.md` — Phase 5 owns: AUTH-04, AI-04, AI-05, DASH-01, DASH-02, DASH-03, DASH-04, NOTF-01, NOTF-02
- `.planning/ROADMAP.md` — Phase 5 goal, success criteria (5), research flags (Prompt engineering for insights, Resend integration)

## Existing Code Insights

### Reusable Assets
- **`src/app/(main)/leaderboard/page.tsx`** — Reference implementation for dashboard pages. Uses useSWR with fetcher, shadcn Tabs + Select for filters, max-w-2xl centered layout, bg-stone-50 background. Replicate this pattern for `/repairer` and `/admin`.
- **`src/components/UserMenu.tsx`** — Already uses useSWR for `/api/user/me`, role-aware rendering, shadcn DropdownMenu. Add dashboard links (D-03): conditionally render "Repair Queue" (REPAIRER role) and "Admin Dashboard" (ADMIN role) menu items linking to `/repairer` and `/admin`.
- **`src/lib/services/ai.service.ts`** — Existing Gemini integration patterns: GoogleGenAI client, structured JSON schema with Type enum, Zod validation, graceful fallback, stripCodeFences helper, exponential backoff retry. Add two new functions: `generateComplaintLetter(issueData)` and `generateInsights(snapshotData)`, both using Gemini Pro (model: "gemini-2.5-pro" or "gemini-1.5-pro").
- **`src/lib/services/gamification.service.ts`** — `getLeaderboard()` pattern for aggregated queries. Reuse the zone-filtering approach and Prisma aggregate patterns for dashboard data queries.
- **`src/lib/constants.ts`** — `MUMBAI_ZONES` array for zone-based filtering in dashboards. `CATEGORIES` for category breakdowns. `STATUS_PIN_COLORS` for status display consistency. `SLA_CONFIG` for overdue computation.
- **`src/types/index.ts`** — Existing `IssueWithCategory`, `LeaderboardEntry`, `GuardError` types. Add `InsightSnapshot`, `InsightResult`, `ComplaintLetterResult`, `DashboardStats`, `RepairerQueueItem` types.
- **`src/components/map/InfoWindowActions.tsx`** (from Phase 3) — Role-aware action rendering in info window. Add "Generate complaint letter" button for the reporter (D-05).
- **shadcn components** — `Tabs`, `Select`, `Table`, `Card`, `Skeleton`, `Sheet`, `Badge`, `Button`, `Avatar`, `DropdownMenu` already installed. Use Card for AI insight cards, Table for repairer queue and user management, Tabs for dashboard sections.
- **`src/components/gamification/LeaderboardTable.tsx`** — Loading/error/empty state patterns. Reuse for dashboard table components.

### Established Patterns
- **SWR for reads, Server Actions for writes** — Dashboard data (repairer queue, admin stats) is SWR reads via API routes. Complaint letter generation and AI insights are Server Actions (AI calls server-side). Email sending is inside status transition Server Actions (D-16).
- **Service layer in `lib/services/`** — Create `lib/services/dashboard.service.ts` (repairer queue query, admin stats aggregations, role promotion). Extend `lib/services/ai.service.ts` with complaint letter and insights generation. Create `lib/services/email.service.ts` (Resend integration, template rendering with react-email).
- **Bottom sheet for generative flows** — Phase 2/3 established the Sheet/drawer pattern for multi-step flows. Phase 5 reuses it for complaint letter generation (D-06) but simpler (single step: generate → preview → copy/download).
- **AI advisory, never gate** — Phase 2/3 established that AI results inform but never block. Phase 5 extends this: if complaint letter or insights generation fails, show a fallback message (not an error). User can retry or proceed without.
- **Computed not stored** — Civic Health Score is computed from issue data per zone, not stored. AI insights are generated on-demand, not cached.
- **Single committed color (amber)** — All new UI (dashboard accent elements, email branding, complaint letter sheet) uses amber-500 (#F59E0B) and its opacity variants. Status colors (blue, green, red) remain as established.
- **Quiet UI — hide don't disable** — Dashboard links only appear for the right roles. The "Generate complaint letter" button only appears for the reporter. AI insight cards show a "Generate Insights" button only if insights haven't been generated yet.
- **Server Action writes with graceful error handling** — Email failures are logged but don't block status transitions (D-16). AI generation failures fall back gracefully with retry option.
- **Full page pattern** — Leaderboard established the full-page dashboard pattern (header + description + filter bar + data table). Dashboards follow this.

### Integration Points
- **`src/app/(main)/repairer/page.tsx`** — New route. Client component using useSWR to fetch repairer queue. Sorted overdue-first per DASH-01. Table with issue title, category, severity, zone, SLA status, and action buttons (Claim, View on map).
- **`src/app/(main)/admin/page.tsx`** — New route. Client component with sections: stats grid (total open, resolved this week, avg resolution time per DASH-02), Civic Health Score by zone (DASH-04), AI Insights panel (DASH-03), User management for role promotion (AUTH-04). Tabs or sections for organization.
- **`src/app/api/dashboard/repairer/route.ts`** — New GET endpoint returning repairer queue (Verified + In Progress issues, sorted overdue-first then severity).
- **`src/app/api/dashboard/admin/route.ts`** — New GET endpoint returning admin stats (total open, resolved this week, avg resolution time, Civic Health Score per zone).
- **`src/app/api/users/route.ts`** — New GET endpoint listing CITIZEN users for role promotion (admin only). Or extend `/api/user/me` pattern.
- **`src/app/actions/complaint.ts`** — New Server Action for complaint letter generation (calls ai.service, returns letter text). Client calls this from info window button.
- **`src/app/actions/insights.ts`** — New Server Action for AI insights generation (calls ai.service with aggregated snapshot, returns structured insights). Client calls this from admin dashboard.
- **`src/app/actions/admin.ts`** — New Server Action for role promotion (update User.role to REPAIRER). Called from admin dashboard user management section.
- **Existing Server Actions** — `src/app/actions/status.ts` (resolve, reopen, claim, unclaim) and `src/app/actions/verify.ts` (upvote, verify) — extend with email sending logic per D-13/D-14. Each status transition action calls `email.service.ts` to send the appropriate template.
- **`src/middleware.ts`** — Currently permissive (all routes allowed). Add role-based authorization: `/repairer` requires REPAIRER or ADMIN role; `/admin` requires ADMIN role. Citizens redirected to home page. The session already carries role from JWT (via auth.ts callback).
- **`src/lib/auth.ts`** — JWT callback already loads role from DB on sign-in. For role promotion, the JWT role is stale until next token refresh. Acceptable for hackathon demo — promoted user can sign out/in to pick up new role.
- **`src/components/map/InfoWindowActions.tsx`** (or equivalent info window component) — Add "Generate complaint letter" action button. Shown when the current user is the reporter of the viewed issue. Opens the complaint letter bottom sheet.
- **New directory `src/emails/`** — react-email templates: `StatusChangeEmail.tsx` (generic status change), `ResolvedRepairerEmail.tsx` (repairer confirmation). Each renders React components with amber branding, exportable as HTML for Resend.
- **New file `src/lib/services/email.service.ts`** — Resend client initialization, `sendStatusChangeEmail(issue, toEmail, fromStatus, toStatus)`, `sendResolvedRepairerEmail(issue, repairerEmail)`. Renders react-email templates to HTML, calls Resend API. Errors are caught and logged — never throw to caller (D-16).

## Specific Ideas

- **Dashboards complement the map, don't compete** — the map is still the primary product surface. Dashboards are tools for power users (repairers/admins) who need structured views. Citizens stay on the map.
- **Complaint letter = empowerment, not bureaucracy** — the letter gives citizens a formal artifact they can take to authorities. It's generated in seconds from data that already exists. The bottom sheet keeps it lightweight — not a separate page, not a complex flow.
- **AI Insights = glanceable intelligence** — the admin doesn't need to dig through data. Three structured cards with AI-written summaries tell them what matters. On-demand generation means no stale cached insights.
- **Email as ambient awareness** — every status change emails the reporter so they stay informed without checking the app. The repairer gets a confirmation on resolve as acknowledgment. No drip campaigns, no digest — just transactional status updates.
- **Amber consistency extends to new surfaces** — dashboards use amber for accent elements (active tabs, stat highlights, generate buttons), emails use amber for header/branding. The color system scales without fragmentation.

## Deferred Ideas

None — discussion stayed within phase scope. Adjacent capabilities (PDF export for letters per ENH-01, real-time Supabase Realtime map updates per RT-01, CSV export per ADM-02, seasonal/monsoon predictor per ADM-01) are explicitly v2 or out of scope per ROADMAP.

---

*Phase: 5-Dashboards + AI Features*
*Context gathered: 2026-06-29*
