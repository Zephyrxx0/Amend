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
  onBack: () => void;
  onSubmitted: (issue: IssueWithCategory) => void;
  onNearbyIssues: (issues: NearbyIssue[]) => void;
}

export function ConfirmStep({
  lat,
  lng,
  categoryName,
  formData,
  onBack,
  onSubmitted,
  onNearbyIssues,
}: ConfirmStepProps) {
  const [nearby, setNearby] = useState<NearbyIssue[] | null>(null);
  const [loadingNearby, setLoadingNearby] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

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

    const result = await createIssue({ ...formData, lat, lng });

    if (result.success) {
      onSubmitted(result.data);
    } else {
      setSubmitError(
        result.error || "Couldn't submit your report. Check your connection and try again."
      );
      setSubmitting(false);
    }
  }

  const sameCategory = nearby?.filter((i) => i.category.name === categoryName) ?? [];

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      {/* Summary card */}
      <div className="border-2 border-border bg-card p-3">
        <p className="line-clamp-1 text-sm font-bold text-foreground">{formData.title || categoryName}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{categoryName}</span>
          <span className="text-xs text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">{formData.severity}</span>
        </div>
        {formData.description && (
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{formData.description}</p>
        )}
      </div>

      {/* Nearby issues */}
      {loadingNearby ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <Skeleton className="h-6 w-6 bg-muted" />
              <div className="flex-1">
                <Skeleton className="mb-1 h-3 w-3/4 bg-muted" />
                <Skeleton className="h-2.5 w-1/3 bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : nearby && nearby.length > 0 ? (
        <div>
          <div className="mb-2 flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 flex-shrink-0 text-primary" />
            <p className="text-xs font-medium text-foreground">
              {sameCategory.length > 0
                ? `${nearby.length} issues nearby (${sameCategory.length} same category). Still report yours?`
                : `${nearby.length} issues nearby. Still report yours?`}
            </p>
          </div>
          <div
            className="flex max-h-[180px] flex-col gap-2 overflow-y-auto"
            style={{ maskImage: "linear-gradient(to bottom, black 70%, transparent 100%)" }}
          >
            {nearby.slice(0, 6).map((issue) => (
              <div key={issue.id} className="flex items-center gap-2">
                <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center bg-muted">
                  <span className="text-[10px]">⚠</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-xs font-medium text-foreground">{issue.title}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {formatDistanceToNow(new Date(issue.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        nearby !== null && (
          <p className="text-xs text-muted-foreground">
            No issues nearby. You&apos;re the first to report here.
          </p>
        )
      )}

      {submitError && (
        <p className="text-xs text-destructive" role="alert">{submitError}</p>
      )}

      {/* Navigation */}
      <div className="mt-auto flex items-center justify-between">
        <Button variant="outline" onClick={onBack} disabled={submitting} className="border-2 border-border font-bold uppercase tracking-widest text-foreground hover:bg-muted">
          <ChevronLeft className="mr-1 h-4 w-4" />
          Back
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={submitting}
          className="border-2 border-primary bg-primary font-bold uppercase tracking-widest text-primary-foreground hover:bg-primary/90"
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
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
