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
        <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">AQI</p>
        <p className="text-sm text-muted-foreground">Air quality data unavailable</p>
      </div>
    );
  }

  const color = aqiToRgba(aqi.value);
  const cssColor = `rgba(${color[0]}, ${color[1]}, ${color[2]}, 1)`;

  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">AQI</p>
      <div className="flex items-center gap-2">
        <span
          className="inline-block w-3 h-3"
          style={{ backgroundColor: cssColor }}
        />
        <p className="text-sm font-bold text-foreground">
          {aqi.value} {aqi.category}
        </p>
      </div>
    </div>
  );
}

export function ZoneSummarySheet({ zoneId, open, onOpenChange }: ZoneSummarySheetProps) {
  const { data, error, isLoading } = useZoneSummary(zoneId);
  const { data: followedZones = [] } = useFollowedZones();
  const { isSupported, isSubscribed, subscribe } = usePushSubscription();

  const lastUpdated = data?.lastUpdated
    ? `Updated ${formatDistanceToNow(new Date(data.lastUpdated), { addSuffix: true })}`
    : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[55vh] border-t-2 border-border px-0 pb-0"
      >
        <div className="mx-auto mt-3 mb-2 h-1 w-8 bg-border" />

        {isLoading && (
          <div className="space-y-3 px-4">
            <Skeleton className="h-6 w-3/4 bg-muted" />
            <Skeleton className="h-4 w-1/2 bg-muted" />
            <Skeleton className="h-4 w-1/3 bg-muted" />
            <Skeleton className="h-20 w-full bg-muted" />
            <Skeleton className="h-4 w-2/3 bg-muted" />
          </div>
        )}

        {error && !isLoading && (
          <div className="px-4 py-8 text-center">
            <p className="text-sm font-bold text-foreground">
              Could not load sensor data
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              There was a problem fetching air quality readings. Pull down to try again.
            </p>
          </div>
        )}

        {data && !isLoading && !error && (
          <div className="h-[calc(100%-3rem)] space-y-4 overflow-y-auto px-4">
            <div>
              <h2 className="text-xl font-bold text-foreground">
                {data.name}
              </h2>
              {lastUpdated && (
                <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {lastUpdated}
                </p>
              )}
            </div>

            <div className="border-t-2 border-border" />

            <AqiDisplay aqi={data.aqi} />

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">
                Active Fires
              </p>
              {data.hotspotCount > 0 ? (
                <p className="text-sm font-medium text-foreground">
                  {data.hotspotCount} active
                  {data.hottestIntensity !== null
                    ? ` · hottest: ${data.hottestIntensity.toFixed(1)}K`
                    : ""}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">No active fires detected</p>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">
                Open Issues
              </p>
              <p className="text-sm font-medium text-foreground">
                {data.openIssueCount > 0
                  ? `${data.openIssueCount} open ${data.openIssueCount === 1 ? "issue" : "issues"}`
                  : "No open issues"}
              </p>
            </div>

            {/* CHS section */}
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">
                Civic Health Score
              </p>
              {data.civicHealthScore !== null ? (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-muted overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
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
                  <span className="whitespace-nowrap text-sm font-bold text-foreground">
                    {data.civicHealthScore}/100 · {data.civicHealthLabel}
                  </span>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Score unavailable</p>
              )}
            </div>

            <div className="border-t-2 border-border" />

            <div className="space-y-3">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Notifications</p>
              <FollowZoneButton
                zoneId={data.id}
                zoneName={data.name}
                initiallyFollowing={followedZones.some((fz) => fz.zoneId === data.id)}
              />
              {isSupported && !isSubscribed && (
                <p className="text-xs text-muted-foreground">
                  <button
                    type="button"
                    className="font-bold text-primary hover:underline"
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
