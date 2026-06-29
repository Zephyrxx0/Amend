import { logError } from "@/lib/logger";
import { issuesLimiter } from "@/lib/rate-limit";
import { type NextRequest, NextResponse } from "next/server";
import { listIssues } from "@/lib/services/issue.service";

export async function GET(request: NextRequest) {
  const ip = (request.headers.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();
  const { allowed } = issuesLimiter.check(`issues:${ip}`);
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });

  try {
    const cats = request.nextUrl.searchParams.get("cats");
    // D-17: split on comma; undefined = no filter = all issues
    const categories = cats ? cats.split(",").filter(Boolean) : undefined;

    const issues = await listIssues(categories);
    return NextResponse.json(issues);
  } catch (error) {
    logError("[/api/issues] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch issues" },
      { status: 500 }
    );
  }
}
