# Mandatory Claim + AI-Verified Resolve for the Issue lifecycle

The Issue status flow requires a Repairer to **Claim** an Issue before it can enter In Progress, and to submit a resolution photo that is AI-compared against the original photo before the Issue can transition to Resolved. This was chosen over the simpler alternative of letting Repairers mark Issues Resolved directly.

**Considered Options:**
- **Simple toggle** — Repairer clicks "Resolve" on any Verified issue, no claim, no photo verification. Fastest UX, least data integrity.
- **Claim only** — Repairer must claim before resolving, but no photo comparison. Pure ownership tracking.
- **Mandatory Claim + AI photo verification (chosen)** — Full chain: claim → In Progress → fix → upload resolution photo → AI compares before/after → Resolved.

**Why this was chosen:** The Claim prevents two repairers from unknowingly working the same Issue. The AI photo comparison prevents fraudulent or incomplete resolutions, making the system's Resolved data trustworthy for the heatmap and Civic Health Score. A hyperlocal civic platform's credibility depends on trust — fake resolutions would poison the map, demoralize reporters, and make the product useless.

**Consequences:** Every Resolve action incurs an AI API call. The status flow is more complex (must handle Unclaim to revert). Repairer onboarding requires understanding the Claim-first constraint.
