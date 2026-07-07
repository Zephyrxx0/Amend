"use client";

import AreaChart, { Area } from "@/components/charts/area-chart";
import { Grid } from "@/components/charts/grid";
import { XAxis } from "@/components/charts/x-axis";
import { ChartTooltip } from "@/components/charts/tooltip/chart-tooltip";
import type { ReportTimelinePoint } from "@/types";

interface Props {
  data: ReportTimelinePoint[];
  isLoading: boolean;
}

export function CitizenReportChart({ data, isLoading }: Props) {
  return (
    <div className="w-full">
      <h3 className="text-sm font-semibold text-stone-700 mb-2">Citizen Reports (24h)</h3>
      <AreaChart
        data={data as any}
        status={isLoading ? "loading" : "ready"}
        loadingLabel="Loading report data…"
        yDomainTween
      >
        <Grid horizontal />
        <Area
          dataKey="count"
          fill="#D97706"
          fillOpacity={0.25}
          stroke="#D97706"
          strokeWidth={2}
          showMarkers={false}
        />
        <XAxis numTicks={6} />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}
