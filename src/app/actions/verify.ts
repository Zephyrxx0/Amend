"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { upvoteIssue } from "@/lib/services/verification.service";
import type { GuardError } from "@/types";

export async function upvoteAction(
  issueId: string,
  userLat: number,
  userLng: number
): Promise<{ success: boolean; error?: GuardError }> {
  const user = await getCurrentUser();
  if (!user?.id) {
    return {
      success: false,
      error: { code: "UNAUTHENTICATED", message: "Sign in to verify." },
    };
  }

  const result = await upvoteIssue(issueId, user.id, userLat, userLng);

  if (result.success) {
    revalidatePath("/");
    revalidatePath("/leaderboard");
  }

  return { success: result.success, error: result.error };
}
