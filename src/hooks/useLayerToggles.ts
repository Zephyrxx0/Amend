"use client";

import { useState, useCallback } from "react";

export interface LayerToggles {
  sensor: boolean;    // AQI zone circles
  satellite: boolean; // FIRMS hotspots
  citizen: boolean;   // issue pins (HeatmapLayer always renders)
}

const DEFAULT_TOGGLES: LayerToggles = {
  sensor: true,
  satellite: true,
  citizen: true,
};

/**
 * Local state hook for map layer visibility toggles.
 * D-10: independent toggles — any combination active.
 * D-11: all layers ON by default.
 * Unlike category filters, layer toggles do NOT use URL params.
 */
export function useLayerToggles() {
  const [toggles, setToggles] = useState<LayerToggles>(DEFAULT_TOGGLES);

  const toggleLayer = useCallback((key: keyof LayerToggles) => {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const setLayer = useCallback((key: keyof LayerToggles, value: boolean) => {
    setToggles((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetLayers = useCallback(() => {
    setToggles(DEFAULT_TOGGLES);
  }, []);

  return { toggles, toggleLayer, setLayer, resetLayers };
}
