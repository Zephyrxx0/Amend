"use server";
import { prisma } from "@/lib/db";
import type { IssueWithCategory, IssueWithUpvotes, NearbyIssue, CreateIssueInput, CreateIssueServiceInput } from "@/types";
import { haversineDistance } from "@/lib/geo";
import { computeSlaDeadline } from "@/lib/constants";
import { awardXPInTx, checkAndAwardBadgesInTx } from "@/lib/services/gamification.service";

/**
 * List issues with optional category filter.
 * D-17: all deselected = show all categories (no filter)
 * Phase 3: includes upvote count and claimedBy info.
 */
export async function listIssues(
  categories?: string[]
): Promise<IssueWithUpvotes[]> {
  const whereFilter =
    categories && categories.length > 0
      ? { category: { slug: { in: categories } } }
      : undefined;

  return prisma.issue.findMany({
    where: whereFilter,
    include: {
      category: true,
      _count: { select: { upvotes: true } },
      claimedBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  }) as unknown as Promise<IssueWithUpvotes[]>;
}

const SEVERITY_MAP: Record<string, number> = {
  Low: 1,
  Medium: 2,
  High: 3,
};

/**
 * Create a new issue from form data.
 * Resolves category name → ID, maps severity string → Int.
 * Sets status to REPORTED (all new issues start here).
 */
export async function createIssue(
  input: CreateIssueServiceInput
): Promise<IssueWithCategory> {
  
  const category = await prisma.category.findFirst({
    where: { name: input.categoryId }, // input.categoryId is the category name string
  });

  if (!category) {
    throw new Error(`Category not found: ${input.categoryId}`);
  }

  const severityNum = SEVERITY_MAP[input.severity] ?? 2;

  const issue = await prisma.$transaction(async (tx) => {
    const created = await tx.issue.create({
      data: {
        title: input.title,
        description: input.description,
        categoryId: category.id,
        photoUrl: input.photoUrl,
        lat: input.lat,
        lng: input.lng,
        reporterId: input.reporterId,
        severity: severityNum,
        status: "REPORTED",
        slaDeadline: computeSlaDeadline(severityNum), // SLA-01: set deadline at creation
      },
      include: { category: true },
    });

    // GAME-01: award +10 XP to reporter
    await awardXPInTx(tx, input.reporterId, 10, "REPORT", created.id);
    await checkAndAwardBadgesInTx(tx, input.reporterId);

    return created;
  });

  return issue as IssueWithCategory;
}

/**
 * Find issues within a radius (meters) of a lat/lng point.
 * Uses bounding box pre-filter + Haversine distance filter.
 * Sorts same-category results first when categoryId is provided (D-16).
 */
export async function findNearbyIssues(
  lat: number,
  lng: number,
  radiusMeters = 100,
  categoryId?: string
): Promise<NearbyIssue[]> {
  // Bounding box pre-filter
  const latDelta = radiusMeters / 111320;
  const lngDelta =
    radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180));

  const candidates = await prisma.issue.findMany({
    where: {
      lat: { gte: lat - latDelta, lte: lat + latDelta },
      lng: { gte: lng - lngDelta, lte: lng + lngDelta },
    },
    include: {
      category: true,
      reporter: { select: { name: true } },
    },
    take: 20,
  });

  // Haversine distance filter
  const nearby: NearbyIssue[] = candidates
    .map((issue) => ({
      ...(issue as unknown as IssueWithCategory),
      distance: haversineDistance(lat, lng, issue.lat, issue.lng),
    }))
    .filter((issue) => issue.distance <= radiusMeters);

  // D-16: sort same-category first, then by distance
  nearby.sort((a, b) => {
    if (categoryId) {
      const aMatch = a.category.name === categoryId ? 0 : 1;
      const bMatch = b.category.name === categoryId ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
    }
    return a.distance - b.distance;
  });

  return nearby;
}
