# Phase 07, Plan 02: Hardened Authentication

## Objectives Completed
- **Middleware Auth Gating**: Removed the `startsWith("/api/")` whitelist from the middleware. Replaced it with an explicit `PUBLIC_API_PATHS` array, only allowing access to `/api/auth/session` (POST/DELETE), `/api/heatmap` (GET), and `/api/issues/nearby` (GET). All other API routes now enforce session authentication and return a 401 error.
- **Middleware Matcher Update**: Removed `api` from the middleware matcher's negative lookahead so that the middleware is actually executed for all API routes.
- **Hardened Session Cookie**: Updated the `POST /api/auth/session` endpoint to set `secure: true` and `sameSite: "strict"` unconditionally for the `__session` cookie. 
- **Project-Scoped Validation**: Added a check in `getSessionUser()` (`src/lib/services/auth.service.ts`) to validate the `decoded.aud` claim against `NEXT_PUBLIC_FIREBASE_PROJECT_ID`. Tokens from other Firebase projects are silently rejected.
- **Server Identity enforcement**: Modified the `createIssue` action to derive `reporterId` from the session token using `getCurrentUser()`. The `reporterId` field was removed from the client-facing `CreateIssueInput` type and added back to `CreateIssueServiceInput` on the server to reject spoofed client submissions. Client components were updated accordingly.

## Validation
- The project successfully builds.
- Unauthenticated access to private API endpoints returns `401`.
- The session cookie uses strictly secure settings, minimizing CSRF vectors.
