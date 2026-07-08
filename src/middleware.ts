import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_API_PATHS = [
  { path: "/api/auth/session", methods: ["POST", "DELETE"] },
  { path: "/api/heatmap", methods: ["GET"] },
  { path: "/api/issues/nearby", methods: ["GET"] },
  { path: "/api/zones", methods: ["GET"] },
  { path: "/api/firms", methods: ["GET"] },
  { path: "/api/issues", methods: ["GET"] },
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

  // All page routes pass through — auth checks happen at page component level (D-10)
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
