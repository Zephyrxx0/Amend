import { type NextRequest, NextResponse } from "next/server";
import { listIssues } from "@/lib/services/issue.service";

export async function GET(request: NextRequest) {
  try {
    const cats = request.nextUrl.searchParams.get("cats");
    // D-17: split on comma; undefined = no filter = all issues
    const categories = cats ? cats.split(",").filter(Boolean) : undefined;

    const issues = await listIssues(categories);
    return NextResponse.json(issues);
  } catch (error) {
    console.error("[/api/issues] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch issues" },
      { status: 500 }
    );
  }
}
