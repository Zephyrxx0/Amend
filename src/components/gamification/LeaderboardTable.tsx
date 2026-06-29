"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy } from "lucide-react";
import { BadgeIcon } from "./BadgeIcon";
import type { LeaderboardEntry } from "@/types";

function RankCircle({ rank }: { rank: number }) {
  const style =
    rank === 1
      ? "bg-amber-500 text-white font-semibold"
      : rank === 2
      ? "bg-amber-300 text-amber-900 font-semibold"
      : rank === 3
      ? "bg-amber-200 text-amber-800 font-semibold"
      : "bg-stone-200 text-stone-500 font-normal";

  return (
    <div
      className={`h-6 w-6 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${style}`}
      aria-label={`Rank ${rank}`}
    >
      {rank}
    </div>
  );
}

function SkeletonRow() {
  return (
    <TableRow>
      <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-6 rounded-full" />
          <Skeleton className="h-4 w-28" />
        </div>
      </TableCell>
      <TableCell><Skeleton className="h-4 w-10 ml-auto" /></TableCell>
      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
    </TableRow>
  );
}

interface LeaderboardTableProps {
  data: LeaderboardEntry[] | undefined;
  isLoading: boolean;
  error: Error | undefined;
  currentUserId?: string;
  onRetry?: () => void;
}

export function LeaderboardTable({
  data,
  isLoading,
  error,
  currentUserId,
  onRetry,
}: LeaderboardTableProps) {
  if (error) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-stone-500">Could not load leaderboard. Check back soon.</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="text-sm text-amber-600 underline underline-offset-2 mt-2"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[48px]">#</TableHead>
          <TableHead>User</TableHead>
          <TableHead className="w-[80px] text-right">XP</TableHead>
          <TableHead className="w-[120px]">Badges</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          Array.from({ length: 20 }).map((_, i) => <SkeletonRow key={i} />)
        ) : data && data.length > 0 ? (
          data.map((entry) => (
            <TableRow
              key={entry.userId}
              className={
                entry.userId === currentUserId
                  ? "bg-amber-50/50 border-l-2 border-amber-400"
                  : ""
              }
              aria-current={entry.userId === currentUserId ? "true" : undefined}
            >
              <TableCell>
                <RankCircle rank={entry.rank ?? 0} />
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Avatar className="h-6 w-6">
                    <AvatarImage src={entry.image ?? undefined} />
                    <AvatarFallback className="bg-amber-100 text-amber-900 text-xs">
                      {entry.name?.[0]?.toUpperCase() ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm text-stone-900">{entry.name ?? "Unknown"}</span>
                </div>
              </TableCell>
              <TableCell className="text-right text-sm text-stone-900">{entry.xp}</TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  {entry.badges.map((b) => (
                    <BadgeIcon key={b.name} icon={b.icon} name={b.name} size={16} showTooltip={false} />
                  ))}
                </div>
              </TableCell>
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={4} className="text-center py-12">
              <div className="flex flex-col items-center gap-2">
                <Trophy className="h-8 w-8 text-amber-400" />
                <p className="text-sm font-semibold text-stone-700">Be the first to contribute!</p>
                <p className="text-xs text-stone-500">
                  Report an issue to appear here.
                </p>
              </div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
