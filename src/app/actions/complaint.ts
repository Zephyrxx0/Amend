"use server";

import { getCurrentUser } from "@/lib/services/auth.service";
import { prisma } from "@/lib/db";
import { generateComplaintLetter } from "@/lib/services/ai.service";
import type { ComplaintLetterResult } from "@/types";

export async function generateComplaintLetterAction(
  issueId: string
): Promise<ComplaintLetterResult> {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");

  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    include: { category: true },
  });

  if (!issue) throw new Error("Issue not found");
  if (issue.reporterId !== user.id) throw new Error("Only the reporter can generate a complaint letter");

  const severityLabel = issue.severity === 1 ? "Low" : issue.severity === 2 ? "Medium" : "High";

  return generateComplaintLetter({
    category: issue.category.name,
    severity: severityLabel,
    description: issue.description ?? "",
    location: issue.zone ?? "Mumbai",
    dateReported: issue.createdAt.toISOString(),
  });
}
