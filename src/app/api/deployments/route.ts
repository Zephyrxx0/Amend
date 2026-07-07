import { NextResponse, NextRequest } from "next/server";
import { logError } from "@/lib/logger";
import { issuesLimiter } from "@/lib/rate-limit";
import { getDeployments } from "@/lib/services/deployment.service";

export async function GET(request: NextRequest) {
  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = issuesLimiter.check(`deployments:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  try {
    const { searchParams } = new URL(request.url);
    const zoneId = searchParams.get("zoneId") ?? null;

    const deployments = await getDeployments(zoneId);
    return NextResponse.json(deployments);
  } catch (error) {
    logError("Failed to fetch deployments", error as Error);
    return NextResponse.json(
      { error: "Failed to fetch deployments" },
      { status: 500 }
    );
  }
}
