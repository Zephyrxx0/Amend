import { prisma } from '@/lib/db';
import { logError } from '@/lib/logger';
import type { ZoneAnalyticsResponse } from '@/types';

export async function getZoneAnalytics(zoneId: string): Promise<ZoneAnalyticsResponse> {
  try {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [aqiReadings, zone] = await Promise.all([
      prisma.airQualityReading.findMany({
        where: {
          zoneId,
          createdAt: { gte: twentyFourHoursAgo },
        },
        orderBy: { createdAt: 'asc' },
        select: { aqi: true, createdAt: true },
      }),
      prisma.zone.findUnique({
        where: { id: zoneId },
        select: { name: true },
      }),
    ]);

    const recentIssues = await prisma.issue.findMany({
      where: {
        zone: zone?.name ?? '',
        createdAt: { gte: twentyFourHoursAgo },
      },
      select: { createdAt: true },
    });

    // Bucket issues by hour
    const hourBuckets: Record<string, number> = {};
    for (const issue of recentIssues) {
      const hourKey = issue.createdAt.toISOString().slice(0, 13);
      hourBuckets[hourKey] = (hourBuckets[hourKey] ?? 0) + 1;
    }

    return {
      aqiReadings: aqiReadings.map((r) => ({ date: r.createdAt, value: r.aqi })),
      reportTimeline: Object.entries(hourBuckets)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([hour, count]) => ({ hour, count })),
    };
  } catch (error) {
    logError('Failed to get zone analytics', error as Error);
    throw error;
  }
}
