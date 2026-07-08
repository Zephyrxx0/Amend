/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  normalizeAQI,
  normalizeFIRMS,
  normalizeCitizenDensity,
  countElevatedSignals,
  computePss,
  checkAndTriggerAlert
} from '../pss.service';
import { prisma } from '@/lib/db';

vi.mock('@/lib/db', () => ({
  prisma: {
    zone: { findUnique: vi.fn() },
    airQualityReading: { findFirst: vi.fn() },
    fireHotspot: { findMany: vi.fn() },
    issue: { count: vi.fn() },
    municipalAlert: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  },
}));

describe('pss.service normalizations', () => {
  it('normalizeAQI', () => {
    expect(normalizeAQI(0)).toBe(0);
    expect(normalizeAQI(25)).toBe(12.5);
    expect(normalizeAQI(50)).toBe(25);
    expect(normalizeAQI(75)).toBe(37.5);
    expect(normalizeAQI(100)).toBe(50);
    expect(normalizeAQI(150)).toBe(75);
    expect(normalizeAQI(500)).toBe(100);
    expect(normalizeAQI(-5)).toBe(0);
  });

  it('normalizeFIRMS', () => {
    expect(normalizeFIRMS([])).toBe(0);
    expect(normalizeFIRMS([{ intensity: 350 }])).toBe(19);
    expect(normalizeFIRMS([{ intensity: 350 }, { intensity: 350 }])).toBe(39);
  });

  it('normalizeCitizenDensity', () => {
    expect(normalizeCitizenDensity(0, 1000)).toBe(0);
    expect(normalizeCitizenDensity(10, 1000)).toBe(100); 
  });

  it('countElevatedSignals', () => {
    expect(countElevatedSignals(50, 0, 2)).toBe(0);
    expect(countElevatedSignals(150, 0, 2)).toBe(1);
    expect(countElevatedSignals(50, 3, 7)).toBe(2);
    expect(countElevatedSignals(150, 3, 7)).toBe(3);
    
    // Boundary conditions
    expect(countElevatedSignals(100, 0, 5)).toBe(0);
    expect(countElevatedSignals(101, 1, 6)).toBe(3);
  });
});

describe('pss.service integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('computePss', async () => {
    vi.mocked(prisma.zone.findUnique).mockResolvedValue({
      id: 'z1', name: 'Zone1', lat: 0, lng: 0, radius: 1000, createdAt: new Date()
    } as any);
    
    vi.mocked(prisma.airQualityReading.findFirst).mockResolvedValue({
      aqi: 150
    } as any);

    vi.mocked(prisma.fireHotspot.findMany).mockResolvedValue([
      { intensity: 350 }
    ] as any);

    vi.mocked(prisma.issue.count).mockResolvedValue(10);

    const result = await computePss('z1');
    expect(result.signals.aqi).toBe(150);
    expect(result.signals.hotspotCount).toBe(1);
    expect(result.signals.openIssues).toBe(10);
    
    // aqi: 150 -> 75 * 0.25 = 18.75
    // firms: [350] -> 19 * 0.25 = 4.75
    // citizen: 10 / 3.1415 = 3.183 * 97 = 308.7 -> 100 max * 0.5 = 50
    // total = Math.round(50 + 18.75 + 4.75) = 74
    // triggered = 74 > 65 && count(3) >= 2 => true
    
    expect(result.pss).toBe(74);
    expect(result.triggered).toBe(true);
  });

  it('checkAndTriggerAlert triggers', async () => {
    vi.mocked(prisma.zone.findUnique).mockResolvedValue({
      id: 'z1', name: 'Zone1', lat: 0, lng: 0, radius: 1000, createdAt: new Date()
    } as any);
    vi.mocked(prisma.airQualityReading.findFirst).mockResolvedValue({ aqi: 150 } as any);
    vi.mocked(prisma.fireHotspot.findMany).mockResolvedValue([{ intensity: 350 }] as any);
    vi.mocked(prisma.issue.count).mockResolvedValue(10);
    
    vi.mocked(prisma.municipalAlert.findFirst).mockResolvedValue(null);

    await checkAndTriggerAlert('z1');
    
    expect(prisma.municipalAlert.create).toHaveBeenCalled();
  });

  it('checkAndTriggerAlert cooldown', async () => {
    vi.mocked(prisma.zone.findUnique).mockResolvedValue({
      id: 'z1', name: 'Zone1', lat: 0, lng: 0, radius: 1000, createdAt: new Date()
    } as any);
    vi.mocked(prisma.airQualityReading.findFirst).mockResolvedValue({ aqi: 150 } as any);
    vi.mocked(prisma.fireHotspot.findMany).mockResolvedValue([{ intensity: 350 }] as any);
    vi.mocked(prisma.issue.count).mockResolvedValue(10);
    
    vi.mocked(prisma.municipalAlert.findFirst).mockResolvedValue({ id: 'alert1' } as any);

    await checkAndTriggerAlert('z1');
    
    expect(prisma.municipalAlert.create).not.toHaveBeenCalled();
  });
});
