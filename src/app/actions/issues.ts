"use server";

import { revalidatePath } from "next/cache";
import { createIssue as createIssueService } from "@/lib/services/issue.service";
import type { CreateIssueInput, IssueWithCategory } from "@/types";
import { getCurrentUser } from "@/lib/services/auth.service";

export async function createIssue(
  input: Omit<CreateIssueInput, "reporterId">
): Promise<{ success: boolean; issue?: IssueWithCategory; error?: string }> {
  const user = await getCurrentUser();
  if (!user?.id) {
    return { success: false, error: "Sign in to report issues." };
  }
  try {
    const issue = await createIssueService({ ...input, reporterId: user.id });
    revalidatePath("/"); // bust Next.js cache so new pin appears
    return { success: true, issue };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
