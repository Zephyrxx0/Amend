"use server";

import { getCurrentUser } from "@/lib/services/auth.service";
import { generateInsights, type CivicInsights } from "@/lib/services/ai.service";
import { buildInsightSnapshot } from "@/lib/services/dashboard.service";

export async function generateInsightsAction(): Promise<CivicInsights> {
  const user = await getCurrentUser();
  if (!user?.id || user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  const snapshot = await buildInsightSnapshot();
  return generateInsights(snapshot);
}
