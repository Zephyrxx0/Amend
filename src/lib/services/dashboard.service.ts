import { startOfWeek } from "date-fns";
import { prisma } from "@/lib/db";
import { MUMBAI_ZONES, CATEGORIES } from "@/lib/constants";
import type {
  RepairerQueueItem,
  DashboardStats,
  ZoneHealth,
  InsightSnapshot,
} from "@/types";

// ─── Repairer queue ───────────────────────────────────────────────────────────

export async function getRepairerQueue(zone?: string): Promise<RepairerQueueItem[]> {
  const issues = await prisma.issue.findMany({
    where: {
      status: { in: ["VERIFIED", "IN_PROGRESS"] },
      ...(zone && zone !== "All Zones" ? { zone } : {}),
    },
    include: {
      category: true,
      claimedBy: { select: { name: true } },
    },
    orderBy: [
      { slaDeadline: { sort: "asc", nulls: "last" } },
      { severity: "desc" },
    ],
  });

  const now = new Date();
  return issues.map((issue) => {
    const slaHoursRemaining = issue.slaDeadline
      ? (issue.slaDeadline.getTime() - now.getTime()) / (1000 * 60 * 60)
      : null;
    const slaStatus: RepairerQueueItem["slaStatus"] =
      !issue.slaDeadline
        ? "ok"
        : slaHoursRemaining !== null && slaHoursRemaining < 0
        ? "overdue"
        : slaHoursRemaining !== null && slaHoursRemaining < 24
        ? "approaching"
        : "ok";

    return {
      ...(issue as unknown as RepairerQueueItem),
      slaStatus,
      slaHoursRemaining,
    };
  });
}

// ─── Admin stats ──────────────────────────────────────────────────────────────

export async function getAdminStats(): Promise<DashboardStats> {
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 }); // Monday

  const [totalOpen, resolvedThisWeek, overdueCount, resolvedForAvg] =
    await Promise.all([
      prisma.issue.count({ where: { status: { not: "RESOLVED" } } }),
      prisma.issue.count({
        where: { status: "RESOLVED", resolvedAt: { gte: weekStart } },
      }),
      prisma.issue.count({
        where: { status: { not: "RESOLVED" }, slaDeadline: { lt: now } },
      }),
      prisma.issue.findMany({
        where: { status: "RESOLVED", resolvedAt: { not: null } },
        select: { createdAt: true, resolvedAt: true },
      }),
    ]);

  const avgResolutionDays =
    resolvedForAvg.length > 0
      ? resolvedForAvg.reduce((sum, i) => {
          const days =
            (i.resolvedAt!.getTime() - i.createdAt.getTime()) /
            (1000 * 60 * 60 * 24);
          return sum + days;
        }, 0) / resolvedForAvg.length
      : null;

  return {
    totalOpen,
    resolvedThisWeek,
    avgResolutionDays: avgResolutionDays !== null ? Math.round(avgResolutionDays * 10) / 10 : null,
    overdueCount,
  };
}

// ─── Civic health score ───────────────────────────────────────────────────────

function scoreLabel(score: number): ZoneHealth["label"] {
  if (score >= 80) return "Good";
  if (score >= 60) return "Adequate";
  if (score >= 40) return "Fair";
  return "Poor";
}

export async function getCivicHealthScore(): Promise<ZoneHealth[]> {
  const now = new Date();
  const results: ZoneHealth[] = [];

  for (const zone of MUMBAI_ZONES) {
    const [openIssues, resolvedCount] = await Promise.all([
      prisma.issue.findMany({
        where: { zone, status: { not: "RESOLVED" } },
        select: { severity: true, slaDeadline: true },
      }),
      prisma.issue.count({ where: { zone, status: "RESOLVED" } }),
    ]);

    const openCount = openIssues.length;
    const overdueCount = openIssues.filter(
      (i) => i.slaDeadline != null && i.slaDeadline < now
    ).length;
    const avgSeverity =
      openCount > 0
        ? openIssues.reduce((s, i) => s + i.severity, 0) / openCount
        : 2;

    const score = Math.max(
      0,
      Math.min(
        100,
        Math.round(100 - openCount * 5 - overdueCount * 10 - avgSeverity * 3)
      )
    );

    results.push({
      zone,
      openCount,
      overdueCount,
      resolvedCount,
      score,
      label: scoreLabel(score),
    });
  }

  return results.sort((a, b) => a.score - b.score);
}

// ─── Role promotion ───────────────────────────────────────────────────────────

export async function promoteToRepairer(
  userId: string,
  adminId: string
): Promise<{ success: boolean; error?: { code: string; message: string } }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  if (!user) {
    return { success: false, error: { code: "NOT_FOUND", message: "User not found." } };
  }
  if (user.role !== "CITIZEN") {
    return {
      success: false,
      error: { code: "INVALID_ROLE", message: "Can only promote CITIZEN users." },
    };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { role: "REPAIRER" },
  });

  return { success: true };
}

// ─── Insight snapshot ─────────────────────────────────────────────────────────

export async function buildInsightSnapshot(): Promise<InsightSnapshot> {
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const prevWeekStart = new Date(weekStart.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalOpen,
    totalOverdue,
    allResolved,
    prevWeekResolved,
  ] = await Promise.all([
    prisma.issue.count({ where: { status: { not: "RESOLVED" } } }),
    prisma.issue.count({ where: { status: { not: "RESOLVED" }, slaDeadline: { lt: now } } }),
    prisma.issue.findMany({
      where: { status: "RESOLVED", resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true },
    }),
    prisma.issue.findMany({
      where: { status: "RESOLVED", resolvedAt: { gte: prevWeekStart, lt: weekStart } },
      select: { createdAt: true, resolvedAt: true },
    }),
  ]);

  const calcAvg = (issues: { createdAt: Date; resolvedAt: Date | null }[]) =>
    issues.length > 0
      ? issues.reduce(
          (s, i) =>
            s + (i.resolvedAt!.getTime() - i.createdAt.getTime()) / (1000 * 60 * 60 * 24),
          0
        ) / issues.length
      : null;

  const byZone = await Promise.all(
    MUMBAI_ZONES.map(async (zone) => {
      const issues = await prisma.issue.findMany({
        where: { zone, status: { not: "RESOLVED" } },
        select: { severity: true, slaDeadline: true },
      });
      return {
        zone,
        open: issues.length,
        overdue: issues.filter((i) => i.slaDeadline != null && i.slaDeadline < now).length,
        avgSeverity: issues.length > 0 ? issues.reduce((s, i) => s + i.severity, 0) / issues.length : 2,
      };
    })
  );

  const byCategory = await Promise.all(
    CATEGORIES.map(async (cat) => {
      const [openCount, resolved] = await Promise.all([
        prisma.issue.count({ where: { category: { name: cat.name }, status: { not: "RESOLVED" } } }),
        prisma.issue.findMany({
          where: { category: { name: cat.name }, status: "RESOLVED", resolvedAt: { not: null } },
          select: { createdAt: true, resolvedAt: true },
        }),
      ]);
      return { category: cat.name, count: openCount, avgResolutionDays: calcAvg(resolved) };
    })
  );

  return {
    totalOpen,
    totalOverdue,
    byZone,
    byCategory,
    avgResolutionDaysAll: calcAvg(allResolved),
    avgResolutionDaysPreviousWeek: calcAvg(prevWeekResolved),
  };
}
