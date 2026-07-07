"use client";

import useSWR from "swr";
import type { DeploymentWithAlert } from "@/types";

const fetcher = (url: string): Promise<DeploymentWithAlert[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<DeploymentWithAlert[]>;
  });

/**
 * SWR hook for resource deployments.
 * No polling — deployments only change on user action.
 * Optionally filters by zone when selectedZoneId is provided.
 */
export function useDeployments(selectedZoneId?: string | null) {
  const key = selectedZoneId
    ? `/api/deployments?zoneId=${selectedZoneId}`
    : "/api/deployments";

  const { data, error, isLoading, mutate } = useSWR<DeploymentWithAlert[]>(key, fetcher, {
    keepPreviousData: true,
  });

  return { data: data ?? [], error, isLoading, mutate };
}
