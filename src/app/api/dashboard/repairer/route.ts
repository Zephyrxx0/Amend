import { type NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/services/auth.service";
import { getRepairerQueue } from "@/lib/services/dashboard.service";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const zone = request.nextUrl.searchParams.get("zone") ?? undefined;
    const data = await getRepairerQueue(zone);
    return NextResponse.json(data);
  } catch (error) {
    console.error("[/api/dashboard/repairer] Error:", error);
    return NextResponse.json({ error: "Failed to load repair queue" }, { status: 500 });
  }
}
