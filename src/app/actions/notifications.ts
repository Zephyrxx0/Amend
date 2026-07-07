"use server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logger";
import type { GuardError } from "@/types";

type ActionResult = { success: boolean; error?: GuardError };

export async function subscribePush(
  endpoint: string,
  p256dh: string,
  auth: string,
  userAgent?: string
): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to manage notifications." } };
    }

    await prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { userId: user.id, endpoint, p256dh, auth, userAgent: userAgent ?? null },
      update: { userId: user.id, p256dh, auth, userAgent: userAgent ?? null },
    });

    return { success: true };
  } catch (err) {
    logError("[actions/notifications] subscribePush failed:", err);
    return { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to save subscription." } };
  }
}

export async function unsubscribePush(endpoint: string): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to manage notifications." } };
    }

    await prisma.pushSubscription.deleteMany({
      where: { endpoint, userId: user.id },
    });

    return { success: true };
  } catch (err) {
    logError("[actions/notifications] unsubscribePush failed:", err);
    return { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to remove subscription." } };
  }
}

export async function followZone(zoneId: string): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to follow a zone." } };
    }

    await prisma.followedZone.upsert({
      where: { userId_zoneId: { userId: user.id, zoneId } },
      create: { userId: user.id, zoneId },
      update: {},
    });

    revalidatePath("/");
    return { success: true };
  } catch (err) {
    logError("[actions/notifications] followZone failed:", err);
    return { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to follow zone." } };
  }
}

export async function unfollowZone(zoneId: string): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to unfollow a zone." } };
    }

    await prisma.followedZone.deleteMany({
      where: { userId: user.id, zoneId },
    });

    revalidatePath("/");
    return { success: true };
  } catch (err) {
    logError("[actions/notifications] unfollowZone failed:", err);
    return { success: false, error: { code: "INTERNAL_ERROR", message: "Failed to unfollow zone." } };
  }
}
