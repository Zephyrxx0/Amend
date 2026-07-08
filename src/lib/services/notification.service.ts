"use server";
import webpush from "web-push";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logger";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

if (process.env.NODE_ENV === "production" && (!vapidPublicKey || !vapidPrivateKey)) {
  console.warn("Missing VAPID keys in production environment. Web push deliveries will fail.");
}

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(
    "mailto:admin@amend.app",
    vapidPublicKey,
    vapidPrivateKey
  );
}

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  data?: Record<string, unknown>;
}

async function sendToSubscription(
  id: string,
  endpoint: string,
  p256dh: string,
  auth: string,
  payload: PushPayload
): Promise<void> {
  try {
    const pushSubscription = { endpoint, keys: { p256dh, auth } };
    await webpush.sendNotification(pushSubscription, JSON.stringify(payload), {
      TTL: 86400,
      urgency: "high",
    });
  } catch (error: unknown) {
    const err = error as { statusCode?: number };
    if (err.statusCode === 410 || err.statusCode === 404) {
      console.log(`[notif.service] Removed expired subscription: ${id}`);
      await prisma.pushSubscription.delete({ where: { id } }).catch((err) => {
        logError("[notif.service] failed to delete expired subscription", err);
      });
    } else {
      logError("[notif.service] sendToSubscription failed:", error);
    }
  }
}

export async function sendPushToUser(userId: string, payload: PushPayload): Promise<void> {
  try {
    const subs = await prisma.pushSubscription.findMany({ where: { userId } });
    if (subs.length === 0) return;
    await Promise.allSettled(
      subs.map((s) => sendToSubscription(s.id, s.endpoint, s.p256dh, s.auth, payload))
    );
  } catch (error) {
    logError("[notif.service] sendPushToUser failed:", error);
  }
}

export async function sendPushToZoneFollowers(zoneId: string, payload: PushPayload): Promise<void> {
  try {
    const followers = await prisma.followedZone.findMany({
      where: { zoneId },
      select: { userId: true },
    });
    if (followers.length === 0) return;
    await Promise.allSettled(followers.map((f) => sendPushToUser(f.userId, payload)));
  } catch (error) {
    logError("[notif.service] sendPushToZoneFollowers failed:", error);
  }
}
