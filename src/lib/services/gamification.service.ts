import { logError } from "@/lib/logger";
import { Prisma, XPSource } from "@prisma/client";
import { prisma } from "@/lib/db";
import { BADGE_DEFINITIONS } from "@/lib/constants";
import type { LeaderboardEntry } from "@/types";

// ─── Internal: XP award within an existing transaction ───────────────────────

export async function awardXPInTx(
  tx: Prisma.TransactionClient,
  userId: string,
  amount: number,
  source: XPSource,
  issueId?: string | null
): Promise<number> {
  const updated = await tx.user.update({
    where: { id: userId },
    data: { xp: { increment: amount } },
    select: { xp: true },
  });
  await tx.xPHistory.create({
    data: { userId, amount, source, issueId: issueId ?? null },
  });
  return updated.xp;
}

// ─── Public: standalone XP award ─────────────────────────────────────────────

export async function awardXP(
  userId: string,
  amount: number,
  source: XPSource,
  issueId?: string | null
): Promise<{ success: boolean; newXp?: number; error?: string }> {
  try {
    const newXp = await prisma.$transaction((tx) =>
      awardXPInTx(tx, userId, amount, source, issueId)
    );
    return { success: true, newXp };
  } catch (err) {
    logError("[gamification.service] awardXP failed:", err);
    return { success: false, error: (err as Error).message };
  }
}

// ─── Badge seeding ────────────────────────────────────────────────────────────

let badgesSeeded = false;

export async function seedBadges(): Promise<void> {
  for (const badge of BADGE_DEFINITIONS) {
    await prisma.badge.upsert({
      where: { name: badge.name },
      update: { description: badge.description, pool: badge.pool, threshold: badge.threshold, icon: badge.icon },
      create: { name: badge.name, description: badge.description, pool: badge.pool, threshold: badge.threshold, icon: badge.icon },
    });
  }
}

export async function ensureBadgesSeeded(): Promise<void> {
  if (badgesSeeded) return;
  await seedBadges();
  badgesSeeded = true;
}

// ─── Badge checking ───────────────────────────────────────────────────────────

export async function checkAndAwardBadgesInTx(
  tx: Prisma.TransactionClient,
  userId: string
): Promise<{ earned: string[] }> {
  const [user, reportCount, upvoteCount, resolveCount, existingBadges] = await Promise.all([
    tx.user.findUnique({ where: { id: userId }, select: { xp: true } }),
    tx.issue.count({ where: { reporterId: userId } }),
    tx.upvote.count({ where: { userId } }),
    tx.statusHistory.count({ where: { changedById: userId, toStatus: "RESOLVED" } }),
    tx.userBadge.findMany({ where: { userId }, select: { badge: { select: { name: true } } } }),
  ]);

  const earned: string[] = [];
  const existingNames = new Set(existingBadges.map((ub) => ub.badge.name));
  const xp = user?.xp ?? 0;

  const thresholdsMet: Record<string, boolean> = {
    "Road Watcher": reportCount >= 5,
    "Water Guardian": upvoteCount >= 10,
    "Community Hero": xp >= 50,
    "City Fixer": resolveCount >= 3,
  };

  for (const badge of BADGE_DEFINITIONS) {
    if (existingNames.has(badge.name)) continue;
    if (!thresholdsMet[badge.name]) continue;

    const dbBadge = await tx.badge.findUnique({ where: { name: badge.name } });
    if (!dbBadge) continue;

    try {
      await tx.userBadge.create({ data: { userId, badgeId: dbBadge.id } });
      earned.push(badge.name);
    } catch (err: unknown) {
      // P2002 = already exists (race condition) — skip silently
      const prismaErr = err as { code?: string };
      if (prismaErr?.code !== "P2002") throw err;
    }
  }

  return { earned };
}

export async function checkAndAwardBadges(userId: string): Promise<{ earned: string[] }> {
  return prisma.$transaction((tx) => checkAndAwardBadgesInTx(tx, userId));
}

// ─── Leaderboard ─────────────────────────────────────────────────────────────

export async function getLeaderboard(
  period: "weekly" | "all-time",
  zone?: string | null,
  limit = 20
): Promise<LeaderboardEntry[]> {
  if (period === "all-time") {
    const whereXp = zone
      ? {
          xp: { gt: 0 },
          xpHistory: { some: { issue: { zone } } },
        }
      : { xp: { gt: -1 } }; // fetch all users (including 0 XP)

    const users = await prisma.user.findMany({
      where: whereXp,
      orderBy: { xp: "desc" },
      take: limit,
      select: {
        id: true,
        name: true,
        image: true,
        role: true,
        xp: true,
        userBadges: { include: { badge: { select: { name: true, icon: true } } } },
      },
    });

    return users.map((u) => ({
      userId: u.id,
      name: u.name,
      image: u.image,
      role: u.role,
      xp: u.xp,
      badges: u.userBadges.map((ub) => ({ name: ub.badge.name, icon: ub.badge.icon })),
    }));
  }

  // Weekly: aggregate XP from last 7 days
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  type WeeklyRow = { userId: string; weeklyXp: bigint };

  let rows: WeeklyRow[];

  if (zone) {
    rows = await prisma.$queryRaw<WeeklyRow[]>`
      SELECT xh."userId", SUM(xh.amount)::int AS "weeklyXp"
      FROM "XPHistory" xh
      LEFT JOIN "Issue" i ON xh."issueId" = i.id
      WHERE xh."createdAt" > ${sevenDaysAgo}
        AND (i.zone = ${zone} OR xh."issueId" IS NULL)
      GROUP BY xh."userId"
      ORDER BY "weeklyXp" DESC
      LIMIT ${limit}
    `;
  } else {
    rows = await prisma.$queryRaw<WeeklyRow[]>`
      SELECT "userId", SUM(amount)::int AS "weeklyXp"
      FROM "XPHistory"
      WHERE "createdAt" > ${sevenDaysAgo}
      GROUP BY "userId"
      ORDER BY "weeklyXp" DESC
      LIMIT ${limit}
    `;
  }

  if (rows.length === 0) return [];

  const userIds = rows.map((r) => r.userId);
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: {
      id: true, name: true, image: true, role: true,
      userBadges: { include: { badge: { select: { name: true, icon: true } } } },
    },
  });

  const userMap = new Map(users.map((u) => [u.id, u]));

  return rows
    .map((row) => {
      const u = userMap.get(row.userId);
      if (!u) return null;
      return {
        userId: u.id,
        name: u.name,
        image: u.image,
        role: u.role as string,
        xp: Number(row.weeklyXp),
        badges: u.userBadges.map((ub) => ({ name: ub.badge.name, icon: ub.badge.icon })),
      } satisfies LeaderboardEntry;
    })
    .filter((e) => e !== null) as LeaderboardEntry[];
}

// ─── User profile ─────────────────────────────────────────────────────────────

export async function getUserProfile(userId: string): Promise<{ xp: number; badges: { name: string; icon: string }[] } | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      xp: true,
      userBadges: { include: { badge: { select: { name: true, icon: true } } } },
    },
  });

  if (!user) return null;
  return {
    xp: user.xp,
    badges: user.userBadges.map((ub) => ({ name: ub.badge.name, icon: ub.badge.icon })),
  };
}
