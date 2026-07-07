import { prisma } from '@/lib/db';
import type { PssResult } from '@/types';
import { sendPushToZoneFollowers } from "@/lib/services/notification.service";

export function normalizeAQI(aqi: number): number {
  if (aqi <= 0) return 0;
  if (aqi <= 50) return aqi * 0.5;
  if (aqi <= 100) return 25 + (aqi - 50) * 0.5;
  if (aqi <= 150) return 50 + (aqi - 100) * 0.5;
  return Math.min(100, 75 + (aqi - 150) * (25 / 350));
}

export function normalizeFIRMS(hotspots: { intensity: number | null }[]): number {
  if (hotspots.length === 0) return 0;
  const sum = hotspots.reduce((acc, h) => acc + (h.intensity ?? 0), 0);
  const avgBrightness = sum / hotspots.length;
  const raw = hotspots.length * avgBrightness;
  return Math.min(100, Math.round(raw / 18));
}

export function normalizeCitizenDensity(openIssueCount: number, zoneRadiusMeters: number): number {
  if (openIssueCount === 0) return 0;
  const areaSqKm = Math.PI * Math.pow(zoneRadiusMeters / 1000, 2);
  const density = openIssueCount / areaSqKm;
  return Math.min(100, Math.round(density * 97));
}

export function countElevatedSignals(aqi: number, hotspotCount: number, openIssues: number): number {
  let count = 0;
  if (aqi > 100) count++;
  if (hotspotCount > 0) count++;
  if (openIssues > 5) count++;
  return count;
}

export async function computePss(zoneId: string): Promise<PssResult> {
  const zone = await prisma.zone.findUnique({
    where: { id: zoneId }
  });

  if (!zone) {
    throw new Error(`Zone with ID ${zoneId} not found`);
  }

  const [aqiReading, hotspots, openIssuesCount] = await Promise.all([
    prisma.airQualityReading.findFirst({
      where: { zoneId },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.fireHotspot.findMany({
      where: {
        zoneId,
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
      }
    }),
    prisma.issue.count({
      where: {
        zone: zone.name,
        status: { not: 'RESOLVED' }
      }
    })
  ]);

  const rawAqi = aqiReading?.aqi ?? 0;
  const rawHotspotCount = hotspots.length;

  const aqiNormalized = normalizeAQI(rawAqi);
  const firmsNormalized = normalizeFIRMS(hotspots);
  const citizenNormalized = normalizeCitizenDensity(openIssuesCount, zone.radius);

  const pss = Math.round(citizenNormalized * 0.5 + aqiNormalized * 0.25 + firmsNormalized * 0.25);
  const elevatedCount = countElevatedSignals(rawAqi, rawHotspotCount, openIssuesCount);

  const triggered = pss > 65 && elevatedCount >= 2;

  return {
    pss,
    breakdown: {
      citizen: citizenNormalized,
      aqi: aqiNormalized,
      firms: firmsNormalized
    },
    signals: {
      aqi: rawAqi,
      hotspotCount: rawHotspotCount,
      openIssues: openIssuesCount
    },
    triggered
  };
}

export async function checkAndTriggerAlert(zoneId: string): Promise<void> {
  const result = await computePss(zoneId);

  if (!result.triggered) {
    return;
  }

  const recentAlert = await prisma.municipalAlert.findFirst({
    where: {
      zoneId,
      status: 'TRIGGERED',
      createdAt: { gte: new Date(Date.now() - 6 * 60 * 60 * 1000) }
    }
  });

  if (recentAlert) {
    return;
  }

  await prisma.municipalAlert.create({
    data: {
      zoneId,
      pssAtTrigger: result.pss,
      status: 'TRIGGERED'
    }
  });

  console.log(`[PSS] Alert created for zone ${zoneId}: PSS=${result.pss}`);

  const zone = await prisma.zone.findUnique({
    where: { id: zoneId },
    select: { name: true, lat: true, lng: true },
  });
  if (zone) {
    void sendPushToZoneFollowers(zoneId, {
      title: `Alert: ${zone.name}`,
      body: `PSS ${result.pss} — Municipal alert triggered for this zone.`,
      icon: "/icon.png",
      badge: "/badge.png",
      data: { url: "/admin?tab=alerts" },
    });
  }
}
