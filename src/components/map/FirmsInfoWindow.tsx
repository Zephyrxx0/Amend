"use client";

import { InfoWindow } from "@vis.gl/react-google-maps";
import { formatDistanceToNow } from "date-fns";
import type { FirmsHotspot } from "@/types";

interface FirmsInfoWindowProps {
  hotspot: FirmsHotspot;
  onClose: () => void;
}

/**
 * InfoWindow popup for FIRMS hotspot markers.
 * Matches IssuePins InfoWindow interaction pattern (D-08).
 * Positioned by hotspot lat/lng using PickInfo.coordinate from deck.gl onClick.
 */
export function FirmsInfoWindow({ hotspot, onClose }: FirmsInfoWindowProps) {
  return (
    <InfoWindow
      position={{ lat: hotspot.lat, lng: hotspot.lng }}
      onCloseClick={onClose}
    >
      <div className="w-44 text-stone-900 text-sm">
        {/* UI-SPEC copy: "Brightness: {val}K" */}
        <p>
          Brightness:{" "}
          <span className="font-semibold">
            {hotspot.intensity?.toFixed(1) ?? "N/A"}K
          </span>
        </p>
        {/* UI-SPEC copy: "Detected: {relative time}" */}
        <p className="text-xs text-amber-600 mt-1">
          Detected{" "}
          {formatDistanceToNow(new Date(hotspot.timestamp), {
            addSuffix: true,
          })}
        </p>
      </div>
    </InfoWindow>
  );
}
