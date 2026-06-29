"use server";
import { z } from "zod";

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
  const schema = z.object({
    title: z.string().min(1).max(200),
    description: z.string().max(2000).nullable(),
    categoryId: z.string().min(1),
    photoUrl: z.string().max(28_000_000).nullable(),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    severity: z.enum(["Low", "Medium", "High"]),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  
  try {
    const issue = await createIssueService({ ...input, reporterId: user.id });
    revalidatePath("/"); // bust Next.js cache so new pin appears
    return { success: true, issue };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
