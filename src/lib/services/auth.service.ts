import "server-only";

import { cookies } from "next/headers";
import { getAdminAuth } from "@/lib/firebase-admin";
import { prisma } from "@/lib/db";
import type { Role } from "@prisma/client";

async function getSessionUser() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("__session")?.value;
  if (!sessionCookie) return null;

  try {
    const decoded = await getAdminAuth().verifySessionCookie(sessionCookie, true);
    // D-10: Validate Firebase project ID to prevent cross-project token reuse
    if (decoded.aud !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
      return null;
    }
    const user = await prisma.user.findUnique({
      where: { id: decoded.uid },
      select: { id: true, email: true, name: true, image: true, role: true },
    });
    return user;
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  return getSessionUser();
}

export async function requireRole(...roles: Role[]) {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthenticated");
  }
  if (!roles.includes(user.role)) {
    throw new Error(`Requires role: ${roles.join(" or ")}`);
  }
  return user;
}
