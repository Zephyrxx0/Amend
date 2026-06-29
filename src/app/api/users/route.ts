import { logError } from "@/lib/logger";
import { issuesLimiter } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/services/auth.service";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  // RATE LIMITER
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = issuesLimiter.check(`users:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });

  try {
    const user = await getCurrentUser();
    if (!user?.id || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const users = await prisma.user.findMany({
      where: { role: "CITIZEN" },
      select: { id: true, name: true, email: true, image: true, createdAt: true, role: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(users);
  } catch (error) {
    logError("[/api/users] Error:", error);
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}
