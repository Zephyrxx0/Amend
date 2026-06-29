"use client";

import useSWR from "swr";
import type { WeightedPoint } from "@/types";

const fetcher = (url: string): Promise<WeightedPoint[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<WeightedPoint[]>;
  });

/**
 * SWR hook for heatmap weight data.
 * Refreshes every 30s (Pitfall #6: faster causes flicker).
 * keepPreviousData prevents flash of empty map during revalidation.
 */
export function useHeatmapData() {
  const { data, error, isLoading } = useSWR<WeightedPoint[]>(
    "/api/heatmap",
    fetcher,
    {
      refreshInterval: 30_000, // 30s
      revalidateOnFocus: true,
      dedupingInterval: 5_000, // prevents double-fetch when multiple components mount
      keepPreviousData: true,
    }
  );

  return { data: data ?? [], error, isLoading };
}
