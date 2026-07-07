import { logError } from "@/lib/logger";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/services/auth.service";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const zones = await prisma.followedZone.findMany({
      where: { userId: user.id },
      include: {
        zone: { select: { id: true, name: true, lat: true, lng: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(zones);
  } catch (error) {
    logError("[/api/user/followed-zones] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch followed zones" },
      { status: 500 }
    );
  }
}
