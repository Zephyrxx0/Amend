# Pitfalls Research

**Domain:** Hyperlocal Civic Issue Tracker
**Researched:** 2026-06-25
**Confidence:** HIGH

## Critical Pitfalls

### 1. Google Maps Heatmap Layer Is DEPRECATED

- **What goes wrong:** The Google Maps JavaScript API Heatmap Layer was deprecated May 2025 and will be **removed May 2026**. Code using `google.maps.visualization.HeatmapLayer` will stop working.
- **Why it happens:** Google is pushing developers to use deck.gl or other third-party visualization libraries instead of their built-in heatmap.
- **How to avoid:** Use `@vis.gl/react-google-maps` with `deck.gl`'s `HeatmapLayer` via `GoogleMapsOverlay`. The vis.gl docs have a [working example](https://visgl.github.io/react-google-maps/examples/deckgl-heatmap) of exactly this integration.
- **Warning signs:** Console deprecation warnings about `google.maps.visualization`; heatmap suddenly disappearing after API version auto-update.
- **Phase to address:** Phase 1 — Map foundation. This is architectural; cannot be bolted on later.

### 2. deck.gl HeatmapLayer Doesn't Work on All Devices

- **What goes wrong:** deck.gl's HeatmapLayer uses GPU aggregation that requires WebGL2. Known failures on Samsung Galaxy S10/S20/A10 devices and some older Android WebViews. Layer renders blank — no error thrown.
- **Why it happens:** GPU aggregation requires specific WebGL2 extensions; some mobile GPU drivers have bugs or incomplete implementations.
- **How to avoid:** Implement a fallback: detect WebGL2 support on mount, fall back to a `ScatterplotLayer` with opacity-based density visualization or a server-rendered tile approach. Test on real Android devices, not just Chrome DevTools emulator.
- **Warning signs:** Heatmap works on desktop and iOS but "judges can't see it" on their Android device.
- **Phase to address:** Phase 1 — Map foundation. Add capability detection early.

### 3. Browser Geolocation Returns Wildly Inaccurate Positions

- **What goes wrong:** The 500m radius verification for upvotes fails because browser geolocation reports positions 300m–several km off on desktop (IP-based) or WiFi-only laptops. Users within 500m are incorrectly rejected; users far away are incorrectly accepted.
- **Why it happens:** Desktop browsers use WiFi AP triangulation or IP geolocation (accuracy 1-50km). Even mobile with GPS takes 5-30s for high-accuracy fix. The `coords.accuracy` field is often ignored by developers.
- **How to avoid:** Always check `position.coords.accuracy`. If accuracy > 500m, show a warning and ask user to retry or allow manual map-pin adjustment. Use `enableHighAccuracy: true` but with a `timeout` (10s max) and `maximumAge: 0`. For hackathon demo, allow overriding location via map click.
- **Warning signs:** Upvote verification silently failing for all desktop testers; 100% rejection rate in office environments.
- **Phase to address:** Phase 2 — Community verification. Must handle gracefully from day one.

### 4. Gemini API Rate Limits and Silent Failures

- **What goes wrong:** Free tier Gemini has strict RPM (Requests Per Minute) limits. During demo, rapid-fire issue creation causes 429 `RESOURCE_EXHAUSTED` errors. Worse: some 429s are "ghost" errors tied to project-level issues, not actual usage.
- **Why it happens:** Free tier: ~15 RPM for Flash, ~2 RPM for Pro. Multiple concurrent requests during demo easily exceed this. Also, the free tier has 0 RPM for image generation since Dec 2025 — don't confuse vision (input) with generation (output).
- **How to avoid:** Queue AI requests with exponential backoff. Cache categorization results. For demo: pre-seed AI categorizations in the database so demo flow doesn't depend on live API calls. Have a fallback manual categorization if AI fails.
- **Warning signs:** First 3 demo issues work, 4th onwards shows "categorization failed" or hangs.
- **Phase to address:** Phase 1 — AI integration. Build queue + fallback from the start.

### 5. Gemini Vision Returns Unparseable Responses

