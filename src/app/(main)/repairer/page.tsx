"use client";

import { useState } from "react";
import useSWR from "swr";
import { useAuth } from "@/lib/auth-context";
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
  const { user, loading } = useAuth();
  const [sort, setSort] = useState<"overdue" | "severity">("overdue");
  const [zone, setZone] = useState("All Zones");

  const queryZone = zone === "All Zones" ? "" : zone;
  const swrKey = `/api/dashboard/repairer?sort=${sort}${queryZone ? `&zone=${encodeURIComponent(queryZone)}` : ""}`;
  // All hooks must be called unconditionally — guards below handle rendering
  const { data, error, isLoading, mutate } = useSWR<RepairerQueueItem[]>(
    !loading && user && (user.role === "REPAIRER" || user.role === "ADMIN") ? swrKey : null,
    fetcher
  );

  // Auth guard: unauthenticated (D-10)
  if (!loading && !user) {
    return (
      <div className="min-h-screen bg-stone-50 grid place-items-center">
        <div className="text-center max-w-md px-6">
          <p className="text-sm text-stone-700 mb-2">
            Sign in as a repairer to access this page.
          </p>
          <a href="/" className="text-sm text-amber-600 underline underline-offset-2 hover:text-amber-700">
            Go to sign in
          </a>
        </div>
      </div>
    );
  }

  // Role guard: wrong role (D-10)
  if (!loading && user && user.role !== "REPAIRER" && user.role !== "ADMIN") {
    return (
      <div className="min-h-screen bg-stone-50 grid place-items-center">
        <div className="text-center max-w-md px-6">
          <p className="text-sm text-stone-700 mb-2">
            Repairer access required — your role: {user.role === "CITIZEN" ? "Citizen" : user.role}
          </p>
          <a href="/" className="text-sm text-amber-600 underline underline-offset-2 hover:text-amber-700">
            Back to map
          </a>
        </div>
      </div>
    );
  }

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
