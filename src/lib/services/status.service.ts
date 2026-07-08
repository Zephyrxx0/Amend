import { logError } from "@/lib/logger";
import { IssueStatus, Prisma, type Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { comparePhotos } from "@/lib/services/ai.service";
import { awardXPInTx, checkAndAwardBadgesInTx } from "@/lib/services/gamification.service";
import { computeSlaDeadline } from "@/lib/constants";
import type { GuardError } from "@/types";

// ─── State machine (ADR-0001, ADR-0002) ──────────────────────────────────────

const VALID_TRANSITIONS: Record<IssueStatus, IssueStatus[]> = {
  REPORTED: ["VERIFIED"],
  VERIFIED: ["IN_PROGRESS"],
  IN_PROGRESS: ["RESOLVED", "VERIFIED"], // VERIFIED = unclaim
  RESOLVED: ["VERIFIED"], // VERIFIED = reopen (ADR-0002)
};

export function canTransition(from: IssueStatus, to: IssueStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

// ─── Guard functions ─────────────────────────────────────────────────────────

export function guardClaim(
  issue: { status: IssueStatus; claimedById: string | null },
  userId: string,
  userRole: Role
): GuardError | null {
  if (userRole !== "REPAIRER" && userRole !== "ADMIN") {
    return { code: "ISSUE_NOT_VERIFIED", message: "Only repairers can claim issues." };
  }
  if (issue.status !== "VERIFIED") {
    return { code: "ISSUE_NOT_VERIFIED", message: "This issue must be verified before claiming." };
  }
  if (issue.claimedById && issue.claimedById !== userId) {
    return { code: "ISSUE_ALREADY_CLAIMED", message: "Another repairer has already claimed this issue." };
  }
  return null;
}

export function guardResolve(
  issue: { status: IssueStatus; claimedById: string | null },
  userId: string,
  userRole: Role
): GuardError | null {
  if (issue.status !== "IN_PROGRESS") {
    return { code: "ISSUE_NOT_IN_PROGRESS", message: "Only in-progress issues can be resolved." };
  }
  if (issue.claimedById !== userId && userRole !== "ADMIN") {
    return { code: "NOT_YOUR_ISSUE", message: "Only the repairer who claimed this issue can resolve it." };
  }
  return null;
}

export function guardUnclaim(
  issue: { status: IssueStatus; claimedById: string | null },
  userId: string,
  userRole: Role
): GuardError | null {
  if (issue.status !== "IN_PROGRESS") {
    return { code: "ISSUE_NOT_IN_PROGRESS", message: "Only in-progress issues can be unclaimed." };
  }
  if (issue.claimedById !== userId && userRole !== "ADMIN") {
    return { code: "NOT_YOUR_ISSUE", message: "Only the repairer who claimed this issue can unclaim it." };
  }
  return null;
}

export function guardReopen(
  issue: { status: IssueStatus; reporterId: string; claimedById: string | null },
  userId: string,
  userRole: Role
): GuardError | null {
  if (issue.status !== "RESOLVED") {
    return { code: "CANNOT_REOPEN", message: "Only resolved issues can be reopened." };
  }
  const isReporter = issue.reporterId === userId;
  const isPreviousClaimant = issue.claimedById === userId;
  const isAdmin = userRole === "ADMIN";
  if (!isReporter && !isPreviousClaimant && !isAdmin) {
    return { code: "CANNOT_REOPEN", message: "You are not authorized to reopen this issue." };
  }
  return null;
}

// ─── Shared: record status history inside a transaction ─────────────────────

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

async function recordStatusHistory(
  tx: Tx,
  issueId: string,
  fromStatus: IssueStatus,
  toStatus: IssueStatus,
  changedById: string,
  metadata?: Prisma.InputJsonValue
) {
  await tx.statusHistory.create({
    data: { issueId, fromStatus, toStatus, changedById, metadata: metadata ?? Prisma.JsonNull },
  });
}

type MutationResult = { success: boolean; error?: GuardError };

// ─── Mutation: claimIssue ────────────────────────────────────────────────────

export async function claimIssue(
  issueId: string,
  userId: string,
  userRole: Role
): Promise<MutationResult> {
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    select: { status: true, claimedById: true },
  });
  if (!issue) return { success: false, error: { code: "NOT_FOUND", message: "Issue not found." } };

  const guard = guardClaim(issue, userId, userRole);
  if (guard) return { success: false, error: guard };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.issue.update({
        where: { id: issueId },
        data: { status: "IN_PROGRESS", claimedById: userId, claimedAt: new Date() },
      });
      await recordStatusHistory(tx, issueId, "VERIFIED", "IN_PROGRESS", userId);
    });
    return { success: true };
  } catch (err: unknown) {
    logError("[status.service] claimIssue failed:", err);
    return { success: false, error: { code: "UNKNOWN", message: "Claim failed." } };
  }
}

// ─── Mutation: resolveIssue ─────────────────────────────────────────────────

