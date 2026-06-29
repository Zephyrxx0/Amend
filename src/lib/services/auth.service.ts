import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";

export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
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
