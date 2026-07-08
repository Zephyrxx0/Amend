"use server";

import { getCurrentUser } from "@/lib/services/auth.service";
import {
  generateZoneRiskSummary,
  generateForecastNarrative,
  generateDeploymentRecommendation,
} from "@/lib/services/ai.service";
import { FALLBACK_NARRATIVE, DeploymentRecommendationSchema } from "@/lib/services/ai.types";
import type {
  ZoneRiskSummary,
  ForecastNarrative,
  DeploymentRecommendation
} from "@/lib/services/ai.types";
import { computePss } from "@/lib/services/pss.service";
import { getZoneAnalytics } from "@/lib/services/analytics.service";
import { getLatestSensorData } from "@/lib/services/sensor.service";
import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { aiLimiter } from "@/lib/rate-limit";
import type { ActionResponse } from "@/types";

export async function generateZoneRiskSummaryAction(zoneId: string): Promise<ActionResponse<ZoneRiskSummary>> {
  const user = await getCurrentUser();
  if (!user?.id || user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  try {
    const result = await computePss(zoneId);
    const zone = await prisma.zone.findUnique({
      where: { id: zoneId },
      select: { name: true }
    });

    if (!zone) {
      throw new Error("Zone not found");
    }

    return { success: true, data: await generateZoneRiskSummary(result.breakdown, result.pss, zone.name) };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function generateForecastNarrativeAction(zoneId: string): Promise<ActionResponse<ForecastNarrative>> {
  const user = await getCurrentUser();
  if (!user?.id || user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  const { allowed } = await aiLimiter.check("forecast-narrative");
  if (!allowed) {
    return { success: true, data: FALLBACK_NARRATIVE };
  }

  try {
    const data = await getZoneAnalytics(zoneId);
    const zone = await prisma.zone.findUnique({
      where: { id: zoneId },
      select: { name: true }
    });

    if (!zone) {
      return { success: true, data: FALLBACK_NARRATIVE };
    }

    return { success: true, data: await generateForecastNarrative(zone.name, data.aqiReadings) };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export async function generateDeploymentRecommendationAction(alertId: string): Promise<ActionResponse<DeploymentRecommendation | null>> {
  const user = await getCurrentUser();
  if (!user?.id || user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  const alert = await prisma.municipalAlert.findUnique({
    where: { id: alertId },
    include: { zone: true }
  });

  if (!alert) {
    throw new Error("Alert not found");
  }

  // Avoid re-triggering AI if recommendation is fresh (< 1 hour old)
  if (alert.recommendationGeneratedAt) {
    const ageMs = Date.now() - alert.recommendationGeneratedAt.getTime();
    if (ageMs < 60 * 60 * 1000 && alert.recommendation) {
      const parsed = DeploymentRecommendationSchema.safeParse(alert.recommendation);
      if (parsed.success) {
        return { success: true, data: parsed.data as DeploymentRecommendation };
      }
    }
  }

  try {
    const sensorData = await getLatestSensorData(alert.zoneId);
    const openIssueCount = await prisma.issue.count({
      where: { zone: alert.zone.name, status: { not: "RESOLVED" } }
    });

    // We can compute the PSS context again to get the signals if it's not cached,
    // or just construct them from the current snapshot since the prompt accepts current context.
    // D-17 requires: pssAtTrigger, signals (from PSS), currentAQI, hotspotCount, openIssueCount.
    // To get signals, we call computePss.
    const pssResult = await computePss(alert.zoneId);

    const context = {
      zoneName: alert.zone.name,
      pssAtTrigger: alert.pssAtTrigger,
      signals: pssResult.signals,
      currentAQI: sensorData.aqi?.aqi ?? 0,
      hotspotCount: sensorData.hotspots.length,
      openIssueCount,
    };

    const recommendation = await generateDeploymentRecommendation(context);
    const validatedResult = DeploymentRecommendationSchema.safeParse(recommendation);

    if (validatedResult.success) {
      await prisma.municipalAlert.update({
        where: { id: alertId },
        data: {
          recommendation: validatedResult.data,
          recommendationGeneratedAt: new Date()
        }
      });
      return { success: true, data: validatedResult.data };
    } else {
      await prisma.municipalAlert.update({
        where: { id: alertId },
        data: {
          recommendation: Prisma.DbNull,
          recommendationGeneratedAt: new Date()
        }
      });
      return { success: true, data: recommendation };
    }
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
