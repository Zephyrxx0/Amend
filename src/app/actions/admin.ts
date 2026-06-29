"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { promoteToRepairer } from "@/lib/services/dashboard.service";

export async function promoteAction(
  userId: string
): Promise<{ success: boolean; error?: { code: string; message: string } }> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return { success: false, error: { code: "UNAUTHORIZED", message: "Only admins can promote users." } };
  }

  const result = await promoteToRepairer(userId, session.user.id);
  if (result.success) {
    revalidatePath("/admin");
  }
  return result;
}
