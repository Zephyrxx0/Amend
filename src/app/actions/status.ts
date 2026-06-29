"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import {
  claimIssue,
  resolveIssue,
  unclaimIssue,
  reopenIssue,
  adminVerify,
} from "@/lib/services/status.service";
import { sendStatusChangeEmail, sendResolvedRepairerEmail } from "@/lib/services/email.service";
import { prisma } from "@/lib/db";
import type { GuardError } from "@/types";

type ActionResult = { success: boolean; error?: GuardError };

/** Fire-and-forget email helper per D-16: never blocks the status change. */
async function sendTransitionEmails(
  issueId: string,
  fromStatus: string,
  toStatus: string
): Promise<void> {
  try {
    const issue = await prisma.issue.findUnique({
      where: { id: issueId },
      include: {
        reporter: { select: { email: true, name: true } },
        claimedBy: { select: { email: true, name: true } },
      },
    });
    if (!issue) return;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
    const issueUrl = `${appUrl}/?lat=${issue.lat}&lng=${issue.lng}`;

    if (issue.reporter?.email) {
      void sendStatusChangeEmail({
        toEmail: issue.reporter.email,
        reporterName: issue.reporter.name ?? "Citizen",
        issueTitle: issue.title,
        oldStatus: fromStatus,
        newStatus: toStatus,
        issueUrl,
      });
    }

    if (toStatus === "RESOLVED" && issue.claimedBy?.email) {
      void sendResolvedRepairerEmail({
        toEmail: issue.claimedBy.email,
        repairerName: issue.claimedBy.name ?? "Repairer",
        issueTitle: issue.title,
        issueUrl,
      });
    }
  } catch (err) {
    console.error("[status.ts] sendTransitionEmails failed:", err);
  }
}

export async function claimAction(issueId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to claim." } };
  }
  const result = await claimIssue(issueId, session.user.id, session.user.role);
  if (result.success) { revalidatePath("/"); revalidatePath("/leaderboard"); void sendTransitionEmails(issueId, "VERIFIED", "IN_PROGRESS"); }
  return { success: result.success, error: result.error };
}

export async function resolveAction(
  issueId: string,
  resolutionPhotoUrl: string
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to resolve." } };
  }
  if (!resolutionPhotoUrl) {
    return { success: false, error: { code: "PHOTO_REQUIRED", message: "A resolution photo is required." } };
  }
  const result = await resolveIssue(issueId, session.user.id, session.user.role, resolutionPhotoUrl);
  if (result.success) { revalidatePath("/"); revalidatePath("/leaderboard"); void sendTransitionEmails(issueId, "IN_PROGRESS", "RESOLVED"); }
  return { success: result.success, error: result.error };
}

export async function unclaimAction(issueId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to unclaim." } };
  }
  const result = await unclaimIssue(issueId, session.user.id, session.user.role);
  if (result.success) { revalidatePath("/"); revalidatePath("/leaderboard"); void sendTransitionEmails(issueId, "IN_PROGRESS", "VERIFIED"); }
  return { success: result.success, error: result.error };
}

export async function reopenAction(issueId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to reopen." } };
  }
  const result = await reopenIssue(issueId, session.user.id, session.user.role);
  if (result.success) { revalidatePath("/"); revalidatePath("/leaderboard"); void sendTransitionEmails(issueId, "RESOLVED", "VERIFIED"); }
  return { success: result.success, error: result.error };
}

export async function adminVerifyAction(issueId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Only admins can verify." } };
  }
  const result = await adminVerify(issueId, session.user.id);
  if (result.success) { revalidatePath("/"); revalidatePath("/leaderboard"); void sendTransitionEmails(issueId, "REPORTED", "VERIFIED"); }
  return { success: result.success, error: result.error };
}
