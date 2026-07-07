import { NextResponse } from "next/server";
import { logError } from "@/lib/logger";
import { heatmapLimiter } from "@/lib/rate-limit";
import { getFirmsHotspots } from "@/lib/services/zone.service";

export async function GET(request: Request) {
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = heatmapLimiter.check(`firms:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  try {
    const hotspots = await getFirmsHotspots();
    return NextResponse.json(hotspots);
  } catch (error) {
    logError("Failed to fetch FIRMS hotspots", error as Error);
    return NextResponse.json(
      { error: "Failed to fetch FIRMS data" },
      { status: 500 }
    );
  }
}

