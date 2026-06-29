import { NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase-admin";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const decoded = await getAdminAuth().verifyIdToken(token);
    const { email } = await request.json();

    const existing = await prisma.user.findUnique({ where: { id: decoded.uid } });
    if (!existing) {
      await prisma.user.create({
        data: {
          id: decoded.uid,
          email: email ?? decoded.email ?? "",
          name: decoded.name ?? email?.split("@")[0] ?? "User",
          image: decoded.picture ?? null,
          role: "CITIZEN",
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[/api/user/sync] Error:", error);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
