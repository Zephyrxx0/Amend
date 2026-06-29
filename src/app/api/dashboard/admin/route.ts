import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/services/auth.service";
import { getAdminStats, getCivicHealthScore } from "@/lib/services/dashboard.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const [stats, healthScores] = await Promise.all([getAdminStats(), getCivicHealthScore()]);
    return NextResponse.json({ stats, healthScores });
  } catch (error) {
    console.error("[/api/dashboard/admin] Error:", error);
    return NextResponse.json({ error: "Failed to load admin stats" }, { status: 500 });
  }
}
