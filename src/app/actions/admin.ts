"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { promoteToRepairer } from "@/lib/services/dashboard.service";

export async function promoteAction(
  userId: string
): Promise<{ success: boolean; error?: { code: string; message: string } }> {
  const user = await getCurrentUser();
  if (!user?.id || user.role !== "ADMIN") {
    return { success: false, error: { code: "UNAUTHORIZED", message: "Only admins can promote users." } };
  }

  const result = await promoteToRepairer(userId, user.id);
  if (result.success) {
    revalidatePath("/admin");
  }
  return result;
}
