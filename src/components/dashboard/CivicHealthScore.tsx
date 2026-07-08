"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { ZoneHealth } from "@/types";

const LABEL_STYLES: Record<ZoneHealth["label"], { border: string; text: string }> = {
  Good: { border: "border-green-500", text: "text-green-600" },
  Adequate: { border: "border-amber-500", text: "text-amber-600" },
  Fair: { border: "border-orange-500", text: "text-orange-600" },
  Poor: { border: "border-red-500", text: "text-red-600" },
};

interface CivicHealthScoreProps {
  scores: ZoneHealth[] | undefined;
  isLoading: boolean;
}

export function CivicHealthScore({ scores, isLoading }: CivicHealthScoreProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {isLoading
        ? Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))
        : scores?.map((zone) => {
            const styles = LABEL_STYLES[zone.label];
            return (
              <div
                key={zone.zone}
                className={`bg-black border-2 border-white/20 rounded-none border-l-4 ${styles.border} p-4`}
              >
                <p className="text-xs text-zinc-500">{zone.zone}</p>
                <p className={`text-2xl font-semibold mt-1 ${styles.text}`}>{zone.score}</p>
                <p className={`text-xs font-medium mt-0.5 ${styles.text}`}>{zone.label}</p>
                {zone.openCount === 0 && (
                  <p className="text-xs text-zinc-600 mt-1">No issues</p>
                )}
              </div>
            );
          })}
    </div>
  );
}
