import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const GOOGLE_AQI_API_KEY = process.env.GOOGLE_AQI_API_KEY || '';
const FIRMS_MAP_KEY = process.env.FIRMS_MAP_KEY || '';

/**
 * Basic exponential backoff fetch wrapper.
 */
async function fetchWithBackoff(url: string, options: RequestInit, retries = 3, backoff = 1000): Promise<Response> {
  try {
    const res = await fetch(url, options);
    if (res.status === 429 && retries > 0) {
      console.warn(`Rate limit hit, retrying in ${backoff}ms...`);
      await new Promise((resolve) => setTimeout(resolve, backoff));
      return fetchWithBackoff(url, options, retries - 1, backoff * 2);
    }
    return res;
  } catch (err) {
    if (retries > 0) {
      console.warn(`Fetch error, retrying in ${backoff}ms...`, err);
      await new Promise((resolve) => setTimeout(resolve, backoff));
      return fetchWithBackoff(url, options, retries - 1, backoff * 2);
    }
    throw err;
  }
}

export async function fetchAndCacheAQI(zoneId: string, lat: number, lng: number) {
  try {
    const url = `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${GOOGLE_AQI_API_KEY}`;
    
    const body = {
      location: {
        latitude: lat,
        longitude: lng,
      },
    };

    const res = await fetchWithBackoff(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`Google AQI API error: ${res.status} ${res.statusText}`);
    }

    const data = await res.json();
    
    // Fallback AQI parsing logic based on standard response
    const aqiIndex = data.indexes?.find((i: any) => i.code === 'uaqi');
    const aqi = aqiIndex?.aqi ?? 0;

    await prisma.airQualityReading.create({
      data: {
        zoneId,
        aqi,
      },
    });

    return aqi;
  } catch (error) {
    console.error('Error fetching/caching AQI:', error);
    // Allow stale data to persist by not deleting old entries and returning null
    return null;
  }
}

export async function fetchAndCacheFIRMS(zoneId: string, lat: number, lng: number, radius: number) {
  try {
    // Note: NASA FIRMS area API (simplified bounding box or circular)
    // Here we approximate a bounding box fetch or point fetch. 
    // FIRMS requires Source, day range. For simplicity, we assume VIIRS_SNPP_NRT, 1 day.
    const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${FIRMS_MAP_KEY}/VIIRS_SNPP_NRT/${lng},${lat},10/1`;
    
    const res = await fetchWithBackoff(url, { method: 'GET' });

    if (!res.ok) {
      throw new Error(`FIRMS API error: ${res.status} ${res.statusText}`);
    }

    const csv = await res.text();
    const rows = csv.split('\n').slice(1).filter(r => r.trim() !== '');

    let hotspotsFound = 0;

    for (const row of rows) {
      const cols = row.split(',');
      if (cols.length >= 2) {
        const hotspotLat = parseFloat(cols[0]);
        const hotspotLng = parseFloat(cols[1]);
        const brightness = parseFloat(cols[2]) || null;
        
        await prisma.fireHotspot.create({
          data: {
            zoneId,
            lat: hotspotLat,
            lng: hotspotLng,
            intensity: brightness,
          }
        });
        hotspotsFound++;
      }
    }

    return hotspotsFound;
  } catch (error) {
    console.error('Error fetching/caching FIRMS:', error);
    return null;
  }
}

export async function getLatestSensorData(zoneId: string) {
  const latestAQI = await prisma.airQualityReading.findFirst({
    where: { zoneId },
    orderBy: { createdAt: 'desc' },
  });

  const latestHotspots = await prisma.fireHotspot.findMany({
    where: { 
      zoneId,
      // optionally limit to recent ones, e.g., last 24h
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    },
    orderBy: { createdAt: 'desc' },
  });

  return {
    aqi: latestAQI,
    hotspots: latestHotspots,
  };
}
