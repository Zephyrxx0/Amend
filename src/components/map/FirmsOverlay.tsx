"use client";

import { useMemo } from "react";
import { DeckGlOverlay } from "./DeckGlOverlay";
import { buildFirmsMarkerLayer } from "./layers";
import { usePulseAnimation } from "@/hooks/usePulseAnimation";
import type { FirmsHotspot } from "@/types";

interface FirmsOverlayProps {
  data: FirmsHotspot[];
  visible: boolean;
  onHotspotClick?: (hotspot: FirmsHotspot) => void;
}

/**
 * Isolated animated FIRMS overlay.
 * Uses its own DeckGlOverlay to prevent 60fps usePulseAnimation
 * from re-rendering MapContainer and its children.
 *
 * Layer ordering: DeckGlOverlay with interleaved: true composites
 * on top of the main overlay's layers (heatmap + AQI).
 */
export function FirmsOverlay({ data, visible, onHotspotClick }: FirmsOverlayProps) {
  const radiusScale = usePulseAnimation(1500, 1.0, 1.5); // D-07: 1.5s cycle, 1.0→1.5x

  const layers = useMemo(() => {
    if (!visible || data.length === 0) return [];
    return [
      buildFirmsMarkerLayer(data, {
        radiusScale,
        onClick: (info) => onHotspotClick?.(info.object),
      }),
    ];
  }, [data, visible, radiusScale, onHotspotClick]);

  return <DeckGlOverlay layers={layers} />;
}
