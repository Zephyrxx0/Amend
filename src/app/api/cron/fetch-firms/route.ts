import { NextResponse } from 'next/server';
import { fetchAndCacheFIRMS } from '@/lib/services/sensor.service';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  const authHeader = request.headers.get('Authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const zones = await prisma.zone.findMany();
    let totalHotspots = 0;
    
    for (const zone of zones) {
      const hotspotsFound = await fetchAndCacheFIRMS(zone.id, zone.lat, zone.lng, zone.radius);
      if (hotspotsFound !== null) {
        totalHotspots += hotspotsFound;
      }
    }

    return NextResponse.json({
      success: true,
      processed: zones.length,
      totalHotspotsFound: totalHotspots
    });
  } catch (error) {
    console.error('FIRMS Cron Error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
