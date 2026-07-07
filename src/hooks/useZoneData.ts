"use client";

import useSWR from "swr";
import type { ZoneAqiReading } from "@/types";

const fetcher = (url: string): Promise<ZoneAqiReading[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<ZoneAqiReading[]>;
  });

/**
 * SWR hook for all zone AQI data — used by deck.gl ScatterplotLayer.
 * Refresh interval 60s (AQI updates slowly, but sensor data may arrive).
 * keepPreviousData prevents flash of empty map during revalidation.
 */
export function useZoneData() {
  const { data, error, isLoading } = useSWR<ZoneAqiReading[]>(
    "/api/zones",
    fetcher,
    {
      refreshInterval: 60_000,
      dedupingInterval: 5_000,
      keepPreviousData: true,
    }
  );

  return { data: data ?? [], error, isLoading };
}
