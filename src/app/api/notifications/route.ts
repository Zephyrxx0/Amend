import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/services/auth.service";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logger";
import { z } from "zod";

const subSchema = z.object({
  endpoint: z.string(),
  keys: z.object({
    p256dh: z.string(),
    auth: z.string(),
  }),
  userAgent: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const result = subSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const { endpoint, keys: { p256dh, auth }, userAgent } = result.data;

    await prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { userId: user.id, endpoint, p256dh, auth, userAgent: userAgent ?? null },
      update: { userId: user.id, p256dh, auth, userAgent: userAgent ?? null },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    logError("[/api/notifications] POST error:", error);
    return NextResponse.json({ error: "Failed to save subscription" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    if (!body.endpoint || typeof body.endpoint !== "string") {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    await prisma.pushSubscription.deleteMany({
      where: { endpoint: body.endpoint, userId: user.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    logError("[/api/notifications] DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete subscription" }, { status: 500 });
  }
}
