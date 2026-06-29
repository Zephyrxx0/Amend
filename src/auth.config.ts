import type { NextAuthConfig } from "next-auth";

// Edge-safe config — no PrismaAdapter (not Edge-compatible)
// Middleware imports this instead of the full auth.ts
export const authConfig: NextAuthConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/" },
  callbacks: {
    authorized() {
      // Phase 1: permissive — all routes allowed
      // Future phases: check auth.user.role for /dashboard, /admin, etc.
      return true;
    },
  },
  providers: [], // providers live in auth.ts; Edge doesn't support OAuth flows
};
