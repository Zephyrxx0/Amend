"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Truck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { DeploymentWithAlert } from "@/types";

interface DeploymentListProps {
  deployments: DeploymentWithAlert[];
  isLoading: boolean;
}

const deploymentStatusStyles: Record<string, string> = {
  DISPATCHED: "border-blue-300 text-blue-700 bg-blue-50",
  ON_SITE: "border-amber-300 text-amber-700 bg-amber-50",
  COMPLETED: "border-green-300 text-green-700 bg-green-50",
};

export function DeploymentList({ deployments, isLoading }: DeploymentListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="border border-stone-200 rounded-lg p-3 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (deployments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 gap-2 text-stone-400">
        <Truck className="size-6" />
        <p className="text-sm text-center">
          No deployments recorded. Dispatch resources from the Live Alerts tab.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {deployments.map((d) => (
        <div key={d.id} className="border border-stone-200 rounded-lg p-3 bg-white">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-semibold text-stone-900">{d.resourceType}</p>
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${deploymentStatusStyles[d.status] ?? "border-stone-200 text-stone-600 bg-stone-50"}`}
            >
              {d.status}
            </span>
          </div>
          <p className="text-xs text-stone-500">
            {d.alert.zone.name} · {formatDistanceToNow(new Date(d.dispatchedAt), { addSuffix: true })}
          </p>
          {d.notes && <p className="text-xs text-stone-600 mt-1">{d.notes}</p>}
        </div>
      ))}
    </div>
  );
}
