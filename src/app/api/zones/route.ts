import { NextResponse } from "next/server";
import { logError } from "@/lib/logger";
import { heatmapLimiter } from "@/lib/rate-limit";
import { getZonesForRendering } from "@/lib/services/zone.service";

export async function GET(request: Request) {
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = heatmapLimiter.check(`zone:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  try {
    const zones = await getZonesForRendering();
    return NextResponse.json(zones);
  } catch (error) {
    logError("Failed to fetch zone data", error as Error);
    return NextResponse.json(
      { error: "Failed to fetch zone data" },
      { status: 500 }
    );
  }
}

