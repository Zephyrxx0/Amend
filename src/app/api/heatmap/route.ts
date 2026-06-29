import { logError } from "@/lib/logger";
import { heatmapLimiter } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { computeWeightedPoints } from "@/lib/services/heatmap.service";

export async function GET(request: Request) {
  // RATE LIMITER
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = heatmapLimiter.check(`heatmap:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });

  try {
    const points = await computeWeightedPoints();
    return NextResponse.json(points);
  } catch (error) {
    logError("[/api/heatmap] Error:", error);
    return NextResponse.json(
      { error: "Failed to compute heatmap data" },
      { status: 500 }
    );
  }
}
