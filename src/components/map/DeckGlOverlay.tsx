"use client";

import { useEffect, useMemo } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import { GoogleMapsOverlay } from "@deck.gl/google-maps";
import type { Layer } from "@deck.gl/core";

interface DeckGlOverlayProps {
  layers: Layer[];
  interleaved?: boolean;
}

/**
 * Bridges deck.gl layers onto the Google Maps instance.
 * interleaved: true — deck.gl composites WITH map labels (labels render above heatmap).
 * Two separate useEffects: one for map binding, one for layer updates.
 * This avoids re-instantiating the overlay when only layers change.
 */
export function DeckGlOverlay({ layers, interleaved = true }: DeckGlOverlayProps) {
  const overlay = useMemo(() => new GoogleMapsOverlay({ interleaved }), [interleaved]);
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    let isMounted = true;
    let rafId: number | null = null;
    let projectionListener: google.maps.MapsEventListener | null = null;

    const attach = () => {
      if (isMounted) overlay.setMap(map);
    };

    const tryAttach = () => {
      if (!isMounted) return;
      const proj = map.getProjection();
      if (proj && typeof (proj as unknown as google.maps.MapCanvasProjection).fromLatLngToDivPixel === "function") {
        attach();
      } else {
        rafId = requestAnimationFrame(tryAttach);
      }
    };

    tryAttach();

    projectionListener = map.addListener("projection_changed", () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      tryAttach();
    });

    return () => {
      isMounted = false;
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (projectionListener) google.maps.event.removeListener(projectionListener);
      overlay.setMap(null);
    };
  }, [map, overlay]);

  useEffect(() => {
    overlay.setProps({ layers });
  }, [layers, overlay]);

  return null;
}
