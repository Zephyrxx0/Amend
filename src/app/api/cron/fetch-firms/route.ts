import { NextResponse } from 'next/server';
import { fetchAndCacheFIRMS } from '@/lib/services/sensor.service';
import { prisma } from '@/lib/db';
import { checkAndTriggerAlert } from '@/lib/services/pss.service';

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
        await checkAndTriggerAlert(zone.id);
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
