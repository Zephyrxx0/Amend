"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { APIProvider, Map, useMap } from "@vis.gl/react-google-maps";
import { useSWRConfig } from "swr";
import { DeckGlOverlay } from "./DeckGlOverlay";
import { IssuePins } from "./IssuePins";
import { FilterChips } from "@/components/FilterChips";
import { UserMenu } from "@/components/UserMenu";
import { ReportFab } from "@/components/report/ReportFab";
import { ReportFlow } from "@/components/report/ReportFlow";
import { ResolveSheet } from "./ResolveSheet";
import { useHeatmapData } from "@/hooks/useHeatmapData";
import { useWebGL2Detection } from "./useWebGL2Detection";
import { buildHeatmapLayer, buildScatterplotFallback } from "./layers";
import { MUMBAI_CENTER } from "@/lib/constants";
import type { IssueWithCategory, NearbyIssue } from "@/types";

function MapInner() {
  const { data: points } = useHeatmapData();
  const webgl2Ok = useWebGL2Detection();
  const map = useMap();
  const { mutate } = useSWRConfig();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [mapCenter, setMapCenter] = useState(MUMBAI_CENTER);
  const [nearbyIssueIds, setNearbyIssueIds] = useState<string[]>([]);
  // Resolve sheet state
  const [resolveSheetOpen, setResolveSheetOpen] = useState(false);
  const [resolveIssueId, setResolveIssueId] = useState<string | null>(null);
  const [resolveOriginalPhotoUrl, setResolveOriginalPhotoUrl] = useState<string | null>(null);

  const layers = useMemo(
    () => (webgl2Ok ? [buildHeatmapLayer(points)] : [buildScatterplotFallback(points)]),
    [points, webgl2Ok]
  );

  // Track map center for geolocation fallback (D-21)
  useEffect(() => {
    if (!map) return;
    const listener = map.addListener("center_changed", () => {
      const center = map.getCenter();
      if (center) setMapCenter({ lat: center.lat(), lng: center.lng() });
    });
    return () => google.maps.event.removeListener(listener);
  }, [map]);

  function handleIssueSubmitted(issue: IssueWithCategory) {
    map?.panTo({ lat: issue.lat, lng: issue.lng });
    mutate((key: unknown) => typeof key === "string" && key.startsWith("/api/issues"));
    setTimeout(() => setNearbyIssueIds([]), 2500);
  }

  function handleResolveOpen(issueId: string, originalPhotoUrl: string | null) {
    setResolveIssueId(issueId);
    setResolveOriginalPhotoUrl(originalPhotoUrl);
    setResolveSheetOpen(true);
  }

  function handleResolved() {
    setResolveSheetOpen(false);
    setTimeout(() => setResolveIssueId(null), 300);
    mutate((key: unknown) => typeof key === "string" && key.startsWith("/api/issues"));
  }

  return (
    <div className="relative h-screen w-screen bg-stone-50">
      <Map
        mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "DEMO_MAP_ID"}
        defaultZoom={11}
        defaultCenter={MUMBAI_CENTER}
        gestureHandling="greedy"
        disableDefaultUI
        reuseMaps
        className="h-full w-full"
      >
        <DeckGlOverlay layers={layers} />
        <Suspense fallback={null}>
          <IssuePins
            pulsingPinIds={nearbyIssueIds}
            onResolveOpen={handleResolveOpen}
          />
        </Suspense>
      </Map>

      <Suspense
        fallback={<div className="absolute top-4 left-4 right-16 h-12 rounded-lg bg-white/80 backdrop-blur" />}
      >
        <FilterChips />
      </Suspense>

      <UserMenu />

      <ReportFab onClick={() => setSheetOpen(true)} visible={!sheetOpen} />

      <ReportFlow
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        mapCenter={mapCenter}
        onSubmitted={handleIssueSubmitted}
        onNearbyIssues={(issues: NearbyIssue[]) =>
          setNearbyIssueIds(issues.map((i) => i.id))
        }
      />

      {resolveIssueId && (
        <ResolveSheet
          open={resolveSheetOpen}
          onOpenChange={(open) => {
            setResolveSheetOpen(open);
            if (!open) setTimeout(() => setResolveIssueId(null), 300);
          }}
          issueId={resolveIssueId}
          originalPhotoUrl={resolveOriginalPhotoUrl}
          onResolved={handleResolved}
        />
      )}
    </div>
  );
}

export function MapContainer() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;

  return (
    <APIProvider apiKey={apiKey}>
      <MapInner />
    </APIProvider>
  );
}
