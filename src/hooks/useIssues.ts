"use client";

import useSWR from "swr";
import { useSearchParams } from "next/navigation";
import type { IssueWithCategory } from "@/types";

const fetcher = (url: string): Promise<IssueWithCategory[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<IssueWithCategory[]>;
  });

/**
 * SWR hook for issue pins.
 * Reads ?cats= from URL params and constructs the SWR key accordingly.
 * Requires a Suspense boundary in the parent (useSearchParams constraint).
 */
export function useIssues() {
  const params = useSearchParams();
  const cats = params.get("cats") ?? "";

  // D-17: derive key from URL state; empty cats = no filter = all issues
  const key = cats ? `/api/issues?cats=${cats}` : "/api/issues";

  const { data, error, isLoading } = useSWR<IssueWithCategory[]>(key, fetcher, {
    revalidateOnFocus: true,
    keepPreviousData: true,
  });

  return { data: data ?? [], error, isLoading };
}
