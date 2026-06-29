"use client";

import { Suspense, useMemo } from "react";
import { APIProvider, Map } from "@vis.gl/react-google-maps";
import { DeckGlOverlay } from "./DeckGlOverlay";
import { IssuePins } from "./IssuePins";
import { FilterChips } from "@/components/FilterChips";
import { UserMenu } from "@/components/UserMenu";
import { useHeatmapData } from "@/hooks/useHeatmapData";
import { useWebGL2Detection } from "./useWebGL2Detection";
import { buildHeatmapLayer, buildScatterplotFallback } from "./layers";
import { MUMBAI_CENTER } from "@/lib/constants";

/**
 * Full-screen Google Map with deck.gl heatmap + issue pins + chrome.
 * SSR DISABLED — import via next/dynamic with ssr: false.
 * Pitfall #7: mapId MUST be a Vector map ID for deck.gl interleaved rendering.
 */
export function MapContainer() {
  const { data: points } = useHeatmapData();
  const webgl2Ok = useWebGL2Detection();

  // D-21/D-22: fallback to ScatterplotLayer if WebGL2 unavailable, no visual cue
  const layers = useMemo(
    () => (webgl2Ok ? [buildHeatmapLayer(points)] : [buildScatterplotFallback(points)]),
    [points, webgl2Ok]
  );

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;

  return (
    <APIProvider apiKey={apiKey}>
      {/* D-16: bg-stone-50 visible while map tiles load */}
      <div className="relative h-screen w-screen bg-stone-50">
        <Map
          mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "DEMO_MAP_ID"} // Pitfall #7: must be a Vector map ID from Google Cloud Console
          defaultZoom={11} // D-09/D-15: city zoom; heatmap visible, pins hidden
          defaultCenter={MUMBAI_CENTER}
          gestureHandling="greedy" // one-finger pan on mobile
          disableDefaultUI // no satellite/street-view UI
          reuseMaps // prevents hot-reload map recreation
          className="h-full w-full"
        >
          <DeckGlOverlay layers={layers} />

          {/* Suspense required: IssuePins → useIssues → useSearchParams */}
          <Suspense fallback={null}>
            <IssuePins />
          </Suspense>
        </Map>

        {/* Chrome overlays — absolute positioned over the map */}
        {/* Suspense required: FilterChips → useIssues → useSearchParams */}
        <Suspense
          fallback={
            <div className="absolute top-4 left-4 right-16 h-12 rounded-lg bg-white/80 backdrop-blur" />
          }
        >
          <FilterChips />
        </Suspense>

        <UserMenu />
      </div>
    </APIProvider>
  );
}
