"use client";

import { useMemo, useState } from "react";
import { useZoneData } from "@/hooks/useZoneData";
import { useIssues } from "@/hooks/useIssues";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, CheckCircle2, Clock, MapPin, Plus, List } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDistanceToNow } from "date-fns";

function aqiColor(aqi: number): string {
  if (aqi <= 50) return "bg-emerald-500";
  if (aqi <= 100) return "bg-amber-500";
  if (aqi <= 150) return "bg-orange-500";
  if (aqi <= 200) return "bg-red-500";
  return "bg-red-700";
}

function aqiLabel(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy (SG)";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

function StatCard({
  label,
  value,
  isLoading,
  icon,
}: {
  label: string;
  value: string | number;
  isLoading: boolean;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 border-2 border-border p-3">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-[11px] font-medium uppercase tracking-widest">
          {label}
        </span>
      </div>
      {isLoading ? (
        <Skeleton className="h-8 w-16 bg-muted" />
      ) : (
        <span className="text-2xl font-bold leading-none tracking-tight text-foreground">
          {value}
        </span>
      )}
    </div>
  );
}

export function HomeSidebar({
  onReportClick,
}: {
  onReportClick: () => void;
}) {
  const { data: issues, isLoading: issuesLoading } = useIssues();
  const { data: zones, isLoading: zonesLoading } = useZoneData();
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OPEN" | "RESOLVED">("ALL");

  const openCount = useMemo(
    () => issues.filter((i) => i.status !== "RESOLVED").length,
    [issues]
  );
  const resolvedCount = useMemo(
    () => issues.filter((i) => i.status === "RESOLVED").length,
    [issues]
  );
  const overdueCount = useMemo(
    () =>
      issues.filter((i) => {
        if (i.status === "RESOLVED") return false;
        if (!i.slaDeadline) return false;
        return new Date(i.slaDeadline) < new Date();
      }).length,
    [issues]
  );

  const sortedZones = useMemo(
    () => [...zones].sort((a, b) => b.aqi - a.aqi).slice(0, 6),
    [zones]
  );

  const filteredIssues = useMemo(() => {
    return issues.filter((i) => {
      if (statusFilter === "OPEN") return i.status !== "RESOLVED";
      if (statusFilter === "RESOLVED") return i.status === "RESOLVED";
      return true;
    });
  }, [issues, statusFilter]);

  return (
    <aside className="flex h-full flex-col border-r-2 border-border bg-background">
      {/* Brand */}
      <div className="border-b-2 border-border px-5 py-5">
        <h1 className="text-xl font-black uppercase tracking-tight text-foreground">
          Amend
        </h1>
        <p className="mt-0.5 text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
          Civic Issue Tracker
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-0 border-b-2 border-border">
        <StatCard
          label="Open"
          value={openCount}
          isLoading={issuesLoading}
          icon={<AlertTriangle className="h-3 w-3" />}
        />
        <div className="border-r-2 border-border" />
        <StatCard
          label="Resolved"
          value={resolvedCount}
          isLoading={issuesLoading}
          icon={<CheckCircle2 className="h-3 w-3" />}
        />
        <div className="border-r-2 border-border" />
        <StatCard
          label="Overdue"
          value={overdueCount}
          isLoading={issuesLoading}
          icon={<Clock className="h-3 w-3" />}
        />
      </div>

      <Tabs defaultValue="issues" className="flex-1 flex flex-col min-h-0">
        <TabsList className="flex w-full rounded-none border-b-2 border-border bg-transparent p-0 h-auto">
          <TabsTrigger 
            value="issues" 
            className="flex-1 rounded-none border-r-2 border-border py-3 text-xs font-bold uppercase tracking-wider data-[state=active]:bg-muted data-[state=active]:shadow-none"
          >
            <div className="flex items-center gap-2">
              <List className="h-4 w-4" />
              Issues
            </div>
          </TabsTrigger>
          <TabsTrigger 
            value="zones" 
            className="flex-1 rounded-none py-3 text-xs font-bold uppercase tracking-wider data-[state=active]:bg-muted data-[state=active]:shadow-none"
          >
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Zones
            </div>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="issues" className="flex-1 flex-col min-h-0 m-0 data-[state=active]:flex">
          {/* Status Filter */}
          <div className="border-b-2 border-border p-3 flex gap-2 shrink-0 bg-background/50">
            {(["ALL", "OPEN", "RESOLVED"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest border-2 transition-colors ${
                  statusFilter === s
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:bg-muted"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          
          <div className="flex-1 overflow-y-auto">
            {issuesLoading ? (
              <div className="space-y-4 p-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="h-10 w-10 shrink-0 bg-muted" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-full bg-muted" />
                      <Skeleton className="h-3 w-2/3 bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredIssues.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-5 py-12 text-center h-full">
                <CheckCircle2 className="h-6 w-6 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">No issues found</p>
              </div>
            ) : (
              <ul className="divide-y-2 divide-border">
                {filteredIssues.map((issue) => (
                  <li key={issue.id} className="flex flex-col p-4 transition-colors hover:bg-muted/50">
                    <div className="flex justify-between items-start gap-2">
                      <p className="text-sm font-bold leading-tight text-foreground line-clamp-2">
                        {issue.title}
                      </p>
                      <span className={`shrink-0 rounded-none border-2 px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        issue.status === "RESOLVED" ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-500" :
                        issue.status === "IN_PROGRESS" ? "border-blue-500/20 bg-blue-500/10 text-blue-500" :
                        issue.status === "VERIFIED" ? "border-amber-500/20 bg-amber-500/10 text-amber-500" :
                        "border-red-500/20 bg-red-500/10 text-red-500"
                      }`}>
                        {issue.status.replace("_", " ")}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      <span className="truncate">{issue.category.name}</span>
                      <span>•</span>
                      <span className="shrink-0">{formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="zones" className="flex-1 overflow-y-auto m-0 data-[state=active]:block">
          {zonesLoading ? (
            <div className="space-y-1 p-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between px-2 py-2.5">
                  <Skeleton className="h-4 w-24 bg-muted" />
                  <Skeleton className="h-4 w-16 bg-muted" />
                </div>
              ))}
            </div>
          ) : sortedZones.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-5 py-12 text-center h-full">
              <MapPin className="h-6 w-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No zone data yet</p>
            </div>
          ) : (
            <ul className="divide-y-2 divide-border">
              {sortedZones.map((zone) => (
                <li
                  key={zone.zoneId}
                  className="flex items-center justify-between px-5 py-2.5 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-none ${aqiColor(zone.aqi)}`}
                    />
                    <span className="truncate text-sm font-medium text-foreground">
                      {zone.zoneName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center rounded-none border-2 border-border px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none ${
                        zone.aqi <= 50
                          ? "bg-emerald-500/10 text-emerald-400"
                          : zone.aqi <= 100
                            ? "bg-amber-500/10 text-amber-400"
                            : zone.aqi <= 150
                              ? "bg-orange-500/10 text-orange-400"
                              : zone.aqi <= 200
                                ? "bg-red-500/10 text-red-400"
                                : "bg-red-700/10 text-red-300"
                      }`}
                    >
                      {aqiLabel(zone.aqi)}
                    </span>
                    <span className="min-w-[2.5ch] text-right text-sm font-bold tabular-nums text-foreground">
                      {zone.aqi}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      {/* CTA */}
      <div className="border-t-2 border-border p-4">
        <button
          onClick={onReportClick}
          className="flex w-full items-center justify-center gap-2 border-2 border-primary bg-primary px-4 py-3 text-sm font-bold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="h-4 w-4" />
          Report Issue
        </button>
      </div>
    </aside>
  );
}
