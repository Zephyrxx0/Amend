import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_API_PATHS = [
  { path: "/api/auth/session", methods: ["POST", "DELETE"] },
  { path: "/api/heatmap", methods: ["GET"] },
  { path: "/api/issues/nearby", methods: ["GET"] }
];

function isPublicApi(pathname: string, method: string) {
  return PUBLIC_API_PATHS.some(
    route => pathname === route.path && route.methods.includes(method)
  );
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/api/")) {
    if (isPublicApi(pathname, request.method)) {
      return NextResponse.next();
    }
    
    const sessionCookie = request.cookies.get("__session")?.value;
    if (!sessionCookie) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  // Public routes — always allowed
  if (pathname === "/" || pathname.startsWith("/_next/")) {
    return NextResponse.next();
  }

  // Auth-protected routes redirect to home if no session cookie
  if (pathname.startsWith("/repairer") || pathname.startsWith("/admin")) {
    const sessionCookie = request.cookies.get("__session")?.value;
    if (!sessionCookie) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
