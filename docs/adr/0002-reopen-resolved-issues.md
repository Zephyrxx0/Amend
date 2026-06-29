# Reopen resolved Issues

A Resolved Issue can be returned to **Verified** status when the fix fails or the problem recurs. Reopening is available to the original reporter, the Repairer who resolved it, and any Admin.

**Considered Options:**
- **Final state (rejected)** — Once Resolved, always Resolved. If the problem recurs, citizens must report a new Issue. Keeps data simple but punishes citizens and inflates issue counts.
- **Reopen to Reported** — Resolved → Reported. Loses the verification history already earned.
- **Reopen to Verified (chosen)** — Resolved → Verified. Preserves community verification so the Issue re-enters the repair queue immediately without needing 3 new upvotes.

**Why this was chosen:** A civic issue tracker must handle failed fixes — potholes reappear, streetlights fail again, waterlogging returns in the next monsoon. Requiring a fresh report every time erodes trust in the system and penalizes citizens who already did the right thing. Reopening to Verified (not Reported) preserves the community's prior verification, so repairers see it back in their queue without delay.

**Consequences:** Repairer dashboard must distinguish "reopened" from "newly verified" (e.g., a reopened tag or visual indicator). The Civic Health Score for the zone should reflect the reopened status immediately (score drops back down). The status history on the Issue should record the reopen event with `changedBy` and a note.
