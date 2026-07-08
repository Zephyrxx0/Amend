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
      <div className="min-h-screen bg-black text-white grid place-items-center font-mono">
        <div className="text-center max-w-md px-6 p-8 border-4 border-white">
          <p className="text-lg font-bold uppercase tracking-widest text-zinc-300 mb-4">
            Sign in as a repairer to access this page.
          </p>
          <a href="/" className="text-sm text-white bg-white/10 hover:bg-white hover:text-black px-4 py-2 uppercase tracking-wider font-bold transition-colors">
            Go to sign in
          </a>
        </div>
      </div>
    );
  }

  // Role guard: wrong role (D-10)
  if (!loading && user && user.role !== "REPAIRER" && user.role !== "ADMIN") {
    return (
      <div className="min-h-screen bg-black text-white grid place-items-center font-mono">
        <div className="text-center max-w-md px-6 p-8 border-4 border-white">
          <p className="text-lg font-bold uppercase tracking-widest text-zinc-300 mb-4">
            Repairer access required<br/><span className="text-sm text-zinc-500">your role: {user.role === "CITIZEN" ? "Citizen" : user.role}</span>
          </p>
          <a href="/" className="text-sm text-white bg-white/10 hover:bg-white hover:text-black px-4 py-2 uppercase tracking-wider font-bold transition-colors">
            Back to map
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white font-mono">
      <div className="max-w-7xl mx-auto px-6 pt-16 pb-4">
        <h1 className="text-2xl font-bold uppercase tracking-widest text-white border-b-2 border-white pb-2">Repair Queue</h1>
        <p className="text-sm text-zinc-400 mt-2 uppercase tracking-wide">Issues awaiting repair in your city</p>
      </div>

      <div className="max-w-7xl mx-auto px-6 pb-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <Tabs value={sort} onValueChange={(v) => setSort(v as "overdue" | "severity")} className="dark">
            <TabsList className="bg-zinc-900 border-2 border-zinc-700 rounded-none">
              <TabsTrigger value="overdue" className="rounded-none uppercase tracking-widest text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-black">Overdue First</TabsTrigger>
              <TabsTrigger value="severity" className="rounded-none uppercase tracking-widest text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-black">By Severity</TabsTrigger>
            </TabsList>
          </Tabs>

          <Select value={zone} onValueChange={(v) => setZone(v ?? "All Zones")}>
            <SelectTrigger className="w-[180px] bg-black text-white border-2 border-white rounded-none font-bold uppercase tracking-widest text-xs">
              <SelectValue placeholder="All Zones" />
            </SelectTrigger>
            <SelectContent className="bg-black text-white border-2 border-white rounded-none">
              <SelectItem value="All Zones" className="focus:bg-zinc-800 uppercase tracking-widest text-xs">All Zones</SelectItem>
              {MUMBAI_ZONES.map((z) => (
                <SelectItem key={z} value={z} className="focus:bg-zinc-800 uppercase tracking-widest text-xs">{z}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6">
        <div className="bg-black border-2 border-white/20 rounded-none shadow-none">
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
