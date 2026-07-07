import { NextResponse } from 'next/server';
import { fetchAndCacheAQI } from '@/lib/services/sensor.service';
import { prisma } from '@/lib/db';
import { checkAndTriggerAlert } from '@/lib/services/pss.service';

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
