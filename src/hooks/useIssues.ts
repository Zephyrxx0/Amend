"use client";

import useSWR, { useSWRConfig } from "swr";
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
export function useIssueMutations() {
  const { mutate } = useSWRConfig();

  function optimisticUpvote(issueId: string, prevCount: number) {
    const cacheKey = (key: unknown) =>
      typeof key === "string" && key.startsWith("/api/issues");

    mutate(
      cacheKey,
      (currentData: IssueWithUpvotes[] | undefined) => {
        if (!currentData) return currentData;
        return currentData.map((i) =>
          i.id === issueId
            ? { ...i, _count: { upvotes: prevCount + 1 }, hasUpvoted: true }
            : i
        );
      },
      { rollbackOnError: true, revalidate: true }
    );
  }

  return { optimisticUpvote };
}
