import { type NextRequest, NextResponse } from "next/server";
import { findNearbyIssues } from "@/lib/services/issue.service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const lat = parseFloat(searchParams.get("lat") ?? "");
    const lng = parseFloat(searchParams.get("lng") ?? "");
    const radius = parseFloat(searchParams.get("radius") ?? "100");
    const categoryId = searchParams.get("categoryId") ?? undefined;

    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
    }

    const nearby = await findNearbyIssues(lat, lng, radius, categoryId);
    return NextResponse.json(nearby);
  } catch (error) {
    console.error("[/api/issues/nearby] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch nearby issues" },
      { status: 500 }
    );
  }
}
