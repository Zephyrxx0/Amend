"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardStats } from "@/types";

interface AdminStatsGridProps {
  stats: DashboardStats | undefined;
  isLoading: boolean;
}

const CARDS = [
  { key: "totalOpen" as const, label: "Total Open" },
  { key: "resolvedThisWeek" as const, label: "Resolved This Week" },
  { key: "avgResolutionDays" as const, label: "Avg Resolution Time" },
  { key: "overdueCount" as const, label: "Overdue" },
];

export function AdminStatsGrid({ stats, isLoading }: AdminStatsGridProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {CARDS.map((card) => (
        <div key={card.key} className="bg-black border-2 border-white/20 rounded-none p-4">
          <p className="text-xs text-zinc-500">{card.label}</p>
          {isLoading ? (
            <Skeleton className="h-8 w-16 mt-1" />
          ) : (
            <p className="text-2xl font-semibold text-white mt-1">
              {card.key === "avgResolutionDays"
                ? stats?.avgResolutionDays != null
                  ? `${stats.avgResolutionDays.toFixed(1)}d`
                  : "—"
                : (stats?.[card.key] ?? 0)}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
