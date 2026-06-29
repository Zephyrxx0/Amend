"use client";

import type { Role } from "@prisma/client";
import { Badge } from "@/components/ui/badge";

const ROLE_LABELS: Record<Role, string> = {
  CITIZEN: "Citizen",
  REPAIRER: "Repairer",
  ADMIN: "Admin",
};

interface RoleChipProps {
  role?: Role | null;
}

// D-04: informational only — no click handler, no role-gated routes in Phase 1
export function RoleChip({ role }: RoleChipProps) {
  if (!role) return null;

  return (
    <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100 border-0 text-xs font-normal">
      {ROLE_LABELS[role]}
    </Badge>
  );
}
