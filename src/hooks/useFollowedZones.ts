"use client";
import useSWR from "swr";
import type { FollowedZoneData } from "@/types";

const fetcher = async (url: string): Promise<FollowedZoneData[]> => {
  const r = await fetch(url);
  if (r.status === 401) return [];
  if (!r.ok) throw new Error(r.statusText);
  return r.json() as Promise<FollowedZoneData[]>;
};

export function useFollowedZones() {
  const { data, error, isLoading, mutate } = useSWR<FollowedZoneData[]>(
    "/api/user/followed-zones",
    fetcher,
    { refreshInterval: 60_000, dedupingInterval: 5_000, keepPreviousData: true }
  );
  return { data: data ?? [], error, isLoading, mutate };
}
