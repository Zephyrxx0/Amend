"use client";

import useSWR from "swr";
import { useSearchParams } from "next/navigation";
import type { IssueWithUpvotes } from "@/types";

const fetcher = (url: string): Promise<IssueWithUpvotes[]> =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json() as Promise<IssueWithUpvotes[]>;
  });

/**
 * SWR hook for issue pins.
 * Reads ?cats= from URL params and constructs the SWR key accordingly.
 * Requires a Suspense boundary in the parent (useSearchParams constraint).
 */
export function useIssues() {
  const params = useSearchParams();
  const cats = params.get("cats") ?? "";
  const key = cats ? `/api/issues?cats=${cats}` : "/api/issues";

  const { data, error, isLoading } = useSWR<IssueWithUpvotes[]>(key, fetcher, {
    revalidateOnFocus: true,
    keepPreviousData: true,
  });

  return { data: data ?? [], error, isLoading };
}

/**
 * Optimistic upvote mutation helper with SWR rollback.
 * Phase 3: used by InfoWindowActions for instant feedback.
 */
