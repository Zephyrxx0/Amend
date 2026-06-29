import { type NextRequest, NextResponse } from "next/server";
import { getLeaderboard, ensureBadgesSeeded } from "@/lib/services/gamification.service";

let seeded = false;

export async function GET(request: NextRequest) {
  try {
    if (!seeded) {
      await ensureBadgesSeeded();
      seeded = true;
    }

    const period =
      (request.nextUrl.searchParams.get("period") as "weekly" | "all-time") ??
      "all-time";

    if (period !== "weekly" && period !== "all-time") {
      return NextResponse.json(
        { error: "Invalid period. Use 'weekly' or 'all-time'." },
        { status: 400 }
      );
    }

    const zone = request.nextUrl.searchParams.get("zone") ?? undefined;
    const entries = await getLeaderboard(period, zone, 20);
    const ranked = entries.map((entry, i) => ({ ...entry, rank: i + 1 }));

    return NextResponse.json(ranked);
  } catch (error) {
    console.error("[/api/leaderboard] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch leaderboard data" },
      { status: 500 }
    );
  }
}
