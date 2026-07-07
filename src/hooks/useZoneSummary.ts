"use client";

import useSWR from "swr";
import type { ZoneSummary } from "@/types";

const fetcher = (url: string): Promise<ZoneSummary> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<ZoneSummary>;
  });

/**
 * SWR hook for per-zone fused summary.
 * Key is null when no zone is selected — prevents fetching.
 * keepPreviousData prevents flash while switching zones.
 */
export function useZoneSummary(zoneId: string | null) {
  const key = zoneId ? `/api/zones/${zoneId}/summary` : null;

  const { data, error, isLoading } = useSWR<ZoneSummary>(key, fetcher, {
    refreshInterval: 60_000,
    dedupingInterval: 5_000,
    keepPreviousData: true,
  });

  return { data, error, isLoading };
}
