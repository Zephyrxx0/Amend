"use client";

import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertActionButtons } from "./AlertActionButtons";
import { formatDistanceToNow } from "date-fns";
import type { ActiveAlert } from "@/types";

interface ExpandingAlertCardProps {
  alert: ActiveAlert;
  onStatusChange: () => void;
}

const statusStyles: Record<string, string> = {
  TRIGGERED: "border-amber-500 text-amber-700 bg-amber-50",
  ACKNOWLEDGED: "border-amber-400 text-amber-600 bg-amber-50",
  DEPLOYING: "border-blue-300 text-blue-700 bg-blue-50",
  RESOLVED: "border-green-300 text-green-700 bg-green-50",
};

export function ExpandingAlertCard({ alert, onStatusChange }: ExpandingAlertCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-stone-200 rounded-lg bg-white shadow-sm overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left p-4 flex items-center justify-between hover:bg-stone-50 transition-colors"
        aria-expanded={expanded}
      >
        <div className="space-y-1 min-w-0 flex-1">
          <p className="text-sm font-semibold text-stone-900 truncate">{alert.zone.name}</p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500">PSS: {alert.pssAtTrigger.toFixed(1)}</span>
            <span className="text-xs text-stone-400">·</span>
            <span className="text-xs text-stone-500">
              {formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}
            </span>
          </div>
        </div>
        <span
          className={`ml-2 inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium flex-shrink-0 ${statusStyles[alert.status] ?? "border-stone-200 text-stone-600 bg-stone-50"}`}
        >
          {alert.status}
        </span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-stone-100 pt-3">
          {/* Signal breakdown */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <span className="text-stone-500">AQI</span>
              <p className="font-semibold text-stone-800">{alert.pssAtTrigger.toFixed(0)}</p>
            </div>
            <div>
              <span className="text-stone-500">FIRMS</span>
              <p className="font-semibold text-stone-800">—</p>
            </div>
            <div>
              <span className="text-stone-500">Citizen</span>
              <p className="font-semibold text-stone-800">—</p>
            </div>
          </div>

          {/* Action buttons */}
          <AlertActionButtons
            alertId={alert.id}
            status={alert.status}
            onAction={onStatusChange}
          />
        </div>
      )}
    </div>
  );
}
