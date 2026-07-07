import { prisma } from '@/lib/db';
import { logError } from '@/lib/logger';
import type { AlertStatus } from '@prisma/client';
import type { ActiveAlert } from '@/types';

export type { ActiveAlert };

export async function getActiveAlerts(zoneId?: string | null): Promise<ActiveAlert[]> {
  try {
    const alerts = await prisma.municipalAlert.findMany({
      where: {
        status: { not: 'RESOLVED' as AlertStatus },
        ...(zoneId ? { zoneId } : {}),
      },
      select: {
        id: true,
        zoneId: true,
        pssAtTrigger: true,
        status: true,
        createdAt: true,
        resolvedAt: true,
        recommendation: true,
        recommendationGeneratedAt: true,
        zone: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return alerts as ActiveAlert[];
  } catch (error) {
    logError('Failed to get active alerts', error as Error);
    throw error;
  }
}

export async function updateAlertStatus(alertId: string, status: AlertStatus): Promise<void> {
  try {
    await prisma.municipalAlert.update({
      where: { id: alertId },
      data: {
        status,
        ...(status === 'RESOLVED' ? { resolvedAt: new Date() } : {}),
      },
    });
  } catch (error) {
    logError('Failed to update alert status', error as Error);
    throw error;
  }
}
