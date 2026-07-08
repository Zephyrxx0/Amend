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
import { buildHeatmapLayer, buildScatterplotFallback, buildAqiZoneLayer } from "./layers";
import { MUMBAI_CENTER } from "@/lib/constants";
import { useZoneData } from "@/hooks/useZoneData";
import { useFirmsData } from "@/hooks/useFirmsData";
import { useLayerToggles } from "@/hooks/useLayerToggles";
import { FirmsInfoWindow } from "./FirmsInfoWindow";
import { FirmsOverlay } from "./FirmsOverlay";
import { ZoneSummarySheet } from "./ZoneSummarySheet";
import { cn } from "@/lib/utils";
import type { IssueWithCategory, NearbyIssue, ZoneAqiReading, FirmsHotspot } from "@/types";

interface MapInnerProps {
  onZoneClick?: (zoneId: string) => void;
  selectedZoneId?: string | null;
  className?: string;
  hideFab?: boolean;
}

function MapInner({ onZoneClick, selectedZoneId: _externalZoneId, className, hideFab }: MapInnerProps = {}) {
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

  const { data: zoneData } = useZoneData();
  const { data: firmsData } = useFirmsData();
  const { toggles, toggleLayer } = useLayerToggles();
  const [selectedHotspot, setSelectedHotspot] = useState<FirmsHotspot | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);

  useEffect(() => {
    if (_externalZoneId !== undefined) {
      setSelectedZoneId(_externalZoneId);
    }
  }, [_externalZoneId]);

  const handleZoneClick = useMemo(() => (info: { object: ZoneAqiReading }) => {
    const zone = info.object;
    if (!zone) return;

    // D-15: Pan map to zone center
    map?.panTo({ lat: zone.lat, lng: zone.lng });

    // Set selected zone ID — opens ZoneSummarySheet
    setSelectedZoneId(zone.zoneId);

    // External zone click callback (e.g. municipal dashboard zone context)
    onZoneClick?.(zone.zoneId);
  }, [map, onZoneClick]);

  const layers = useMemo(() => {
    const result: import("@deck.gl/core").Layer[] = [];

    // Base heatmap — always on (uses citizen reports data)
    result.push(
      webgl2Ok
        ? buildHeatmapLayer(points)
        : buildScatterplotFallback(points)
    );

    // AQI zone circles — conditional on sensor toggle (D-01, D-09, D-10)
    if (toggles.sensor && zoneData.length > 0) {
      result.push(buildAqiZoneLayer(zoneData, handleZoneClick));
    }

    return result;
  }, [points, webgl2Ok, toggles.sensor, zoneData, handleZoneClick]);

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
    <div className={cn("relative h-screen w-screen", className)}>
      <Map
        mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "DEMO_MAP_ID"}
        defaultZoom={11}
        defaultCenter={MUMBAI_CENTER}
        gestureHandling="greedy"
        disableDefaultUI
        reuseMaps
        className="h-full w-full"
      >
        <DeckGlOverlay layers={layers} interleaved={webgl2Ok} />
        
        <FirmsOverlay
          data={firmsData}
          visible={toggles.satellite}
          onHotspotClick={(hotspot) => setSelectedHotspot(hotspot)}
        />

        {toggles.citizen && (
          <Suspense fallback={null}>
            <IssuePins
              pulsingPinIds={nearbyIssueIds}
              onResolveOpen={handleResolveOpen}
            />
          </Suspense>
        )}

        {selectedHotspot && (
          <FirmsInfoWindow
            hotspot={selectedHotspot}
            onClose={() => setSelectedHotspot(null)}
          />
        )}
      </Map>

      <Suspense
        fallback={<div className="absolute top-4 left-4 right-16 h-12 border-2 border-border bg-card/95 backdrop-blur" />}
      >
        <FilterChips layerToggles={toggles} onLayerToggle={toggleLayer} />
      </Suspense>

      <UserMenu />

      {!hideFab && <ReportFab onClick={() => setSheetOpen(true)} visible={!sheetOpen} />}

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

      {selectedZoneId && (
        <ZoneSummarySheet
          zoneId={selectedZoneId}
          open={selectedZoneId !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedZoneId(null);
          }}
        />
      )}
    </div>
  );
}

export interface MapContainerProps {
  onZoneClick?: (zoneId: string) => void;
  selectedZoneId?: string | null;
  className?: string;
  hideFab?: boolean;
}

export function MapContainer({ onZoneClick, selectedZoneId, className, hideFab }: MapContainerProps = {}) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;

  return (
    <APIProvider apiKey={apiKey}>
      <MapInner onZoneClick={onZoneClick} selectedZoneId={selectedZoneId} className={className} hideFab={hideFab} />
    </APIProvider>
  );
}
