"use server";

import { getCurrentUser } from "@/lib/services/auth.service";
import { generateInsights, type CivicInsights } from "@/lib/services/ai.service";
import { buildInsightSnapshot } from "@/lib/services/dashboard.service";
import type { ActionResponse } from "@/types";

export async function generateInsightsAction(): Promise<ActionResponse<CivicInsights>> {
  try {
    const user = await getCurrentUser();
    if (!user?.id || user.role !== "ADMIN") {
      return { success: false, error: "Unauthorized" };
    }

    const snapshot = await buildInsightSnapshot();
    const insights = await generateInsights(snapshot);
    return { success: true, data: insights };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
