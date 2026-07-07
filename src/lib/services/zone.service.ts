import { prisma } from "@/lib/db";
import { getCivicHealthScore } from "./dashboard.service";
import type { ZoneSummary, ZoneAqiReading, FirmsHotspot } from "@/types";

function aqiCategory(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  return "Very Unhealthy";
}

export async function getZonesForRendering(): Promise<ZoneAqiReading[]> {
  const zones = await prisma.zone.findMany();
  // Build array — for each zone, get latest AQI reading
  const results: ZoneAqiReading[] = await Promise.all(
    zones.map(async (zone) => {
      const latestReading = await prisma.airQualityReading.findFirst({
        where: { zoneId: zone.id },
        orderBy: { createdAt: "desc" },
      });
      return {
        zoneId: zone.id,
        zoneName: zone.name,
        lat: zone.lat,
        lng: zone.lng,
        radius: zone.radius,
        aqi: latestReading?.aqi ?? 0,
        updatedAt: latestReading?.createdAt.toISOString() ?? new Date().toISOString(),
      };
    })
  );
  return results;
}

export async function getZoneSummary(zoneId: string): Promise<ZoneSummary | null> {
  const [zone, aqiReading, hotspots, healthScores] = await Promise.all([
    prisma.zone.findUnique({ where: { id: zoneId } }),
    prisma.airQualityReading.findFirst({
      where: { zoneId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.fireHotspot.findMany({
      where: {
        zoneId,
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
      orderBy: { intensity: "desc" },
      take: 5,
    }),
    getCivicHealthScore(),
  ]);

  if (!zone) return null;

  const health = healthScores.find((h) => h.zone === zone.name);

  return {
    id: zone.id,
    name: zone.name,
    lat: zone.lat,
    lng: zone.lng,
    radius: zone.radius,
    aqi: aqiReading
      ? {
          value: aqiReading.aqi,
          category: aqiCategory(aqiReading.aqi),
          updatedAt: aqiReading.createdAt.toISOString(),
        }
      : null,
    hotspotCount: hotspots.length,
    hottestIntensity: hotspots[0]?.intensity ?? null,
    openIssueCount: health?.openCount ?? 0,
    civicHealthScore: health?.score ?? null,
    civicHealthLabel: health?.label ?? null,
    lastUpdated:
      aqiReading?.createdAt.toISOString() ?? hotspots[0]?.createdAt.toISOString() ?? null,
  };
}

export async function getFirmsHotspots(): Promise<FirmsHotspot[]> {
  const hotspots = await prisma.fireHotspot.findMany({
    where: {
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return hotspots.map((h) => ({
    id: h.id,
    lat: h.lat,
    lng: h.lng,
    intensity: h.intensity,
    zoneId: h.zoneId,
    timestamp: h.createdAt.toISOString(),
  }));
}
