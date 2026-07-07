"use client";

import AreaChart, { Area } from "@/components/charts/area-chart";
import { Grid } from "@/components/charts/grid";
import { XAxis } from "@/components/charts/x-axis";
import { ChartTooltip } from "@/components/charts/tooltip/chart-tooltip";
import type { AqiDataPoint } from "@/types";

interface Props {
  data: AqiDataPoint[];
  isLoading: boolean;
}

export function AQITrendChart({ data, isLoading }: Props) {
  return (
    <div className="w-full">
      <h3 className="text-sm font-semibold text-stone-700 mb-2">24h AQI Trend</h3>
      <AreaChart
        data={data as any}
        status={isLoading ? "loading" : "ready"}
        loadingLabel="Loading AQI data…"
        yDomainTween
      >
        <Grid horizontal />
        <Area
          dataKey="value"
          fill="#F59E0B"
          fillOpacity={0.35}
          stroke="#F59E0B"
          strokeWidth={2}
          showMarkers={false}
        />
        <XAxis numTicks={6} />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}
