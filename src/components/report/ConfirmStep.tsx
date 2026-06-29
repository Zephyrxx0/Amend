"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ChevronLeft, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { createIssue } from "@/app/actions/issues";
import type { CreateIssueInput, IssueWithCategory, NearbyIssue } from "@/types";

interface ConfirmStepProps {
  lat: number;
  lng: number;
  categoryName: string;
  formData: CreateIssueInput;
  reporterId: string;
  onBack: () => void;
  onSubmitted: (issue: IssueWithCategory) => void;
  onNearbyIssues: (issues: NearbyIssue[]) => void;
}

export function ConfirmStep({
  lat,
  lng,
  categoryName,
  formData,
  reporterId,
  onBack,
  onSubmitted,
  onNearbyIssues,
}: ConfirmStepProps) {
  const [nearby, setNearby] = useState<NearbyIssue[] | null>(null);
  const [loadingNearby, setLoadingNearby] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fetch nearby issues on mount
  useEffect(() => {
    const url = `/api/issues/nearby?lat=${lat}&lng=${lng}&radius=100${categoryName ? `&categoryId=${encodeURIComponent(categoryName)}` : ""}`;
    fetch(url)
      .then((r) => r.json())
      .then((data: NearbyIssue[]) => {
        setNearby(Array.isArray(data) ? data : []);
        onNearbyIssues(Array.isArray(data) ? data : []);
      })
      .catch(() => setNearby([]))
      .finally(() => setLoadingNearby(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit() {
    setSubmitting(true);
    setSubmitError(null);

    const result = await createIssue({ ...formData, reporterId, lat, lng });

    if (result.success && result.issue) {
      onSubmitted(result.issue);
    } else {
      setSubmitError(
        "Couldn't submit your report. Check your connection and try again."
      );
      setSubmitting(false);
    }
  }

  const sameCategory = nearby?.filter((i) => i.category.name === categoryName) ?? [];

  return (
    <div className="flex flex-col gap-4 p-4 h-full overflow-y-auto">
      {/* Summary card */}
      <div className="rounded-lg bg-stone-50 border border-stone-200 p-3">
        <p className="text-sm font-semibold text-stone-900 line-clamp-1">{formData.title || categoryName}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-stone-500">{categoryName}</span>
          <span className="text-xs text-stone-400">·</span>
          <span className="text-xs text-stone-500">{formData.severity}</span>
        </div>
        {formData.description && (
          <p className="text-xs text-stone-600 mt-1 line-clamp-2">{formData.description}</p>
        )}
      </div>

      {/* Nearby issues */}
      {loadingNearby ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <Skeleton className="h-6 w-6 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-3 w-3/4 mb-1" />
                <Skeleton className="h-2.5 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : nearby && nearby.length > 0 ? (
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" />
            <p className="text-xs text-stone-700">
              {sameCategory.length > 0
                ? `${nearby.length} issues nearby (${sameCategory.length} same category). Still report yours?`
                : `${nearby.length} issues nearby. Still report yours?`}
            </p>
          </div>
          <div
            className="max-h-[180px] overflow-y-auto flex flex-col gap-2"
            style={{ maskImage: "linear-gradient(to bottom, black 70%, transparent 100%)" }}
          >
            {nearby.slice(0, 6).map((issue) => (
              <div key={issue.id} className="flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-stone-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-[10px]">⚠</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-stone-900 line-clamp-1">{issue.title}</p>
                  <p className="text-[10px] text-stone-500">
                    {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        nearby !== null && (
          <p className="text-xs text-stone-500">
            No issues nearby. You&apos;re the first to report here.
          </p>
        )
      )}

      {submitError && (
        <p className="text-xs text-red-600" role="alert">{submitError}</p>
      )}

      {/* Navigation */}
      <div className="flex justify-between items-center mt-auto">
        <Button variant="outline" onClick={onBack} disabled={submitting} className="text-stone-950">
          <ChevronLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={submitting}
          className="bg-amber-500 hover:bg-amber-600 text-white font-semibold"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Submitting...
            </>
          ) : (
            "Submit report"
          )}
        </Button>
      </div>
    </div>
  );
}
