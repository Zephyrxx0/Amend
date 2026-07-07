import { HeatmapLayer } from "@deck.gl/aggregation-layers";
import { ScatterplotLayer } from "@deck.gl/layers";
import type { WeightedPoint, ZoneAqiReading, FirmsHotspot } from "@/types";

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

// ─── Phase 9: AQI + FIRMS color helpers ──────────────────────────────────

// D-03: EPA standard AQI colors at 40% opacity (alpha 102/255)
const AQI_COLORS: [number, number, number, number][] = [
  [0, 228, 0, 102],     // 0-50 Good (green)
  [255, 255, 0, 102],   // 51-100 Moderate (yellow)
  [255, 126, 0, 102],   // 101-150 USG (orange)
  [255, 0, 0, 102],     // 151-200 Unhealthy (red)
  [126, 0, 35, 102],    // 201+ Very Unhealthy (purple)
];

/** Map AQI value to EPA color [r, g, b, a] */
export function aqiToRgba(aqi: number): [number, number, number, number] {
  if (aqi <= 50) return AQI_COLORS[0];
  if (aqi <= 100) return AQI_COLORS[1];
  if (aqi <= 150) return AQI_COLORS[2];
  if (aqi <= 200) return AQI_COLORS[3];
  return AQI_COLORS[4];
}

// D-06: FIRMS intensity gradient at 86% opacity (alpha 220/255)
/** Map FIRMS brightness to intensity color */
export function firmsIntensityToRgba(intensity: number | null): [number, number, number, number] {
  if (intensity === null) return [234, 179, 8, 220]; // default yellow
  // Normalize: typical FIRMS brightness range ~220-400K
  const normalized = Math.min(1, Math.max(0, (intensity - 220) / 180));
  if (normalized <= 0.5) return [234, 179, 8, 220];  // yellow-500 (low)
  if (normalized <= 0.8) return [249, 115, 22, 220];  // orange-500 (moderate)
  return [239, 68, 68, 220];                           // red-500 (high)
}

// ─── Phase 9: AQI Zone Circles ─────────────────────────────────────────────────────
// D-01: zone-color fill circles via ScatterplotLayer
// D-02: radius in meters matching zone model
// D-04: ~40% fill opacity + visible stroke
// D-14: pickable: true — click anywhere on circle fill

export function buildAqiZoneLayer(
  data: ZoneAqiReading[],
  onClick?: (info: { object: ZoneAqiReading }) => void
) {
  return new ScatterplotLayer<ZoneAqiReading>({
    id: "aqi-zone-fills",
    data,
    getPosition: (d) => [d.lng, d.lat],
    getFillColor: (d) => aqiToRgba(d.aqi),
    getLineColor: [255, 255, 255, 153], // white at ~60% opacity
    getLineWidth: 2,
    getRadius: (d) => d.radius, // meters from Zone record
    radiusUnits: "meters",
    stroked: true,
    filled: true,
    opacity: 1.0, // opacity handled in getFillColor alpha
    pickable: true,
    onClick: onClick as (info: unknown) => void,
  });
}

// ─── Phase 9: FIRMS Hotspot Markers ───────────────────────────────────────────────
// D-05: ScatterplotLayer (not Google Maps AdvancedMarker)
// D-06: intensity-based color gradient
// D-08: pickable for InfoWindow click interaction

export function buildFirmsMarkerLayer(
  data: FirmsHotspot[],
  options?: {
    radiusScale?: number;
    onClick?: (info: { object: FirmsHotspot }) => void;
  }
) {
  return new ScatterplotLayer<FirmsHotspot>({
    id: "firms-hotspots",
    data,
    getPosition: (d) => [d.lng, d.lat],
    getFillColor: (d) => firmsIntensityToRgba(d.intensity),
    getRadius: 8, // base 8px radius
    radiusUnits: "pixels",
    radiusScale: options?.radiusScale ?? 1.0, // animated via usePulseAnimation
    opacity: 0.86, // 86% opacity per UI-SPEC
    pickable: true,
    onClick: options?.onClick as (info: unknown) => void,
  });
}
