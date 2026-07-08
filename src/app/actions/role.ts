"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { prisma } from "@/lib/db";
import type { Role } from "@prisma/client";

export async function changeRoleAction(newRole: Role): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: "Not authenticated" };
  }

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: { role: newRole },
    });
    
    // Revalidate paths so the UI immediately reflects the new role data if available on server rendered pages
    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/repairer");
    
    return { success: true };
  } catch (err) {
    console.error("Failed to change role", err);
    return { success: false, error: "Database error" };
  }
}

export async function getClientProfileAction() {
  const user = await getCurrentUser();
  if (!user?.id) return null;
  const { getUserProfile } = await import("@/lib/services/gamification.service");
  return await getUserProfile(user.id);
}
