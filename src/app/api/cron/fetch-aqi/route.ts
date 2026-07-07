import { NextResponse } from 'next/server';
import { fetchAndCacheAQI } from '@/lib/services/sensor.service';
import { prisma } from '@/lib/db';
import { checkAndTriggerAlert } from '@/lib/services/pss.service';
import { sendPushToZoneFollowers } from "@/lib/services/notification.service";
import { sendAQISpikeEmail } from "@/lib/services/email.service";
import { AQI_SPIKE_THRESHOLD, AQI_SPIKE_COOLDOWN_HOURS, aqiCategory } from "@/lib/constants";

export async function GET(request: Request) {
  const authHeader = request.headers.get('Authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const zones = await prisma.zone.findMany();
    let successCount = 0;
    
    for (const zone of zones) {
      const aqi = await fetchAndCacheAQI(zone.id, zone.lat, zone.lng);
      if (aqi !== null) {
        successCount++;
        await checkAndTriggerAlert(zone.id);

        // ─── AQI Spike Detection (Phase 13) ─────────────────────────────────
        const previousReading = await prisma.airQualityReading.findFirst({
          where: { zoneId: zone.id },
          orderBy: { createdAt: "desc" },
          skip: 1,
        });

        if (previousReading) {
          const prevAqi = previousReading.aqi;
          if (prevAqi <= AQI_SPIKE_THRESHOLD && aqi > AQI_SPIKE_THRESHOLD) {
            const cooldownStart = new Date(Date.now() - AQI_SPIKE_COOLDOWN_HOURS * 60 * 60 * 1000);
            const recentSpike = await prisma.airQualityReading.findFirst({
              where: {
                zoneId: zone.id,
                createdAt: { gte: cooldownStart },
                aqi: { gt: AQI_SPIKE_THRESHOLD },
              },
              orderBy: { createdAt: "desc" },
              skip: 1,
            });

            if (!recentSpike) {
              const category = aqiCategory(aqi);
              void sendPushToZoneFollowers(zone.id, {
                title: `AQI Alert: ${zone.name}`,
                body: `AQI is now ${aqi} — ${category}`,
                icon: "/icon.png",
                badge: "/badge.png",
                data: { url: `/?lat=${zone.lat}&lng=${zone.lng}` },
              });

              const followers = await prisma.followedZone.findMany({
                where: { zoneId: zone.id },
                include: { user: { select: { email: true, name: true } } },
              });
              const mapUrl = `/?lat=${zone.lat}&lng=${zone.lng}`;
              for (const follower of followers) {
                if (follower.user.email) {
                  void sendAQISpikeEmail({
                    toEmail: follower.user.email,
                    userName: follower.user.name ?? "Citizen",
                    zoneName: zone.name,
                    aqi,
                    category,
                    mapUrl,
                  });
                }
              }
            }
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      processed: zones.length,
      successfulFetches: successCount
    });
  } catch (error) {
    console.error('AQI Cron Error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
