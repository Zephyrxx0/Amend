"use client";

import { useState } from "react";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LeaderboardTable } from "@/components/gamification/LeaderboardTable";
import { MUMBAI_ZONES } from "@/lib/constants";
import type { LeaderboardEntry } from "@/types";

const fetcher = (url: string): Promise<LeaderboardEntry[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json();
  });

export default function LeaderboardPage() {
  const { data: session } = useSession();
  const [period, setPeriod] = useState<"weekly" | "all-time">("all-time");
  const [zone, setZone] = useState("All Zones");

  const queryZone = zone === "All Zones" ? "" : zone;
  const swrKey = `/api/leaderboard?period=${period}${queryZone ? `&zone=${encodeURIComponent(queryZone)}` : ""}`;

  const { data, error, isLoading, mutate } = useSWR<LeaderboardEntry[]>(swrKey, fetcher);

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-2xl mx-auto px-6 pt-8 pb-4">
        <h1 className="text-xl font-semibold text-stone-900">Leaderboard</h1>
        <p className="text-sm text-stone-500 mt-1">
          Top contributors keeping Mumbai&apos;s streets in check
        </p>
      </div>

      {/* Filter bar */}
      <div className="max-w-2xl mx-auto px-6 pb-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <Tabs
            value={period}
            onValueChange={(v) => setPeriod(v as "weekly" | "all-time")}
          >
            <TabsList>
              <TabsTrigger value="weekly">This Week</TabsTrigger>
              <TabsTrigger value="all-time">All Time</TabsTrigger>
            </TabsList>
          </Tabs>

          <Select value={zone} onValueChange={(v) => setZone(v ?? "All Zones")}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Zones" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Zones">All Zones</SelectItem>
              {MUMBAI_ZONES.map((z) => (
                <SelectItem key={z} value={z}>
                  {z}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <div className="max-w-2xl mx-auto px-6">
        <LeaderboardTable
          data={data}
          isLoading={isLoading}
          error={error}
          currentUserId={session?.user?.id}
          onRetry={() => mutate()}
        />
      </div>
    </div>
  );
}
