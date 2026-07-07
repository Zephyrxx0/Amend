"use client";

import useSWR from "swr";
import type { ZoneAnalyticsResponse } from "@/types";

const fetcher = (url: string): Promise<ZoneAnalyticsResponse> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<ZoneAnalyticsResponse>;
  });

/**
 * SWR hook for zone analytics data (24h AQI + citizen report timeline).
 * When no zone selected, fetches the "all" aggregate endpoint.
 */
export function useAnalytics(selectedZoneId?: string | null) {
  const key = selectedZoneId
    ? `/api/zones/${selectedZoneId}/analytics`
    : "/api/zones/all/analytics";

  const { data, error, isLoading } = useSWR<ZoneAnalyticsResponse>(key, fetcher, {
    dedupingInterval: 5_000,
    keepPreviousData: true,
  });

  return { data, error, isLoading };
}
