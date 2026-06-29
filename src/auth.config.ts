import type { NextAuthConfig } from "next-auth";

// Edge-safe config — no PrismaAdapter (not Edge-compatible)
// Middleware imports this instead of the full auth.ts
export const authConfig: NextAuthConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/" },
  callbacks: {
    authorized({ request, auth }) {
      const pathname = request.nextUrl.pathname;

      // Public routes — always allowed
      if (pathname === "/" || pathname.startsWith("/api/")) return true;

      // D-01/D-02: /repairer requires REPAIRER or ADMIN role
      if (pathname.startsWith("/repairer")) {
        const role = (auth?.user as { role?: string } | undefined)?.role;
        return role === "REPAIRER" || role === "ADMIN";
      }

      // D-01/D-02: /admin requires ADMIN role only
      if (pathname.startsWith("/admin")) {
        const role = (auth?.user as { role?: string } | undefined)?.role;
        return role === "ADMIN";
      }

      // Other routes (/leaderboard, etc.) — allow if authenticated
      return !!auth;
    },
  },
  providers: [], // providers configured in auth.ts; Edge doesn't support OAuth flows
};
