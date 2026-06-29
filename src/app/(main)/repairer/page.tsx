"use client";

import { useState } from "react";
import useSWR from "swr";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RepairerQueueTable } from "@/components/dashboard/RepairerQueueTable";
import { MUMBAI_ZONES } from "@/lib/constants";
import type { RepairerQueueItem } from "@/types";

const fetcher = (url: string): Promise<RepairerQueueItem[]> =>
  fetch(url).then((r) => { if (!r.ok) throw new Error(r.statusText); return r.json(); });

export default function RepairerPage() {
  const [sort, setSort] = useState<"overdue" | "severity">("overdue");
  const [zone, setZone] = useState("All Zones");

  const queryZone = zone === "All Zones" ? "" : zone;
  const swrKey = `/api/dashboard/repairer?sort=${sort}${queryZone ? `&zone=${encodeURIComponent(queryZone)}` : ""}`;
  const { data, error, isLoading, mutate } = useSWR<RepairerQueueItem[]>(swrKey, fetcher);

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-2xl mx-auto px-6 pt-16 pb-4">
        <h1 className="text-xl font-semibold text-stone-900">Repair Queue</h1>
        <p className="text-sm text-stone-500 mt-1">Issues awaiting repair in your city</p>
      </div>

      <div className="max-w-2xl mx-auto px-6 pb-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <Tabs value={sort} onValueChange={(v) => setSort(v as "overdue" | "severity")}>
            <TabsList>
              <TabsTrigger value="overdue">Overdue First</TabsTrigger>
              <TabsTrigger value="severity">By Severity</TabsTrigger>
            </TabsList>
          </Tabs>

          <Select value={zone} onValueChange={(v) => setZone(v ?? "All Zones")}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Zones" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Zones">All Zones</SelectItem>
              {MUMBAI_ZONES.map((z) => (
                <SelectItem key={z} value={z}>{z}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6">
        <div className="bg-white rounded-lg border shadow-sm">
          <RepairerQueueTable
            data={data}
            isLoading={isLoading}
            error={error}
            onRetry={() => mutate()}
          />
        </div>
      </div>
    </div>
  );
}
