"use client";

import { useEffect, useState } from "react";
import { AdvancedMarker, InfoWindow, useMap } from "@vis.gl/react-google-maps";
import { useSession, signIn } from "next-auth/react";
import { useIssues } from "@/hooks/useIssues";
import { STATUS_PIN_COLORS } from "@/lib/constants";
import { PulseRing } from "@/components/report/PulseRing";
import type { IssueWithCategory } from "@/types";
import type { IssueStatus } from "@prisma/client";
import { formatDistanceToNow } from "date-fns";

function isOverdue(issue: IssueWithCategory): boolean {
  return (
    issue.status !== "RESOLVED" &&
    issue.slaDeadline != null &&
    new Date() > new Date(issue.slaDeadline)
  );
}

function getPinColor(issue: IssueWithCategory): string {
  if (isOverdue(issue)) return STATUS_PIN_COLORS.OVERDUE;
  return STATUS_PIN_COLORS[issue.status as IssueStatus];
}

/**
 * Renders status-colored AdvancedMarker pins at zoom 13+ (D-15 progressive disclosure).
 * Requires Suspense boundary in parent (useIssues → useSearchParams).
 */
export function IssuePins({ pulsingPinIds = [] }: { pulsingPinIds?: string[] }) {
  const { data } = useIssues();
  const map = useMap();
  const { status } = useSession();
  const [showPins, setShowPins] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<IssueWithCategory | null>(null);

  // D-15: progressive disclosure — show pins only at zoom 13+
  useEffect(() => {
    if (!map) return;
    const listener = map.addListener("zoom_changed", () => {
      const zoom = map.getZoom();
      setShowPins(zoom != null && zoom >= 13);
    });
    // Initial check
    const z = map.getZoom();
    setShowPins(z != null && z >= 13);
    return () => google.maps.event.removeListener(listener);
  }, [map]);

  if (!showPins) return null;

  return (
    <>
      {data.map((issue) => (
        <AdvancedMarker
          key={issue.id}
          position={{ lat: issue.lat, lng: issue.lng }}
          onClick={() => setSelectedIssue(issue)}
        >
          <div className="relative">
            <div
              className="h-2.5 w-2.5 rounded-full border border-white shadow-md cursor-pointer"
              style={{ backgroundColor: getPinColor(issue) }}
            />
            <PulseRing active={pulsingPinIds.includes(issue.id)} />
          </div>
        </AdvancedMarker>
      ))}

      {selectedIssue && (
        <InfoWindow
          position={{ lat: selectedIssue.lat, lng: selectedIssue.lng }}
          onCloseClick={() => setSelectedIssue(null)}
        >
          <div className="w-52 text-stone-900">
            {/* Status badge + category */}
            <div className="flex items-center gap-1.5 mb-1">
              <div
                className="h-2 w-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: getPinColor(selectedIssue) }}
              />
              <span className="text-xs text-stone-500">
                {selectedIssue.category.name}
              </span>
            </div>

            {/* Title */}
            <p className="text-sm font-semibold leading-snug mb-1">
              {selectedIssue.title}
            </p>

            {/* Photo */}
            {selectedIssue.photoUrl && (
              <img
                src={selectedIssue.photoUrl}
                alt={selectedIssue.title}
                className="w-full rounded-md object-cover aspect-video mb-2"
              />
            )}

            {/* Metadata */}
            <p className="text-xs text-stone-500 mb-2">
              Reported{" "}
              {formatDistanceToNow(new Date(selectedIssue.createdAt), {
                addSuffix: true,
              })}{" "}
              · 0 upvotes
            </p>

            {/* Action */}
            {status === "unauthenticated" ? (
              <button
                className="w-full text-xs text-amber-700 bg-amber-50 hover:bg-amber-100 rounded px-2 py-1.5 transition-colors"
                onClick={() => signIn("google")}
              >
                Sign in to verify
              </button>
            ) : (
              <button className="w-full text-xs text-stone-600 bg-stone-100 hover:bg-stone-200 rounded px-2 py-1.5 transition-colors">
                View on map
              </button>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}
