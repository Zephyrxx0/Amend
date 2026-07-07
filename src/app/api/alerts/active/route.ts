import { NextResponse, NextRequest } from "next/server";
import { logError } from "@/lib/logger";
import { issuesLimiter } from "@/lib/rate-limit";
import { getActiveAlerts } from "@/lib/services/alert.service";

export async function GET(request: NextRequest) {
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = issuesLimiter.check(`alerts:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get("zoneId") ?? null;

    const alerts = await getActiveAlerts(zoneId);
    return NextResponse.json(alerts);
  } catch (error) {
    logError("Failed to fetch active alerts", error as Error);
    return NextResponse.json(
      { error: "Failed to fetch active alerts" },
      { status: 500 }
    );
  }
}
