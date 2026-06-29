import { logError } from "@/lib/logger";
import { issuesLimiter } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/services/auth.service";
import { getAdminStats, getCivicHealthScore } from "@/lib/services/dashboard.service";

export async function GET(request: Request) {
  // RATE LIMITER
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = issuesLimiter.check(`dashboard:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });

  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const [stats, healthScores] = await Promise.all([getAdminStats(), getCivicHealthScore()]);
    return NextResponse.json({ stats, healthScores });
  } catch (error) {
    logError("[/api/dashboard/admin] Error:", error);
    return NextResponse.json({ error: "Failed to load admin stats" }, { status: 500 });
  }
}
