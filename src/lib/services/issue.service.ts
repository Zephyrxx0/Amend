import { prisma } from "@/lib/db";
import type { IssueWithCategory } from "@/types";

/**
 * List issues with optional category filter.
 * D-17: all deselected = show all categories (no filter)
 */
export async function listIssues(
  categories?: string[]
): Promise<IssueWithCategory[]> {
  const whereFilter =
    categories && categories.length > 0
      ? { category: { slug: { in: categories } } }
      : undefined;

  return prisma.issue.findMany({
    where: whereFilter,
    include: { category: true },
    orderBy: { createdAt: "desc" },
  }) as Promise<IssueWithCategory[]>;
}
