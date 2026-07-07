# Phase 9: Fused Map & Visualization - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-07
**Phase:** 09-fused-map-visualization
**Areas discussed:** AQI visualization method, FIRMS marker style, Layer toggle UI, Zone summary panel

---

## AQI Visualization Method

| Option | Description | Selected |
|--------|-------------|----------|
| Zone-color fill | Color each zone's circle by its AQI score using standard AQI colors | ✓ |
| deck.gl HeatmapLayer (AQI weights) | Reuse existing buildHeatmapLayer pattern weighted by AQI | |
| Google native air quality tiles | Google's own AQI tile rendering dependent on API availability | |
| Circle radius | Draw filled circles at zone center-points matching Phase 8 zone model | ✓ |
| N-sided polygon | Polygon approximation requiring new geometry data | |
| Bounded neighborhood shapes | Neighborhood GeoJSON boundaries — not available | |
| Standard AQI colors | Green/yellow/orange/red/purple — immediately recognizable | ✓ |
| Amber single-hue | Match existing heatmap amber palette | |
| Custom gradient | Green→amber→red blend | |
| Semi-transparent fill | ~40% fill with visible boundary stroke | ✓ |
| Light wash | ~20% fill, subtle background tint | |
| Solid fill + expand | Full color, click to expand | |

**User's choice:** Zone-color fill with circle radius, standard AQI colors, semi-transparent fill.
**Notes:** Wants visual distinction from amber heatmap. Standard AQI colors are familiar to users.

---

## FIRMS Marker Style

| Option | Description | Selected |
|--------|-------------|----------|
| Deck.gl ScatterplotLayer | Reuse existing DeckGlOverlay pattern, supports click events natively | ✓ |
| Google Maps AdvancedMarker | CSS animation pulse, parallel rendering path outside deck.gl | |
| HTML Overlay + animation | Custom HTML elements with JS animation loop | |
| Intensity gradient | Color by fire brightness — yellow→orange→red | ✓ |
| Single red/orange | All hotspots same color | |
| Binary active/extinguished | Two colors based on recency | |
| Radius oscillation | Cycle radius between base and 1.5x via requestAnimationFrame | ✓ |
| Opacity pulse | Fade opacity in/out on loop | |
| Growing ring + inner dot | Expanding ring around static dot | |
| InfoWindow popup | Show fire details (brightness, coords, last-detected) | ✓ |
| Zoom in | Zoom map to hotspot location | |
| Select → highlight zone | Select hotspot highlights zone and shows panel data | |

**User's choice:** Deck.gl ScatterplotLayer, intensity gradient coloring, radius oscillation pulse, InfoWindow popup on click.
**Notes:** Wants to stay within deck.gl architecture. Pulse should be subtle.

---

## Layer Toggle UI

| Option | Description | Selected |
|--------|-------------|----------|
| Extend FilterChips | Add 3 layer toggles to existing FilterChips bar | ✓ |
| Floating layer panel | Small floating panel positioned on map | |
| Single dropdown selector | Dropdown in top bar | |
| Independent toggles | Any combination active simultaneously | ✓ |
| Mutually exclusive layers | Only one layer visible at a time | |
| Primary + overlays | Primary layer with optional secondary on top | |
| All layers on | Heatmap + AQI + FIRMS all visible on load | ✓ |
| Citizen layers only | Only heatmap and pins on by default | |
| Citizen + AQI on, FIRMS off | Heatmap + AQI visible, FIRMS hidden | |

**User's choice:** Extend FilterChips, independent toggles, all layers on by default.
**Notes:** Wants the full fused picture by default. Layer toggles are additive, not exclusive.

---

## Zone Summary Panel

| Option | Description | Selected |
|--------|-------------|----------|
| Bottom sheet | Slides up from bottom — matches ReportFlow/ResolveSheet pattern | ✓ |
| InfoWindow popup | Small popup at click location — limited content space | |
| Side panel | Slides in from right — previews Phase 11 split-pane | |
| Modal dialog | Centered overlay — disrupts map context | |
| Fused summary | AQI + hotspots + issues + CHS + timestamp | ✓ |
| Minimal (AQI + issues) | Only AQI reading and issue count | |
| Full data panel | AQI trend + hotspot list + issue list + CHS + degradation signal | |
| Click zone fill | Click anywhere on the zone circle fill area | ✓ |
| Click center point only | Restricted to zone center marker | |
| Button in InfoWindow | Two-step interaction via InfoWindow button | |
| Center then open | Map centers on zone, then sheet opens | ✓ |
| Open in place | Sheet opens with current map view unchanged | |
| Zoom + center + open | Zoom to zone level, then center, then open | |

**User's choice:** Bottom sheet with fused summary, triggered by clicking zone fill, centers on zone then opens sheet.
**Notes:** Bottom sheet matches existing patterns. Click target is the full circle fill, not just center point.

---

## Deferred Ideas

None — discussion stayed within phase scope.
