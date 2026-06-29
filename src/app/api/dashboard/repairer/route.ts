import { logError } from "@/lib/logger";
import { issuesLimiter } from "@/lib/rate-limit";
import { type NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/services/auth.service";
import { getRepairerQueue } from "@/lib/services/dashboard.service";

export async function GET(request: NextRequest) {
  const ip = (request.headers.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = issuesLimiter.check(`dashboard:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });

  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const zone = request.nextUrl.searchParams.get("zone") ?? undefined;
    const data = await getRepairerQueue(zone);
    return NextResponse.json(data);
  } catch (error) {
    logError("[/api/dashboard/repairer] Error:", error);
    return NextResponse.json({ error: "Failed to load repair queue" }, { status: 500 });
  }
}
