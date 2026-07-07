"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { updateAlertStatus } from "@/lib/services/alert.service";

type ActionResult = { success: boolean; error?: string };

export async function acknowledgeAlert(alertId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user?.id) return { success: false, error: "Not authenticated" };
  const parsed = z.string().min(1).safeParse(alertId);
  if (!parsed.success) return { success: false, error: "Invalid alert ID" };
  try {
    await updateAlertStatus(alertId, "ACKNOWLEDGED");
    revalidatePath("/municipal");
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function markDeploying(alertId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user?.id) return { success: false, error: "Not authenticated" };
  const parsed = z.string().min(1).safeParse(alertId);
  if (!parsed.success) return { success: false, error: "Invalid alert ID" };
  try {
    await updateAlertStatus(alertId, "DEPLOYING");
    revalidatePath("/municipal");
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function resolveAlert(alertId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user?.id) return { success: false, error: "Not authenticated" };
  const parsed = z.string().min(1).safeParse(alertId);
  if (!parsed.success) return { success: false, error: "Invalid alert ID" };
  try {
    await updateAlertStatus(alertId, "RESOLVED");
    revalidatePath("/municipal");
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
