import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getUserProfile, ensureBadgesSeeded } from "@/lib/services/gamification.service";

let seeded = false;

export async function GET() {
  try {
    if (!seeded) {
      await ensureBadgesSeeded();
      seeded = true;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const profile = await getUserProfile(session.user.id);
    if (!profile) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(profile);
  } catch (error) {
    console.error("[/api/user/me] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user profile" },
      { status: 500 }
    );
  }
}
