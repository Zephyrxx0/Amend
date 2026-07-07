import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchAndCacheAQI, fetchAndCacheFIRMS, getLatestSensorData } from '@/lib/services/sensor.service';
import { PrismaClient } from '@prisma/client';

// Mock Prisma
vi.mock('@prisma/client', () => {
  const mPrismaClient = {
    airQualityReading: {
      create: vi.fn(),
      findFirst: vi.fn(),
    },
    fireHotspot: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
  };
  return { 
    PrismaClient: class {
      constructor() { return mPrismaClient; }
    }
  };
});

const prisma = new PrismaClient();

// Mock fetch
global.fetch = vi.fn();

describe('Sensor Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(global, 'setTimeout').mockImplementation((cb: any) => {
      cb();
      return {} as any;
    });
  });

  describe('fetchAndCacheAQI', () => {
    it('fetches and caches AQI data successfully', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          indexes: [{ code: 'uaqi', aqi: 42 }]
        }),
      });

      const result = await fetchAndCacheAQI('zone-1', 19.07, 72.87);
      
      expect(result).toBe(42);
      expect(prisma.airQualityReading.create).toHaveBeenCalledWith({
        data: {
          zoneId: 'zone-1',
          aqi: 42,
        }
      });
    });

    it('returns null and does not throw when fetch fails', async () => {
      (global.fetch as any).mockRejectedValue(new Error('Network error'));

      const result = await fetchAndCacheAQI('zone-1', 19.07, 72.87);
      
      expect(result).toBeNull();
      expect(prisma.airQualityReading.create).not.toHaveBeenCalled();
    });
  });

  describe('fetchAndCacheFIRMS', () => {
    it('parses CSV correctly and caches hotspots', async () => {
      const csvData = `latitude,longitude,brightness
19.1,72.9,310.5
19.2,72.8,312.1`;
      
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => csvData,
      });

      const count = await fetchAndCacheFIRMS('zone-1', 19.07, 72.87, 10);
      
      expect(count).toBe(2);
      expect(prisma.fireHotspot.create).toHaveBeenCalledTimes(2);
    });
  });

  describe('getLatestSensorData', () => {
    it('returns latest data from prisma', async () => {
      (prisma.airQualityReading.findFirst as any).mockResolvedValue({ aqi: 50 });
      (prisma.fireHotspot.findMany as any).mockResolvedValue([{ lat: 19.1, lng: 72.9 }]);

      const data = await getLatestSensorData('zone-1');
      
      expect(data.aqi).toEqual({ aqi: 50 });
      expect(data.hotspots).toHaveLength(1);
    });
  });
});