- **What goes wrong:** You prompt Gemini to return JSON categorization, but it returns markdown-wrapped JSON, extra text before/after, or completely different structure than expected. App crashes on `JSON.parse()`.
- **Why it happens:** LLMs are non-deterministic. Even with "respond only with JSON" instructions, models occasionally wrap in ```json blocks, add "Here's the categorization:" prefixes, or restructure the schema.
- **How to avoid:** Use Gemini's `responseType: "application/json"` (structured output mode) when available. Always wrap parsing in try/catch. Strip markdown code fences before parsing. Validate against a Zod schema and fall back to "Uncategorized" on failure.
- **Warning signs:** Intermittent categorization failures (works 9/10 times); different categories for identical prompts.
- **Phase to address:** Phase 1 — AI integration.

### 6. iPhone HEIC Photos Silently Break Upload Flow

- **What goes wrong:** iPhone users (the majority) upload HEIC/HEIF photos. The `<input type="file" accept="image/*">` receives HEIC files that cannot be displayed in `<img>` tags on Chrome/Firefox, cannot be processed by Gemini Vision, and may fail Supabase content-type detection.
- **Why it happens:** iPhones default to HEIC format since 2017 (iOS 11). While Safari on iOS does auto-convert to JPEG when using file inputs from the photo library, this is NOT guaranteed when using the camera directly or on all OS versions.
- **How to avoid:** Accept `image/jpeg,image/png,image/webp,image/heic,image/heif` in the file input. On the client, use a library like `heic2any` to convert HEIC→JPEG before upload. Or: set `accept="image/jpeg,image/png"` which forces iOS to auto-convert. Validate file type server-side before sending to Gemini.
- **Warning signs:** Upload "succeeds" but image preview is broken; Gemini returns "I cannot process this image" for valid-looking photos.
- **Phase to address:** Phase 1 — Photo upload infrastructure.

### 7. Supabase Free Tier Pauses After 1 Week Inactivity

- **What goes wrong:** Between hackathon work sessions, the Supabase project pauses automatically. Next session starts with "connection refused" errors. Judging day: if no traffic for a week before, the DB is paused and demo fails.
- **Why it happens:** Supabase free tier pauses projects after 7 days of inactivity. Max 2 active free projects. 500MB database limit, 1GB storage limit.
- **How to avoid:** Set up a simple cron job (GitHub Action, or Vercel cron) that pings the database daily. Keep under 500MB DB / 1GB storage. For photos: compress before upload (target <500KB each).
- **Warning signs:** "Project paused" error on Supabase dashboard; connection timeout in logs.
- **Phase to address:** Phase 0 — Infrastructure setup.

### 8. Prisma Has No Native PostGIS Support

- **What goes wrong:** You try to define a `Point` type in Prisma schema for lat/lng and discover Prisma has no native geospatial types. The `Unsupported("geometry(Point,4326)")` workaround means you can't use normal Prisma queries for spatial operations.
- **Why it happens:** Prisma issue #2789 (opened June 2020) for PostGIS support is still open as of 2026. Prisma treats geospatial columns as `Unsupported` types.
- **How to avoid:** Store lat/lng as separate `Float` columns (Prisma-native). For the 500m radius check, use `$queryRaw` with the Haversine formula or `earth_distance` PostgreSQL extension (available on Supabase without PostGIS). For hackathon scope, simple Haversine in SQL is sufficient and avoids PostGIS entirely.
- **Warning signs:** Schema migration errors mentioning "unsupported types"; inability to filter by distance using Prisma's query builder.
- **Phase to address:** Phase 1 — Database schema design.

### 9. NextAuth Session Doesn't Include Role by Default

- **What goes wrong:** You add a `role` field to the User model, but `useSession()` returns only `name`, `email`, `image`. Role-based UI rendering shows wrong state; API routes are unprotected.
- **Why it happens:** NextAuth's default session callback only passes a subset of user data. The `role` field must be explicitly added in both the `jwt` callback (to encode it in the token) AND the `session` callback (to expose it to the client).
- **How to avoid:** Extend both callbacks:
  ```typescript
  callbacks: {
    jwt({ token, user }) { if (user) token.role = user.role; return token; },
    session({ session, token }) { session.user.role = token.role; return session; }
  }
  ```
  Also extend the TypeScript types via `next-auth.d.ts` module augmentation. Test in middleware — role must be available there too (use JWT strategy, not database sessions, for middleware access).
- **Warning signs:** `session.user.role` is `undefined`; role-gated buttons flash then disappear; API routes accessible without proper role.
- **Phase to address:** Phase 1 — Auth setup.

### 10. SLA/Aging Computation Breaks Across Timezones and DST

- **What goes wrong:** An issue reported at 11 PM IST (India Standard Time) is stored as UTC. The "overdue after 48 hours" check runs server-side in UTC but displays in user's local time. Issues appear overdue 5.5 hours early (or late) depending on comparison direction. DST transitions make issues appear 1 hour off.
- **Why it happens:** Mixing local time display with UTC storage without consistent timezone conversion. JavaScript `Date` objects default to local time; server vs client timezone mismatch.
- **How to avoid:** Store all timestamps as UTC in PostgreSQL (`timestamptz`). Compute SLA breaches purely in UTC on the server. Only convert to local time for display. For hackathon: use a single timezone (IST) and document this as a known limitation. Avoid business-days logic entirely — use calendar hours.
- **Warning signs:** Issues showing as "overdue" the moment they're created; SLA badge flickering between overdue/on-time on page refresh.
- **Phase to address:** Phase 3 — SLA/aging feature.

### 11. Community Verification Gaming via Multiple Accounts

- **What goes wrong:** A single person creates multiple Google accounts, reports a fake issue, then upvotes it with their other accounts from the same location. Issue gets "verified" status fraudulently, corrupting heatmap data.
- **Why it happens:** Google OAuth alone doesn't prevent multi-accounting. The 500m radius check only verifies location, not unique humans. A single person with 3 Google accounts at the same location can self-verify any issue.
- **How to avoid:** For hackathon: rate-limit upvotes per IP address (not just per account). Add a minimum account age before voting. Flag issues that get 3 upvotes within <5 minutes as suspicious. Log device fingerprints. For production: phone verification.
- **Warning signs:** Issues going from Reported→Verified in <1 minute; same IP appearing across multiple "different" voters.
- **Phase to address:** Phase 2 — Community verification. Acknowledge in demo as "future enhancement" if not implemented.

### 12. Google Maps API Costs Blow Past Free Tier

- **What goes wrong:** Google Maps Platform gives $200/month free credit (~28,000 map loads). During development with hot-reload, each page save triggers a new map load. Team of developers burns through credits in days. Demo day: map shows "For development purposes only" watermark.
- **Why it happens:** Each Maps JavaScript API load costs $7/1000. Hot-reload during development = hundreds of loads/day. No API key restrictions means scrapers can also use your key.
- **How to avoid:** Restrict API key to specific domains/IPs. Use `localhost` restriction during development. Set a billing alert at $150. Cache the map component (don't unmount/remount). For hackathon: one API key for prod (restricted to Vercel domain), separate key for dev.
- **Warning signs:** Google Cloud billing emails; "You have exceeded your daily request quota" errors; grey map with watermark.
- **Phase to address:** Phase 0 — Infrastructure setup.

### 13. Real-Time Map Updates Tank Performance

- **What goes wrong:** Using SWR with short `refreshInterval` (e.g., 5 seconds) to poll for new issues causes the entire map to re-render every interval. Heatmap re-calculates, markers re-cluster, and the map janks/flickers.
- **Why it happens:** Each poll returns the full dataset. React re-renders the map component. deck.gl recreates the heatmap layer. No diffing between old and new data.
- **How to avoid:** Use longer polling intervals (30-60s) for the heatmap. Separate marker data (which changes often) from heatmap data (which changes slowly). Use `isEqual` comparison in SWR's `compare` option to prevent re-renders when data hasn't changed. Consider using a `lastUpdated` timestamp endpoint to check before fetching full data.
- **Warning signs:** Map flickering every few seconds; increasing memory usage over time; janky pan/zoom.
- **Phase to address:** Phase 2 — Real-time updates.

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Store lat/lng as Float instead of PostGIS geometry | Works with Prisma natively, no raw SQL needed | No spatial indexing; radius queries do full table scan | Acceptable for <10K issues (hackathon scale) |
| Skip image compression on upload | Faster implementation, no client-side processing | 1GB Supabase storage fills fast; slow page loads | Acceptable if demo has <50 issues |
| Hardcode timezone to IST | No timezone conversion logic needed | Breaks for any user outside IST; incorrect SLA calculations | Acceptable for single-city hackathon demo |
| Use SWR polling instead of WebSockets | No server infrastructure needed; works on Vercel serverless | Higher latency; unnecessary API calls; battery drain on mobile | Acceptable — Vercel doesn't support WebSockets on free tier |
| Client-side role check only | Fast to implement; UI responds immediately | API routes unprotected; role can be spoofed via DevTools | NEVER acceptable — always validate server-side too |
| Skip AI fallback/retry logic | Ship categorization faster | Demo breaks when Gemini rate-limits or returns garbage | Acceptable only if you pre-seed demo data |
| Single Gemini model for all tasks | Simpler code, one API config | Flash is too weak for letter generation; Pro is too slow/expensive for categorization | Acceptable if you accept lower quality letters |
| No pagination on issue lists | Simpler queries and UI | Page crashes at ~500 issues when rendering all markers | Acceptable for hackathon demo scale |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|---------------|-----------------|
| @vis.gl/react-google-maps + deck.gl | Using deprecated `google.maps.visualization.HeatmapLayer` | Use `GoogleMapsOverlay` from `@deck.gl/google-maps` with `HeatmapLayer` from `@deck.gl/aggregation-layers` |
| Gemini Vision API | Sending HEIC/HEIF images directly | Convert to JPEG on client before sending; validate MIME type |
| Gemini Vision API | Expecting deterministic JSON output | Use structured output mode (`responseMimeType: "application/json"`); always validate with Zod; implement fallback |
| Gemini Vision API | Sending full-resolution 4K photos | Resize to max 2048px on longest side before sending; larger images degrade quality and increase latency |
| NextAuth + Prisma Adapter | Using database session strategy with middleware | Use JWT strategy — database sessions aren't accessible in Edge middleware |
| NextAuth + Google OAuth | Not handling `OAuthAccountNotLinked` error | User tries to sign in with same email via different provider; show clear error message |
| Supabase Storage | Uploading with unauthenticated client | Use Row Level Security (RLS) policies; generate signed upload URLs server-side |
| Supabase Storage | Not setting `Content-Type` on upload | File downloads as `application/octet-stream`; image previews break |
| Prisma + Supabase | Using connection pooler URL for migrations | Migrations need direct connection (port 5432), not pooler (port 6543) |
| Vercel + Next.js API routes | Assuming API routes have >10s execution time | Vercel free tier has 10s function timeout; Gemini Pro calls for letter generation can exceed this |
| SWR + Google Maps | Re-fetching causes map state reset (zoom/center) | Store map viewport in React state independent of data fetching; use `keepPreviousData` option |
| Resend email + Vercel | Using Resend in development without verified domain | Emails only send to the account owner's email on free plan; test with that email only |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|-----------|----------------|
| Loading all issues for heatmap on every page view | Slow initial load (>3s); high Supabase egress | Use a `/api/heatmap-data` endpoint that returns only `[lat, lng, weight]` arrays, not full issue objects | >200 issues in database |
| Re-rendering map on every SWR revalidation | Map flickers; zoom/pan resets; janky UX | Memoize map data; use `useMemo` with deep comparison; separate heatmap data from marker data | Any polling interval <30s |
| deck.gl HeatmapLayer with too many data updates | GPU memory leak; tab crashes after 10 minutes | Batch updates; only update layer when data actually changes; dispose old layers | Continuous polling with >1000 points |
| Gemini API calls in request waterfall | Page takes 5-10s to load if AI categorization is synchronous | Make AI categorization async (fire-and-forget); show "Categorizing..." placeholder; update via polling | Any issue creation flow |
| Full-resolution photo display in lists | Page loads 50MB of images; mobile data users leave | Generate thumbnails on upload (or use Supabase image transforms if on paid plan); lazy-load images | >10 issues with photos on screen |
| Haversine distance calculation without bounding box pre-filter | Full table scan on every "nearby" query | Add a bounding box WHERE clause first (lat BETWEEN x-d AND x+d) then apply Haversine | >5000 issues |
| Client-side filtering of issues by zone/status | JavaScript freezes on large datasets; memory bloat | Filter server-side via query params; paginate results | >500 issues |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|-----------|
| Exposing Google Maps API key without domain restriction | Key scraped and used by others; you get billed | Restrict key to your Vercel domain + localhost; set billing cap |
| Storing Gemini API key in client-side code | Key visible in browser DevTools; full API access stolen | Call Gemini only from API routes (server-side); never expose in `NEXT_PUBLIC_` env vars |
| No server-side validation on issue creation | Users can submit issues with fake coordinates, arbitrary categories, or XSS payloads | Validate all fields server-side with Zod; sanitize text inputs; verify coordinates are within city bounds |
| Trusting client-reported geolocation for verification | Users can spoof location via browser DevTools or GPS spoofing apps | Accept as "best effort" for hackathon; log accuracy values; for production: cross-reference with IP geolocation |
| No rate limiting on API routes | Single user can spam thousands of fake issues or upvotes | Add rate limiting via middleware (e.g., `upstash/ratelimit` with Redis) or simple in-memory counter |
| Supabase Storage bucket set to public without RLS | Anyone with bucket URL can upload arbitrary files | Use private bucket + signed URLs; validate file type and size server-side before generating upload URL |
| Role check only on frontend | Admin dashboard accessible by modifying localStorage or session token | Always validate role in API route handlers and server components; never trust client-side session for authorization |
| No CSRF protection on state-changing actions | Attackers can trick authenticated users into creating/resolving issues | Next.js App Router server actions have built-in CSRF protection; use them over raw API routes for mutations |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Requesting geolocation permission on page load | Users deny permission reflexively; can never upvote; no way to re-enable | Request only when user taps "Report Issue" or "Verify"; explain WHY you need location; show fallback (map pin selection) |
| No loading state during AI categorization | User submits issue, nothing happens for 3-5 seconds, they tap again → duplicate | Show immediate "Submitting..." state; optimistically add to map; update category when AI responds |
| Heatmap without legend or explanation | Users don't understand what red/green means; no context for the visualization | Add a clear legend: "Red = many unresolved issues, Green = healthy area"; include issue count tooltip on hover |
| Forcing photo upload | User sees a pothole but camera is broken or it's dark; can't report | Make photo optional with "Photo helps verification" nudge; allow text-only reports with lower verification weight |
| Not showing distance from issue in verification | User is told "you must be within 500m" but doesn't know how far they are | Show "You are ~Xm from this issue" with a map showing both locations; explain why distance matters |
| Silent failure on rate-limited AI calls | User sees "Error" with no context or retry option | Show "Our AI is busy — your issue was saved and will be categorized shortly" with auto-retry |
| Map covers entire viewport on mobile | Can't access other features; can't scroll past the map | Use a bottom sheet pattern; map is collapsed by default; pull up to expand; clear "List View" toggle |
| No confirmation after issue submission | User unsure if it worked; submits again | Show success toast with issue preview; animate the new point appearing on the map; navigate to issue detail |

## "Looks Done But Isn't" Checklist

- [ ] **Heatmap looks great with 10 issues** — Does it still perform with 500? Does it handle zero issues without crashing?
- [ ] **Upvote works in testing** — But does the 500m check work with real GPS (not mocked coordinates)?
- [ ] **AI categorizes test photos** — But what happens with a blurry photo? A photo of text? A completely black image? Does the app crash or degrade gracefully?
- [ ] **Login works on localhost** — But does the OAuth callback URL work on the deployed Vercel domain? Did you update the Google Cloud Console redirect URIs?
- [ ] **Map loads on your laptop** — But does it load on judge's phone? Is the API key restricted to your dev domain only?
- [ ] **Demo data looks convincing** — But is there a seed script that can recreate it? If the database gets wiped, can you recover in <2 minutes?
- [ ] **SLA badge shows "Overdue"** — But only because your test issue is from 3 months ago. Does a freshly created issue correctly show "On Track" and transition at the right time?
- [ ] **Role-based access works in UI** — But did you test hitting `/api/admin/insights` directly without admin session? Can a regular user call the repairer-only endpoints?
- [ ] **Email notifications "work"** — But Resend free tier only sends to verified email. Will it work for the demo account the judges use?
- [ ] **Resolved issues cool the heatmap** — But does reopening an issue re-heat it? Is the heatmap weight computation correct after status changes?
- [ ] **Leaderboard shows XP** — But does it handle ties? Does it update after issue resolution? Is it zone-filtered correctly?
- [ ] **Civic Health Score shows 72/100** — But what's the formula? Does it handle a zone with zero issues (divide by zero)? A zone where all issues are resolved (should be 100, not NaN)?
- [ ] **Photo upload works** — But did you test with an iPhone HEIC photo? A 15MB DSLR photo? A corrupt file? A non-image file renamed to .jpg?

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|-----------------|--------------|
| Heatmap deprecation (use deck.gl) | Phase 1 — Map setup | Heatmap renders with deck.gl; no `google.maps.visualization` imports in codebase |
| deck.gl WebGL2 mobile failures | Phase 1 — Map setup | Test on real Android device; fallback renders when WebGL2 unavailable |
| Geolocation accuracy for 500m check | Phase 2 — Verification | Test with GPS disabled; verify accuracy threshold rejection; demo override exists |
| Gemini rate limiting | Phase 1 — AI integration | Rapid-fire 5 issues in 30s; all get categorized (even if delayed) |
| Gemini unparseable responses | Phase 1 — AI integration | Force a malformed response in test; app falls back to "Uncategorized" |
| iPhone HEIC upload | Phase 1 — Photo upload | Upload HEIC from real iPhone; photo displays correctly; Gemini processes it |
| Supabase free tier pausing | Phase 0 — Infrastructure | Keep-alive cron configured; test after 2+ days of inactivity |
| Prisma no PostGIS | Phase 1 — Schema design | Distance query returns correct results; unit test with known coordinates |
| NextAuth role not in session | Phase 1 — Auth setup | `useSession()` returns role; middleware blocks unauthorized access |
| SLA timezone bugs | Phase 3 — Aging/SLA | Issue created "now" shows "On Track"; fast-forward test shows "Overdue" at correct time |
| Verification gaming | Phase 2 — Verification | Rate limit test: same IP can't verify with 3 accounts in 5 minutes |
| Google Maps API billing | Phase 0 — Infrastructure | API key has domain restriction; billing alert set; dev key separate from prod |
| Map re-render on poll | Phase 2 — Real-time updates | Map doesn't flicker/reset during polling; zoom/pan state preserved |

## Sources

- [Google Maps Heatmap Layer Deprecation Notice (May 2025)](https://developers.google.com/maps/documentation/javascript/reference/visualization) — Official deprecation, removed May 2026
- [vis.gl/react-google-maps deck.gl Heatmap Example](https://visgl.github.io/react-google-maps/examples/deckgl-heatmap) — Replacement integration pattern
- [deck.gl HeatmapLayer Docs](http://deck.gl/docs/api-reference/aggregation-layers/heatmap-layer) — Limitations section: WebGL2 required, mobile issues
- [deck.gl Samsung Galaxy issue #5463](https://github.com/visgl/deck.gl/issues/5463) — HeatmapLayer not rendering on Samsung devices
- [Prisma PostGIS issue #2789](https://github.com/prisma/prisma/issues/2789) — Open since June 2020, no native support
- [Prisma with PostGIS workaround](https://freddydumont.com/blog/prisma-postgis/) — Raw query approach
- [Gemini API Error Troubleshooting 2026](https://blog.laozhang.ai/en/posts/gemini-api-error-troubleshooting) — Rate limits, 429/503 patterns
- [Gemini 3 Multimodal Vision Limitations](https://aifreeapi.com/en/posts/gemini3-multimodal-vision-limitations) — Hallucination rates, complex scene issues
- [Chrome Geolocation Changes 2025-2026](https://releaserun.hashnode.dev/chrome-geolocation-changes-20252026-keep-location-working-in-production) — Permission flow changes, secure context requirement
- [SO: JavaScript Geolocation Not Accurate](https://stackoverflow.com/questions/66256088/javascript-geolocation-is-not-accurate-even-when-using-enablehighaccuracy) — Desktop accuracy issues
- [Supabase Free Tier Limits](https://www.supabase.com/pricing.md) — 500MB DB, 1GB storage, 7-day pause, 2 project limit
- [HEIC Browser Compatibility](https://www.avifify.com/formats/heic) — Chrome/Firefox/Edge cannot display HEIC
- [PostGIS Performance Anti-patterns](https://postgresdba.hashnode.dev/why-your-postgis-queries-are-slow-common-anti-patterns-and-fixes) — Index usage, bounding box pre-filter
- [NextAuth RBAC Discussion #9609](https://github.com/nextauthjs/next-auth/discussions/9609) — Middleware limitations with database sessions
- [Timezone Bugs in Production](https://mike-mait.hashnode.dev/the-timezone-bugs-you-don-t-know-you-have-and-how-to-find-them) — DST edge cases, server/client mismatch
- [Marker Clustering Performance Study](https://www.mdpi.com/2220-9964/8/8/348) — <100K points threshold for smooth rendering
- [Google Maps Billing](https://developers.google.com/maps/billing-and-pricing/pricing) — $7/1000 map loads; $200/month free credit
