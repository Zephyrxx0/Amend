"use server";

import { auth } from "@/lib/auth";
import { generateInsights, type CivicInsights } from "@/lib/services/ai.service";
import { buildInsightSnapshot } from "@/lib/services/dashboard.service";

export async function generateInsightsAction(): Promise<CivicInsights> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  const snapshot = await buildInsightSnapshot();
  return generateInsights(snapshot);
}
