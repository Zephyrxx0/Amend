"use client";

import useSWR from "swr";
import type { ActiveAlert } from "@/types";

const fetcher = (url: string): Promise<ActiveAlert[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<ActiveAlert[]>;
  });

/**
 * SWR hook for active (non-resolved) municipal alerts.
 * Polls every 30s for live updates.
 * Optionally filters by zone when selectedZoneId is provided.
 */
export function useActiveAlerts(selectedZoneId?: string | null) {
  const key = selectedZoneId
    ? `/api/alerts/active?zoneId=${selectedZoneId}`
    : "/api/alerts/active";

  const { data, error, isLoading, mutate } = useSWR<ActiveAlert[]>(key, fetcher, {
    refreshInterval: 30_000,
    dedupingInterval: 5_000,
    keepPreviousData: true,
  });

  return { data: data ?? [], error, isLoading, mutate };
}
