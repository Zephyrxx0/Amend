import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAdminStats, getCivicHealthScore } from "@/lib/services/dashboard.service";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const [stats, healthScores] = await Promise.all([
      getAdminStats(),
      getCivicHealthScore(),
    ]);

    return NextResponse.json({ stats, healthScores });
  } catch (error) {
    console.error("[/api/dashboard/admin] Error:", error);
    return NextResponse.json({ error: "Failed to load admin stats" }, { status: 500 });
  }
}
