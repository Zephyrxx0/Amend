import { describe, it } from "vitest";

describe("verification.service", () => {
  it.todo("upvoteIssue creates an upvote and returns success");
  it.todo("upvoteIssue rejects when user is > 500m from issue");
  it.todo("upvoteIssue auto-transitions to VERIFIED on 3rd unique upvote");
  it.todo("upvoteIssue rejects duplicate upvote with UPVOTE_ALREADY_CAST");
  it.todo("upvoteIssue accepts upvote exactly at 500m boundary");
  it.todo("upvoteIssue rejects upvote at 501m");
});