export async function resolveIssue(
  issueId: string,
  userId: string,
  userRole: Role,
  resolutionPhotoUrl: string
): Promise<MutationResult> {
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    select: { status: true, claimedById: true, photoUrl: true },
  });
  if (!issue) return { success: false, error: { code: "NOT_FOUND", message: "Issue not found." } };

  const guard = guardResolve(issue, userId, userRole);
  if (guard) return { success: false, error: guard };

  // AI comparison moved to async fire-and-forget after transaction

  try {
    await prisma.$transaction(async (tx) => {
      await tx.issue.update({
        where: { id: issueId },
        data: { status: "RESOLVED", resolvedAt: new Date(), resolutionPhotoUrl },
      });
      await recordStatusHistory(tx, issueId, "IN_PROGRESS", "RESOLVED", userId, {
        resolutionPhotoUrl,
      });
      // GAME-01: award +30 XP to resolver
      await awardXPInTx(tx, userId, 30, "RESOLVE", issueId);
      await checkAndAwardBadgesInTx(tx, userId);
    });

    if (issue.photoUrl) {
      comparePhotosAsync(issueId, issue.photoUrl, resolutionPhotoUrl).catch((err) => {
        logError("[status.service] async comparePhotos failed", err);
      });
    }

    return { success: true };
  } catch (err) {
    logError("[status.service] resolveIssue failed:", err);
    return { success: false, error: { code: "UNKNOWN", message: "Resolve failed." } };
  }
}

async function comparePhotosAsync(issueId: string, beforeUrl: string, afterUrl: string) {
  try {
    const beforeResp = await fetch(beforeUrl);
    const beforeBuf = await beforeResp.arrayBuffer();
    const beforeBase64 = Buffer.from(beforeBuf).toString("base64");
    
    const afterResp = await fetch(afterUrl);
    const afterBuf = await afterResp.arrayBuffer();
    const afterBase64 = Buffer.from(afterBuf).toString("base64");
    
    const aiResult = await comparePhotos(beforeBase64, afterBase64);
    
    const history = await prisma.statusHistory.findFirst({
      where: { issueId, toStatus: "RESOLVED" },
      orderBy: { changedAt: "desc" }
    });
    
    if (history) {
      const metadata = (history.metadata as Record<string, unknown>) || {};
      await prisma.statusHistory.update({
        where: { id: history.id },
        data: { metadata: { ...metadata, aiResult } }
      });
    }
  } catch (err) {
    logError("[status.service] comparePhotosAsync failed", err);
  }
}

// ─── Mutation: unclaimIssue ─────────────────────────────────────────────────

export async function unclaimIssue(
  issueId: string,
  userId: string,
  userRole: Role
): Promise<MutationResult> {
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    select: { status: true, claimedById: true },
  });
  if (!issue) return { success: false, error: { code: "NOT_FOUND", message: "Issue not found." } };

  const guard = guardUnclaim(issue, userId, userRole);
  if (guard) return { success: false, error: guard };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.issue.update({
        where: { id: issueId },
        data: { status: "VERIFIED", claimedById: null, claimedAt: null },
      });
      await recordStatusHistory(tx, issueId, "IN_PROGRESS", "VERIFIED", userId, {
        trigger: "unclaim",
      });
    });
    return { success: true };
  } catch (err) {
    logError("[status.service] unclaimIssue failed:", err);
    return { success: false, error: { code: "UNKNOWN", message: "Unclaim failed." } };
  }
}

// ─── Mutation: reopenIssue ─────────────────────────────────────────────────

export async function reopenIssue(
  issueId: string,
  userId: string,
  userRole: Role
): Promise<MutationResult> {
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    select: { status: true, reporterId: true, claimedById: true },
  });
  if (!issue) return { success: false, error: { code: "NOT_FOUND", message: "Issue not found." } };

  const guard = guardReopen(issue, userId, userRole);
  if (guard) return { success: false, error: guard };

  try {
    await prisma.$transaction(async (tx) => {
      // D-03: reset SLA deadline on reopen
      const issueForSla = await tx.issue.findUnique({
        where: { id: issueId },
        select: { severity: true },
      });
      const newSlaDeadline = computeSlaDeadline(issueForSla?.severity ?? 2);

      await tx.issue.update({
        where: { id: issueId },
        data: {
          status: "VERIFIED",
          claimedById: null,
          claimedAt: null,
          resolvedAt: null,
          resolutionPhotoUrl: null,
          slaDeadline: newSlaDeadline,
        },
      });
      await recordStatusHistory(tx, issueId, "RESOLVED", "VERIFIED", userId, {
        trigger: "reopen",
        reopenReason: "user_request",
      });
    });
    return { success: true };
  } catch (err) {
    logError("[status.service] reopenIssue failed:", err);
    return { success: false, error: { code: "UNKNOWN", message: "Reopen failed." } };
  }
}

// ─── Mutation: adminVerify ──────────────────────────────────────────────────

export async function adminVerify(
  issueId: string,
  userId: string
): Promise<MutationResult> {
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    select: { status: true },
  });
  if (!issue) return { success: false, error: { code: "NOT_FOUND", message: "Issue not found." } };

  if (issue.status !== "REPORTED") {
    return { success: false, error: { code: "ISSUE_NOT_VERIFIED", message: "Only REPORTED issues can be admin-verified." } };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.issue.update({
        where: { id: issueId },
        data: { status: "VERIFIED" },
      });
      await recordStatusHistory(tx, issueId, "REPORTED", "VERIFIED", userId, {
        trigger: "admin_verification",
      });
      // GAME-01: award +20 XP VERIFIED_BONUS to the reporter
      const issueReporter = await tx.issue.findUnique({
        where: { id: issueId },
        select: { reporterId: true },
      });
      if (issueReporter?.reporterId) {
        await awardXPInTx(tx, issueReporter.reporterId, 20, "VERIFIED_BONUS", issueId);
        await checkAndAwardBadgesInTx(tx, issueReporter.reporterId);
      }
    });
    return { success: true };
  } catch (err) {
    logError("[status.service] adminVerify failed:", err);
    return { success: false, error: { code: "UNKNOWN", message: "Admin verify failed." } };
  }
}
