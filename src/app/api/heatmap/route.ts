import { NextResponse } from "next/server";
import { computeWeightedPoints } from "@/lib/services/heatmap.service";

export async function GET() {
  try {
    const points = await computeWeightedPoints();
    return NextResponse.json(points);
  } catch (error) {
    console.error("[/api/heatmap] Error:", error);
    return NextResponse.json(
      { error: "Failed to compute heatmap data" },
      { status: 500 }
    );
  }
}
