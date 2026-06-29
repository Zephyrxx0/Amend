"use client";

import { Clock } from "lucide-react";
import { formatDistanceStrict } from "date-fns";
import type { IssueStatus } from "@prisma/client";

interface OverdueBadgeProps {
  slaDeadline: Date | string | null | undefined;
  status: IssueStatus;
}

export function OverdueBadge({ slaDeadline, status }: OverdueBadgeProps) {
  if (status === "RESOLVED" || !slaDeadline) return null;

  const deadline = new Date(slaDeadline);
  const now = new Date();
  const isOverdue = now > deadline;
  const hoursRemaining = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (isOverdue) {
    const text = `Overdue by ${formatDistanceStrict(deadline, now, { unit: "day" })}`;
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-red-50 text-red-700 border border-red-200">
        <Clock size={12} className="mr-1 flex-shrink-0" />
        {text}
      </span>
    );
  }

  const text =
    hoursRemaining < 24
      ? `${formatDistanceStrict(now, deadline, { unit: "hour" })} left`
      : `${formatDistanceStrict(now, deadline, { unit: "day" })} left`;

  return (
    <span className={`text-xs ${hoursRemaining < 24 ? "text-amber-600 font-medium" : "text-stone-500"}`}>
      {text}
    </span>
  );
}
