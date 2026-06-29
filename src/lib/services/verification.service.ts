import { logError } from "@/lib/logger";
import { IssueStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { haversineDistance } from "@/lib/geo";
import { awardXPInTx, checkAndAwardBadgesInTx } from "@/lib/services/gamification.service";

const VERIFICATION_RADIUS = 500; // meters
const REQUIRED_UPVOTES = 3;

type UpvoteResult = {
  success: boolean;
  newStatus?: IssueStatus;
  upvoteCount?: number;
  error?: { code: string; message: string };
};

/**
 * Upvote a civic issue with server-side proximity check.
 * VERF-01: single-tap upvote.
 * VERF-02: server-side Haversine distance check (<500m required).
 * VERF-04: 3rd unique upvote auto-transitions to VERIFIED inside $transaction.
 * Never throws — always returns structured result.
 */
export async function upvoteIssue(
  issueId: string,
  userId: string,
  userLat: number,
  userLng: number
): Promise<UpvoteResult> {
  // Load issue for proximity check
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    select: { lat: true, lng: true, status: true },
  });

  if (!issue) {
    return { success: false, error: { code: "NOT_FOUND", message: "Issue not found." } };
  }

  // Proximity check (VERF-02)
  const distance = haversineDistance(userLat, userLng, issue.lat, issue.lng);
  if (distance > VERIFICATION_RADIUS) {
    return {
      success: false,
      error: { code: "UPVOTE_TOO_FAR", message: "Move closer to verify (within 500m)." },
    };
  }

  try {
    let upvoteCount = 0;
    let newStatus: IssueStatus | undefined;

    await prisma.$transaction(async (tx) => {
      // Insert upvote (@@unique constraint catches duplicates → P2002)
      await tx.upvote.create({
        data: { userId, issueId, lat: userLat, lng: userLng },
      });

      // Count unique upvotes for this issue
      upvoteCount = await tx.upvote.count({ where: { issueId } });

      // GAME-01: award +5 XP to upvoter
      await awardXPInTx(tx, userId, 5, "UPVOTE", issueId);
      await checkAndAwardBadgesInTx(tx, userId);

      // Auto-transition on 3rd upvote (VERF-04) — only if still REPORTED
      if (upvoteCount >= REQUIRED_UPVOTES && issue.status === IssueStatus.REPORTED) {
        await tx.issue.update({
          where: { id: issueId },
          data: { status: IssueStatus.VERIFIED },
        });

        await tx.statusHistory.create({
          data: {
            issueId,
            fromStatus: IssueStatus.REPORTED,
            toStatus: IssueStatus.VERIFIED,
            changedById: userId,
            metadata: { trigger: "community_verification", upvoteCount },
          },
        });

        // GAME-01: +20 XP VERIFIED_BONUS to the reporter
        const issueWithReporter = await tx.issue.findUnique({
          where: { id: issueId },
          select: { reporterId: true },
        });
        if (issueWithReporter?.reporterId) {
          await awardXPInTx(tx, issueWithReporter.reporterId, 20, "VERIFIED_BONUS", issueId);
          await checkAndAwardBadgesInTx(tx, issueWithReporter.reporterId);
        }

        newStatus = IssueStatus.VERIFIED;
      }
    });

    return { success: true, upvoteCount, newStatus };
  } catch (err: unknown) {
    // P2002 = unique constraint violation → duplicate upvote
    if (
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "P2002"
    ) {
      return {
        success: false,
        error: { code: "UPVOTE_ALREADY_CAST", message: "You've already upvoted this issue." },
      };
    }
    logError("[verification.service] upvoteIssue failed:", err);
    return { success: false, error: { code: "UNKNOWN", message: "Something went wrong." } };
  }
}

export { VERIFICATION_RADIUS };
