import { IssueStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { WeightedPoint } from "@/types";

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Compute weighted heatmap points from all issues.
 * Weight encodes the amber intensity curve per D-13/D-14:
 * - 1-2 issues at a location ≈ 20% opacity
 * - 3-5 issues ≈ 50%
 * - 6+ issues ≈ full saturation
 *
 * Weight formula (per issue):
 *   base = 1.0
 *   + ageFactor: linear 0→2.0 over 30 days (capped)
 *   - 2.0 if RESOLVED (cooling per MAP-05)
 *   + 1.0 if REPORTED && age > 7 days (aged unreported intensifies)
 * Clamped to [0.1, 5.0]
 */
export async function computeWeightedPoints(): Promise<WeightedPoint[]> {
  const issues = await prisma.issue.findMany({
    select: { id: true, lat: true, lng: true, status: true, createdAt: true, slaDeadline: true },
  });

  const now = Date.now();
  const nowDate = new Date();

  return issues.map((issue) => {
    const ageDays = (now - issue.createdAt.getTime()) / MS_PER_DAY;
    const ageFactor = Math.min(ageDays / 30, 1.0) * 2.0;

    const resolvedCooling = issue.status === IssueStatus.RESOLVED ? 2.0 : 0;
    const overdueIntensify =
      issue.status === IssueStatus.REPORTED && ageDays > 7 ? 1.0 : 0;
    // D-04: SLA breach adds urgency to heatmap
    const overdueWeight =
      issue.slaDeadline != null &&
      nowDate > issue.slaDeadline &&
      issue.status !== IssueStatus.RESOLVED
        ? 1.0
        : 0;

    const raw = 1.0 + ageFactor + overdueIntensify + overdueWeight - resolvedCooling;
    const weight = Math.max(0.1, Math.min(5.0, raw));

    // deck.gl HeatmapLayer getPosition expects [lng, lat] (GeoJSON convention)
    return { lng: issue.lng, lat: issue.lat, weight };
  });
}
