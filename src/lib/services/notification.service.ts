"use server";
import webpush from "web-push";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logger";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "dummy_public_key_that_is_at_least_this_long_so_it_works";
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || "dummy_private_key_that_is_long_enough_to_be_valid_base64_string";

if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    "mailto:admin@amend.app",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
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
  } catch (error: any) {
    if (error.statusCode === 410 || error.statusCode === 404) {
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
