"use client";

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { ReportTimelinePoint } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

interface Props {
  data: ReportTimelinePoint[];
  isLoading: boolean;
}

export function CitizenReportChart({ data, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="w-full mb-6">
        <h3 className="text-sm font-semibold text-stone-700 mb-2">Citizen Reports (24h)</h3>
        <Skeleton className="h-[200px] w-full rounded-md" />
      </div>
    );
  }

  const formattedData = data.map((d) => ({
    ...d,
    time: format(new Date(d.hour + ":00:00Z"), "HH:mm"),
  }));

  return (
    <div className="w-full mb-6">
      <h3 className="text-sm font-semibold text-stone-700 mb-2">Citizen Reports (24h)</h3>
      <div className="h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
            <XAxis dataKey="time" tick={{ fontSize: 12, fill: "#78716C" }} tickMargin={10} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: "#78716C" }} tickMargin={10} axisLine={false} tickLine={false} />
            <Tooltip 
              contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
              labelStyle={{ color: "#78716C", marginBottom: "4px" }}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#D97706"
              fill="#D97706"
              strokeWidth={2}
              fillOpacity={0.25}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
