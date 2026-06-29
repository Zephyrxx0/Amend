"use server";

import { revalidatePath } from "next/cache";
import { createIssue as createIssueService } from "@/lib/services/issue.service";
import type { CreateIssueInput, IssueWithCategory } from "@/types";

export async function createIssue(
  input: CreateIssueInput
): Promise<{ success: boolean; issue?: IssueWithCategory; error?: string }> {
  try {
    const issue = await createIssueService(input);
    revalidatePath("/"); // bust Next.js cache so new pin appears
    return { success: true, issue };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
