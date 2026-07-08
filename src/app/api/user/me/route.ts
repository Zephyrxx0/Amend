import { logError } from "@/lib/logger";
import { authLimiter } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/services/auth.service";
import { getUserProfile, ensureBadgesSeeded } from "@/lib/services/gamification.service";

export const dynamic = 'force-dynamic';

let seeded = false;

export async function GET(request: Request) {
  // RATE LIMITER
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = authLimiter.check(`user:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });

  try {
    if (!seeded) {
      await ensureBadgesSeeded();
      seeded = true;
    }

    const user = await getCurrentUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const profile = await getUserProfile(user.id);
    if (!profile) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(profile);
  } catch (error) {
    logError("[/api/user/me] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user profile" },
      { status: 500 }
    );
  }
}
