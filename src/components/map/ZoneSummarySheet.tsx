"use client";

import {
  Sheet,
  SheetContent,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useZoneSummary } from "@/hooks/useZoneSummary";
import { aqiToRgba } from "@/components/map/layers";
import { formatDistanceToNow } from "date-fns";
import type { ZoneAqiInfo } from "@/types";
import { FollowZoneButton } from "@/components/notifications/FollowZoneButton";
import { useFollowedZones } from "@/hooks/useFollowedZones";
import { usePushSubscription } from "@/hooks/usePushSubscription";

interface ZoneSummarySheetProps {
  zoneId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** AQI label + color coding for the sheet display */
function AqiDisplay({ aqi }: { aqi: ZoneAqiInfo | null }) {
  if (!aqi) {
    return (
      <div className="space-y-1">
        <p className="text-xs text-stone-500 uppercase tracking-wide">AQI</p>
        <p className="text-sm text-stone-500">Air quality data unavailable</p>
      </div>
    );
  }

  const color = aqiToRgba(aqi.value);
  const cssColor = `rgba(${color[0]}, ${color[1]}, ${color[2]}, 1)`;

  return (
    <div className="space-y-1">
      <p className="text-xs text-stone-500 uppercase tracking-wide">AQI</p>
      <div className="flex items-center gap-2">
        <span
          className="inline-block w-3 h-3 rounded-full"
          style={{ backgroundColor: cssColor }}
        />
        <p className="text-sm font-semibold">
          {aqi.value} {aqi.category}
        </p>
      </div>
    </div>
  );
}

/**
 * ZoneSummarySheet — bottom sheet showing fused zone data.
 *
 * D-12: matches ReportFlow/ResolveSheet bottom sheet pattern.
 * D-13: fused summary: zone name, AQI, hotspot count, issues, CHS, timestamp.
 * D-14: triggered by zone circle click (handled in MapContainer).
 * D-15: map centers on zone before sheet opens (handled in MapContainer).
 */
export function ZoneSummarySheet({ zoneId, open, onOpenChange }: ZoneSummarySheetProps) {
  const { data, error, isLoading } = useZoneSummary(zoneId);
  const { data: followedZones = [] } = useFollowedZones();
  const { isSupported, isSubscribed, subscribe } = usePushSubscription();

  // Derive last-updated display text
  const lastUpdated = data?.lastUpdated
    ? `Updated ${formatDistanceToNow(new Date(data.lastUpdated), { addSuffix: true })}`
    : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[55vh] rounded-t-2xl px-0 pb-0 z-30"
      >
        {/* Pull-handle — matches ReportFlow/ResolveSheet pattern */}
        <div className="w-8 h-1 bg-stone-300 rounded-full mx-auto mt-3 mb-2" />

        {isLoading && (
          <div className="px-4 space-y-3">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}

        {error && !isLoading && (
          <div className="px-4 text-center py-8">
            <p className="text-sm font-semibold text-stone-700">
              Could not load sensor data
            </p>
            <p className="text-xs text-stone-500 mt-1">
              There was a problem fetching air quality readings. Pull down to try again.
            </p>
          </div>
        )}

        {data && !isLoading && !error && (
          <div className="px-4 space-y-4 overflow-y-auto h-[calc(100%-3rem)]">
            {/* Zone name — Display/20px semibold per UI-SPEC */}
            <div>
              <h2 className="text-xl font-semibold text-stone-900">
                {data.name}
              </h2>
              {lastUpdated && (
                <p className="text-xs text-stone-500 uppercase tracking-wide mt-0.5">
                  {lastUpdated}
                </p>
              )}
            </div>

            {/* Horizontal divider */}
            <div className="border-t border-stone-200" />

            {/* AQI section */}
            <AqiDisplay aqi={data.aqi} />

            {/* Hotspots section */}
            <div className="space-y-1">
              <p className="text-xs text-stone-500 uppercase tracking-wide">
                Active Fires
              </p>
              {data.hotspotCount > 0 ? (
                <p className="text-sm">
                  {data.hotspotCount} active
                  {data.hottestIntensity !== null
                    ? ` · hottest: ${data.hottestIntensity.toFixed(1)}K`
                    : ""}
                </p>
              ) : (
                <p className="text-sm text-stone-500">No active fires detected</p>
              )}
            </div>

            {/* Issues section */}
            <div className="space-y-1">
              <p className="text-xs text-stone-500 uppercase tracking-wide">
                Open Issues
              </p>
              <p className="text-sm">
                {data.openIssueCount > 0
                  ? `${data.openIssueCount} open ${data.openIssueCount === 1 ? "issue" : "issues"}`
                  : "No open issues"}
              </p>
            </div>

            {/* CHS section */}
            <div className="space-y-1">
              <p className="text-xs text-stone-500 uppercase tracking-wide">
                Civic Health Score
              </p>
              {data.civicHealthScore !== null ? (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-stone-200 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, data.civicHealthScore))}%`,
                        backgroundColor:
                          data.civicHealthScore >= 80
                            ? "#16A34A"
                            : data.civicHealthScore >= 60
                            ? "#F59E0B"
                            : data.civicHealthScore >= 40
                            ? "#F97316"
                            : "#EF4444",
                      }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-stone-700 whitespace-nowrap">
                    {data.civicHealthScore}/100 · {data.civicHealthLabel}
                  </span>
                </div>
              ) : (
                <p className="text-sm text-stone-500">Score unavailable</p>
              )}
            </div>

            {/* ─── Phase 13: Notifications section ─────────────────────────── */}
            <div className="border-t border-stone-200" />

            <div className="space-y-3">
              <p className="text-xs text-stone-500 uppercase tracking-wide">Notifications</p>
              <FollowZoneButton
                zoneId={data.id}
                zoneName={data.name}
                initiallyFollowing={followedZones.some((fz) => fz.zoneId === data.id)}
              />
              {/* D-12: Prompt push permission on first follow-relevant action */}
              {isSupported && !isSubscribed && (
                <p className="text-xs text-stone-400">
                  <button
                    type="button"
                    className="text-amber-600 hover:underline"
                    onClick={subscribe}
                  >
                    Enable push notifications
                  </button>{" "}
                  to get alerts for followed zones.
                </p>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
