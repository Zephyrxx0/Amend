---
phase: 09-fused-map-visualization
plan: 02
subsystem: ui
tags: [deck.gl, react, swr, ui, map]

requires:
  - phase: 09-01
    provides: API routes and SWR hooks for zone and FIRMS data
provides:
  - AQI zone circles overlay on map (Deck.gl ScatterplotLayer)
  - FIRMS hotspot markers with pulse animation (Deck.gl ScatterplotLayer)
  - FIRMS InfoWindow interaction
  - Layer toggle chips in FilterChips (Sensor, Satellite, Citizen)
affects: [09-03]

tech-stack:
  added: []
  patterns: [Isolated DeckGlOverlay for animated layers, requestAnimationFrame custom hooks, independent local toggle state]

key-files:
  created:
    - src/hooks/usePulseAnimation.ts
    - src/hooks/useLayerToggles.ts
    - src/components/map/FirmsInfoWindow.tsx
    - src/components/map/FirmsOverlay.tsx
  modified:
    - src/components/map/layers.ts
    - src/components/FilterChips.tsx
    - src/components/map/MapContainer.tsx

key-decisions:
  - "Used an isolated FirmsOverlay with its own DeckGlOverlay to prevent 60fps React re-renders in MapContainer."
  - "Layer toggle chips manage state via onClick + e.preventDefault() instead of ToggleGroup value to prevent URL pollution."

patterns-established:
  - "Pulse animation using standard requestAnimationFrame in an isolated hook/component."
  - "Backward-compatible FilterChips props extension for independent layer toggles."

requirements-completed: [MAP-10, MAP-11, MAP-12]

duration: 4min
completed: 2026-07-07
---

# Phase 09: fused-map-visualization (Plan 02) Summary

**Rendered AQI zone circles, animated FIRMS hotspots, and FilterChips layer toggles**

## Performance

- **Duration:** 4 min
- **Started:** 2026-07-07T15:26:26Z
- **Completed:** 2026-07-07T15:29:24Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments
- Implemented `buildAqiZoneLayer` and `buildFirmsMarkerLayer` with EPA and intensity color mapping.
- Added a 60fps pulsing radius animation for FIRMS markers via `usePulseAnimation`.
- Added interactive `FirmsInfoWindow` showing brightness and relative detection time.
- Extended `FilterChips` with independent "Sensor", "Satellite", and "Citizen" toggles.
- Wired SWR data, toggles, and new overlays into `MapContainer`.

## Task Commits

1. **Task 1: Add AQI/FIRMS layer factories in layers.ts + color helpers + pulse animation hook** - `73a693a` (feat)
2. **Task 2: Create useLayerToggles hook and extend FilterChips with layer chips** - `e832850` (feat)
3. **Task 3: Create FirmsInfoWindow, FirmsOverlay, and integrate everything into MapContainer** - `3c5200d` (feat)

## Files Created/Modified
- `src/components/map/layers.ts` - Added color mapping (aqiToRgba, firmsIntensityToRgba) and Deck.gl ScatterplotLayers.
- `src/hooks/usePulseAnimation.ts` - rAF hook for oscillating radius scale.
- `src/hooks/useLayerToggles.ts` - Local state hook for layer visibility.
- `src/components/FilterChips.tsx` - Added layer toggle UI items before category chips.
- `src/components/map/FirmsInfoWindow.tsx` - Marker click popup for FIRMS hotspots.
- `src/components/map/FirmsOverlay.tsx` - Isolated overlay for FIRMS markers to prevent 60fps renders elsewhere.
- `src/components/map/MapContainer.tsx` - Rendered overlays, wired hooks, added toggle conditional rendering.

## Decisions Made
- `FirmsOverlay` was used to isolate `usePulseAnimation` from `MapContainer`, preserving performance per RESEARCH.md pitfall 3.
- Map layers array was updated dynamically inside `useMemo` based on `webgl2Ok`, `toggles.sensor`, and `zoneData.length`.

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None.

## Next Phase Readiness
- Visual rendering is complete. Next is Plan 09-03 to implement the Zone InfoWindow and data integration details.

---
*Phase: 09-fused-map-visualization*
*Completed: 2026-07-07*
