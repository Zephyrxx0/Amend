import { HeatmapLayer } from "@deck.gl/aggregation-layers";
import { ScatterplotLayer } from "@deck.gl/layers";
import type { WeightedPoint } from "@/types";

// D-13: single-hue amber intensity — 5-stop scale from amber-50 to amber-600
const AMBER_RANGE: [number, number, number][] = [
  [255, 251, 235], // amber-50 (transparent feel)
  [254, 215, 170], // amber-200
  [253, 186, 116], // amber-300
  [245, 158, 11],  // amber-500 ← committed color
  [217, 119, 6],   // amber-600 (peak "glow")
];

/**
 * Build the amber HeatmapLayer for deck.gl.
 * D-14: non-linear intensity — subtle buildup, dramatic peak.
 * D-15: shown at zoom 10-12 (progressive disclosure handled in MapContainer).
 */
export function buildHeatmapLayer(points: WeightedPoint[]) {
  return new HeatmapLayer<WeightedPoint>({
    id: "amend-heatmap",
    data: points,
    getPosition: (d) => [d.lng, d.lat], // lng FIRST — deck.gl GeoJSON convention
    getWeight: (d) => d.weight,
    radiusPixels: 50, // tuned for Mumbai density
    intensity: 1.5,   // dramatic peak per D-14
    threshold: 0.05,  // ignore trivial low-density pixels
    aggregation: "SUM", // stack weights for overlapping points
    colorRange: AMBER_RANGE,
    opacity: 0.75,
    pickable: false, // heatmap is not interactive
  });
}

/**
 * ScatterplotLayer fallback for devices without WebGL2.
 * D-21: amber dots, opacity as density proxy.
 * D-22: no visual cue that fallback is active.
 */
export function buildScatterplotFallback(points: WeightedPoint[]) {
  return new ScatterplotLayer<WeightedPoint>({
    id: "amend-heatmap-fallback",
    data: points,
    getPosition: (d) => [d.lng, d.lat],
    getFillColor: [245, 158, 11, 200], // amber-500, alpha 200/255
    getRadius: 8,
    radiusUnits: "pixels",
    opacity: 0.7,
    pickable: false,
  });
}
