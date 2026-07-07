import { prisma } from '@/lib/db';
import { logError } from '@/lib/logger';
import type { DeploymentWithAlert } from '@/types';

export interface CreateDeploymentInput {
  alertId: string;
  resourceType: string;
  notes?: string | null;
}

export async function getDeployments(zoneId?: string | null): Promise<DeploymentWithAlert[]> {
  try {
    const deployments = await prisma.resourceDeployment.findMany({
      where: zoneId ? { alert: { zoneId } } : undefined,
      include: {
        alert: {
          include: {
            zone: { select: { name: true } },
          },
        },
      },
      orderBy: { dispatchedAt: 'desc' },
    });
    return deployments as unknown as DeploymentWithAlert[];
  } catch (error) {
    logError('Failed to get deployments', error as Error);
    throw error;
  }
}

export async function createDeployment(input: CreateDeploymentInput) {
  try {
    return await prisma.resourceDeployment.create({
      data: {
        alertId: input.alertId,
        resourceType: input.resourceType,
        notes: input.notes ?? null,
      },
    });
  } catch (error) {
    logError('Failed to create deployment', error as Error);
    throw error;
  }
}
