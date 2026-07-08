"use client";

import { formatDistanceToNow } from "date-fns";
import { CheckCircle2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { STATUS_PIN_COLORS } from "@/lib/constants";
import type { RepairerQueueItem } from "@/types";

const STATUS_LABELS: Record<string, string> = {
  REPORTED: "Reported",
  VERIFIED: "Verified",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
};

function SkeletonRow() {
  return (
    <TableRow>
      {Array.from({ length: 6 }).map((_, i) => (
        <TableCell key={i}><Skeleton className="h-4 w-full" /></TableCell>
      ))}
    </TableRow>
  );
}

interface RepairerQueueTableProps {
  data: RepairerQueueItem[] | undefined;
  isLoading: boolean;
  error: Error | undefined;
  onRetry?: () => void;
}

export function RepairerQueueTable({ data, isLoading, error, onRetry }: RepairerQueueTableProps) {
  if (error) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-zinc-500">Couldn&apos;t load the dashboard.</p>
        {onRetry && (
          <button onClick={onRetry} className="text-sm text-amber-600 underline mt-2">
            Refresh the page
          </button>
        )}
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Issue</TableHead>
          <TableHead className="w-[100px]">Category</TableHead>
          <TableHead className="w-[80px]">Zone</TableHead>
          <TableHead className="w-[90px]">Status</TableHead>
          <TableHead className="w-[100px]">SLA</TableHead>
          <TableHead className="w-[120px]">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
        ) : !data || data.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-12">
              <div className="flex flex-col items-center gap-2">
                <CheckCircle2 className="h-8 w-8 text-green-500" />
                <p className="text-sm font-semibold text-zinc-300">No issues need attention — great work!</p>
                <p className="text-xs text-zinc-500">All reported issues have been claimed or resolved.</p>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          data.map((issue) => {
            const pinColor = STATUS_PIN_COLORS[issue.status as keyof typeof STATUS_PIN_COLORS] ?? "#78716C";
            const mapUrl = `/?lat=${issue.lat}&lng=${issue.lng}`;

            return (
              <TableRow key={issue.id}>
                <TableCell>
                  <p className="text-sm text-white line-clamp-1">{issue.title}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}
                  </p>
                </TableCell>
                <TableCell>
                  <span className="text-xs text-zinc-400">{issue.category.name}</span>
                </TableCell>
                <TableCell>
                  <span className="text-xs text-zinc-500">{issue.zone ?? "—"}</span>
                </TableCell>
                <TableCell>
                  <span
                    className={`text-[10px] font-bold uppercase border-2 px-1.5 py-0.5 rounded-none ${
                      issue.status === "RESOLVED"
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-500"
                        : issue.status === "IN_PROGRESS"
                        ? "border-blue-500/20 bg-blue-500/10 text-blue-500"
                        : issue.status === "VERIFIED"
                        ? "border-amber-500/20 bg-amber-500/10 text-amber-500"
                        : "border-red-500/20 bg-red-500/10 text-red-500"
                    }`}
                  >
                    {STATUS_LABELS[issue.status] ?? issue.status}
                  </span>
                </TableCell>
                <TableCell>
                  {issue.slaStatus === "overdue" ? (
                    <span className="text-xs font-medium text-red-600">
                      {issue.slaHoursRemaining !== null
                        ? `${Math.abs(Math.round(issue.slaHoursRemaining / 24))}d overdue`
                        : "Overdue"}
                    </span>
                  ) : issue.slaHoursRemaining !== null ? (
                    <span className="text-xs text-zinc-500">
                      {Math.round(issue.slaHoursRemaining / 24)}d left
                    </span>
                  ) : (
                    <span className="text-xs text-zinc-600">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <Button variant="outline" size="sm">
                    <a href={mapUrl}>View on map</a>
                  </Button>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
