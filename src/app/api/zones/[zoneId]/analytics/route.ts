import { NextResponse, NextRequest } from "next/server";
import { logError } from "@/lib/logger";
import { heatmapLimiter } from "@/lib/rate-limit";
import { getZoneAnalytics } from "@/lib/services/analytics.service";

export async function GET(
  request: NextRequest,
  { params }: { params: { zoneId: string } }
) {
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = heatmapLimiter.check(`analytics:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  try {
    const { zoneId } = params;
    if (!zoneId) {
      return NextResponse.json({ error: "zoneId is required" }, { status: 400 });
    }

    const analytics = await getZoneAnalytics(zoneId);
    return NextResponse.json(analytics);
  } catch (error) {
    logError("Failed to fetch zone analytics", error as Error);
    return NextResponse.json(
      { error: "Failed to fetch zone analytics" },
      { status: 500 }
    );
  }
}
