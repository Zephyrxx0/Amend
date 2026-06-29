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
import type { GuardError } from "@/types";

type ActionResult = { success: boolean; error?: GuardError };

export async function claimAction(issueId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to claim." } };
  }
  const result = await claimIssue(issueId, session.user.id, session.user.role);
  if (result.success) { revalidatePath("/"); revalidatePath("/leaderboard"); }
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
  if (result.success) { revalidatePath("/"); revalidatePath("/leaderboard"); }
  return { success: result.success, error: result.error };
}

export async function unclaimAction(issueId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to unclaim." } };
  }
  const result = await unclaimIssue(issueId, session.user.id, session.user.role);
  if (result.success) { revalidatePath("/"); revalidatePath("/leaderboard"); }
  return { success: result.success, error: result.error };
}

export async function reopenAction(issueId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Sign in to reopen." } };
  }
  const result = await reopenIssue(issueId, session.user.id, session.user.role);
  if (result.success) { revalidatePath("/"); revalidatePath("/leaderboard"); }
  return { success: result.success, error: result.error };
}

export async function adminVerifyAction(issueId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return { success: false, error: { code: "UNAUTHENTICATED", message: "Only admins can verify." } };
  }
  const result = await adminVerify(issueId, session.user.id);
  if (result.success) { revalidatePath("/"); revalidatePath("/leaderboard"); }
  return { success: result.success, error: result.error };
}
