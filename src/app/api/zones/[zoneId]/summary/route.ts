import { NextResponse, NextRequest } from "next/server";
import { logError } from "@/lib/logger";
import { heatmapLimiter } from "@/lib/rate-limit";
import { getZoneSummary } from "@/lib/services/zone.service";

export async function GET(
  request: NextRequest,
  { params }: { params: { zoneId: string } }
) {
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = heatmapLimiter.check(`zone-summary:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  try {
    const zoneId = params.zoneId;
    if (!zoneId) {
      return NextResponse.json({ error: "zoneId is required" }, { status: 400 });
    }

    const summary = await getZoneSummary(zoneId);
    if (!summary) {
      return NextResponse.json({ error: "Zone not found" }, { status: 404 });
    }

    return NextResponse.json(summary);
  } catch (error) {
    logError("Failed to fetch zone summary", error as Error);
    return NextResponse.json(
      { error: "Failed to fetch zone summary" },
      { status: 500 }
    );
  }
}

