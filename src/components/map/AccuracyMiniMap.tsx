"use client";

import { useState } from "react";
import { Map, AdvancedMarker } from "@vis.gl/react-google-maps";
import { Button } from "@/components/ui/button";

interface AccuracyMiniMapProps {
  userLat: number;
  userLng: number;
  onConfirm: (lat: number, lng: number) => void;
}

/**
 * Compact map with draggable pin for GPS accuracy correction (VERF-03, D-04/D-05).
 * Shown when geolocation accuracy is >500m.
 */
export function AccuracyMiniMap({ userLat, userLng, onConfirm }: AccuracyMiniMapProps) {
  const [pinPos, setPinPos] = useState({ lat: userLat, lng: userLng });

  return (
    <div className="flex flex-col gap-2">
      <div>
        <p className="text-xs font-semibold text-stone-800">GPS is inaccurate</p>
        <p className="text-xs text-stone-600">Move the pin to your location.</p>
      </div>

      <div className="w-full rounded-md overflow-hidden" style={{ aspectRatio: "1.5/1" }}>
        <Map
          mapId={process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "DEMO_MAP_ID"}
          defaultZoom={15}
          defaultCenter={pinPos}
          gestureHandling="none"
          disableDefaultUI
          className="h-full w-full"
        >
          <AdvancedMarker
            position={pinPos}
            draggable
            onDragEnd={(e) => {
              if (e.latLng) {
                setPinPos({ lat: e.latLng.lat(), lng: e.latLng.lng() });
              }
            }}
          >
            <div className="h-2.5 w-2.5 rounded-full bg-amber-500 border-2 border-white shadow-md" />
          </AdvancedMarker>
        </Map>
      </div>

      <Button
        size="sm"
        className="w-full text-xs min-h-[44px] bg-amber-500 hover:bg-amber-600 text-white"
        onClick={() => onConfirm(pinPos.lat, pinPos.lng)}
      >
        Confirm location &amp; upvote
      </Button>
    </div>
  );
}
