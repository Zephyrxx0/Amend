"use server";

import { getCurrentUser } from "@/lib/services/auth.service";
import { generateInsights } from "@/lib/services/ai.service";
import type { CivicInsights } from "@/lib/services/ai.types";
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
