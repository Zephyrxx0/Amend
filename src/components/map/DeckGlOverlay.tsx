"use client";

import { useEffect, useMemo } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import { GoogleMapsOverlay } from "@deck.gl/google-maps";
import type { Layer } from "@deck.gl/core";

interface DeckGlOverlayProps {
  layers: Layer[];
}

/**
 * Bridges deck.gl layers onto the Google Maps instance.
 * interleaved: true — deck.gl composites WITH map labels (labels render above heatmap).
 * Two separate useEffects: one for map binding, one for layer updates.
 * This avoids re-instantiating the overlay when only layers change.
 */
export function DeckGlOverlay({ layers }: DeckGlOverlayProps) {
  const overlay = useMemo(() => new GoogleMapsOverlay({ interleaved: true }), []);
  const map = useMap();

  useEffect(() => {
    overlay.setMap(map);
    return () => overlay.setMap(null);
  }, [map, overlay]);

  useEffect(() => {
    overlay.setProps({ layers });
  }, [layers, overlay]);

  return null;
}
