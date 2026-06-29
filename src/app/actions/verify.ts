"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { upvoteIssue } from "@/lib/services/verification.service";
import type { GuardError } from "@/types";

export async function upvoteAction(
  issueId: string,
  userLat: number,
  userLng: number
): Promise<{ success: boolean; error?: GuardError }> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      success: false,
      error: { code: "UNAUTHENTICATED", message: "Sign in to verify." },
    };
  }

  const result = await upvoteIssue(issueId, session.user.id, userLat, userLng);

  if (result.success) {
    revalidatePath("/");
    revalidatePath("/leaderboard");
  }

  return { success: result.success, error: result.error };
}
