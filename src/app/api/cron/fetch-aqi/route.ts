import { NextResponse } from 'next/server';
import { fetchAndCacheAQI } from '@/lib/services/sensor.service';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
