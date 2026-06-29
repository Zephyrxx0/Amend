import { describe, it } from "vitest";

describe("status.service", () => {
  it.todo("canTransition allows REPORTED → VERIFIED");
  it.todo("canTransition allows VERIFIED → IN_PROGRESS");
  it.todo("canTransition allows IN_PROGRESS → RESOLVED");
  it.todo("canTransition allows IN_PROGRESS → VERIFIED (unclaim)");
  it.todo("canTransition allows RESOLVED → VERIFIED (reopen per ADR-0002)");
  it.todo("canTransition rejects invalid transitions");
  it.todo("guardClaim rejects citizen role");
  it.todo("guardClaim rejects when issue not VERIFIED");
  it.todo("guardClaim rejects when already claimed by another repairer");
  it.todo("guardClaim allows when repairer and issue is VERIFIED");
  it.todo("claimIssue succeeds for unclaimed VERIFIED issue");
  it.todo("unclaimIssue reverts IN_PROGRESS → VERIFIED and clears claimedBy");
  it.todo("resolveIssue creates status history with aiResult metadata");
  it.todo("reopenIssue transitions RESOLVED → VERIFIED");
  it.todo("reopenIssue preserves upvote count after reopen");
  it.todo("resolveIssue records StatusHistory entry with actor and timestamp");
  it.todo("adminVerify transitions REPORTED → VERIFIED immediately");
});
