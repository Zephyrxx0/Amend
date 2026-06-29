# Amend

A hyperlocal civic issue tracker where citizens report problems, the community upvotes them, and repairers resolve them — all surfaced through a living city heatmap.

## Language

**Issue**:
A reported civic problem at a specific location. The core domain entity.
_Avoid_: Report (as a noun), ticket, complaint

**Report** (verb):
The act of a citizen submitting an Issue.
_Avoid_: Submit, file, create

**Upvote** (verb):
The act of a citizen confirming an Issue is real. 3 upvotes from users within 500m of the Issue location auto-transitions the Issue to Verified status. An Admin may bypass the upvote requirement and manually promote an Issue to Verified.
_Avoid_: Verify (as an action), confirm, endorse

**Claim** (verb):
The act of a repairer taking ownership of an Issue. Claiming auto-transitions the Issue to In Progress. Only one repairer can claim an Issue at a time. A repairer must claim an Issue before resolving it.
_Avoid_: Assign, take, own

**Unclaim** (verb):
The act of a repairer releasing their claim on an Issue, reveriting it from In Progress back to Verified.
_Avoid_: Release, unassign, drop

**Resolve** (verb):
The act of a repairer closing a claimed Issue after fixing it. Requires a resolution photo. AI compares the original photo against the resolution photo to verify the fix before allowing the Issue to transition to Resolved status.
_Avoid_: Close, fix, complete

**Citizen**:
A user who reports and upvotes Issues. The default role.
_Avoid_: User, resident, reporter (as a noun)

**Repairer**:
A user who claims and resolves Issues. Has all Citizen permissions plus status management.
_Avoid_: Field agent, worker, assignee

**Admin**:
A user who manages roles, configures SLAs, and accesses AI insights. Has all Repairer permissions.
_Avoid_: Moderator, manager

**Complaint Letter**:
An AI-generated formal letter auto-populated with Issue details, location, and duration. Addressed to a municipal authority. Available on any Verified, Overdue Issue. Stored as part of the Issue record. Regenerated on each request; the latest replaces the prior.

**SLA**:
A resolution-time expectation configured per category and severity (e.g., Road Damage + Critical = 48h). Set by Admin. Each Issue's `slaDeadline` is computed at report time as `createdAt + SLA[category][severity]`.

**Overdue**:
An Issue whose `slaDeadline` has passed and is not yet Resolved. Overdue Issues are highlighted in red on the map and in the Repairer dashboard.

**Reopen** (verb):
The act of returning a Resolved Issue to Verified status when the fix fails or the problem recurs. Available to the original reporter, the resolving Repairer, and Admin.
_Avoid_: Re-activate, un-resolve

**Badge**:
A cosmetic achievement earned for hitting participation milestones. Distinct badge pools exist for Citizens (e.g., reporting milestones, upvote count) and Repairers (e.g., issues resolved, categories fixed). Displayed on the Profile. Badges never gate actions or alter system behavior.

**Zone**:
A geographic grid cell on the city map with computed metrics. Each Zone has a Civic Health Score, open issue count, and dominant category. Zones are computed from Issue data, not stored.
_Avoid_: Grid cell, region, hotspot

**Civic Health Score**:
A 0-100 score computed per Zone from its open Issue count, their severity weights, and overdue penalty. Green (80-100), Yellow (50-79), Orange (20-49), Red (0-19). Computed, not stored.
