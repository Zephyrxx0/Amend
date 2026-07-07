"use client";

import useSWR from "swr";
import type { FirmsHotspot } from "@/types";

const fetcher = (url: string): Promise<FirmsHotspot[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<FirmsHotspot[]>;
  });

/**
 * SWR hook for FIRMS satellite hotspot data.
 * Used by FirmsOverlay to render animated markers on the map.
 * Refresh interval: 3 minutes (FIRMS data refreshes every ~3 hours,
 * but the hook polls to catch fresh data as it arrives in the DB).
 * keepPreviousData prevents flash during revalidation.
 */
export function useFirmsData() {
  const { data, error, isLoading } = useSWR<FirmsHotspot[]>(
    "/api/firms",
    fetcher,
    {
      refreshInterval: 180_000,
      dedupingInterval: 10_000,
      keepPreviousData: true,
    }
  );

  return { data: data ?? [], error, isLoading };
}
