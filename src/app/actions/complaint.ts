"use server";

import { getCurrentUser } from "@/lib/services/auth.service";
import { prisma } from "@/lib/db";
import { generateComplaintLetter } from "@/lib/services/ai.service";
import type { ComplaintLetterResult, ActionResponse } from "@/types";

export async function generateComplaintLetterAction(
  issueId: string
): Promise<ActionResponse<ComplaintLetterResult>> {
  try {
    const user = await getCurrentUser();
    if (!user?.id) return { success: false, error: "Unauthorized" };

    const issue = await prisma.issue.findUnique({
      where: { id: issueId },
      include: { category: true },
    });

    if (!issue) return { success: false, error: "Issue not found" };
    if (issue.reporterId !== user.id) return { success: false, error: "Only the reporter can generate a complaint letter" };

    const severityLabel = issue.severity === 1 ? "Low" : issue.severity === 2 ? "Medium" : "High";

    const letter = await generateComplaintLetter({
      category: issue.category.name,
      severity: severityLabel,
      description: issue.description ?? "",
      location: issue.zone ?? "Mumbai",
      dateReported: issue.createdAt.toISOString(),
    });

    return { success: true, data: letter };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
