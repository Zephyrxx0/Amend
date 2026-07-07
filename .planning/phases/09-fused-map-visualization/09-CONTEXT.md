# Phase 9: Fused Map & Visualization - Context

**Gathered:** 2026-07-07
**Status:** Ready for planning

## Phase Boundary

Render the new Google AQI and NASA FIRMS data layers on the existing Google Maps + deck.gl surface, add layer toggle controls, and implement a zone-click interaction for a detailed zone summary panel.

**Requirements:** MAP-10, MAP-11, MAP-12, MAP-13

## Implementation Decisions

### AQI Visualization Method
- **D-01:** Render AQI per zone as **zone-color fill** using circles at zone center-points using deck.gl ScatterplotLayer with filled circles. Not a HeatmapLayer — intentional visual distinction from the issue heatmap.
- **D-02:** Zone shape = **circle radius** matching Phase 8's zone center-point + radius model. No polygon boundaries needed.
- **D-03:** Color scale = **standard AQI colors** (green 0-50, yellow 51-100, orange 101-150, red 151-200, purple 201+). Users recognize these instantly from weather apps. Deliberately different from amber heatmap palette.
- **D-04:** Fill opacity = **semi-transparent (~40%)** with visible boundary stroke. Map labels and pins remain readable underneath.

### FIRMS Marker Style
- **D-05:** Render satellite hotspots via **deck.gl ScatterplotLayer** (reuses existing DeckGlOverlay + layers.ts pattern). Not Google Maps AdvancedMarker or HTML overlay.
- **D-06:** Color by **intensity gradient** — yellow (low brightness), orange (moderate), red (high). Maps to the existing amber accent.
- **D-07:** Pulse animation = **radius oscillation** cycling between base size and ~1.5x over ~1.5s using requestAnimationFrame + deck.gl setProps.
- **D-08:** Click behavior = **InfoWindow popup** showing fire details (brightness, coordinates, last-detected time). Matches existing IssuePins InfoWindow interaction pattern.

### Layer Toggle UI
- **D-09:** Layer toggles **extend the existing FilterChips bar** with 3 new chips: "Sensor", "Satellite", "Citizen". Not a separate floating panel or dropdown.
- **D-10:** Layers are **independent toggles** — any combination can be active simultaneously. Not mutually exclusive.
- **D-11:** **All layers on by default** — heatmap (citizen), AQI fills (sensor), and FIRMS markers (satellite) all visible on load.

### Zone Summary Panel
- **D-12:** Zone click opens a **bottom sheet** matching the existing ReportFlow / ResolveSheet pattern (not InfoWindow, not side panel, not modal). Side panel is for Phase 11.
- **D-13:** Sheet shows a **fused summary**: zone name, AQI reading + category, active hotspot count + most intense, open issues count, Civic Health Score, last-updated timestamp.
- **D-14:** Trigger = **click anywhere on the zone circle fill** (deck.gl layer pickable: true on the zone fill layer). Not restricted to center point only.
- **D-15:** Map **centers on the zone** before opening the sheet. Not zoom or open-in-place.

### Agent's Discretion
- Exact AQI color hex values in the green/yellow/orange/red/purple scale
- Circle radius rendering implementation (deck.gl ScatterplotLayer vs ScreenGridLayer for zone fill)
- Pulse animation frame timing and exact radius scale factor
- Zone summary bottom sheet content layout and sections
- InfoWindow contents for FIRMS hotspot details
- FilterChips extension implementation (how layer toggles integrate visually with existing category chips)

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & Phase Context
- `.planning/ROADMAP.md` §Phase 9 — Goal, requirements (MAP-10 through MAP-13), success criteria (4)
- `.planning/REQUIREMENTS.md` §Map & Visualization (Enhanced) — Full requirement definitions for MAP-10 through MAP-13
- `.planning/phases/08-data-pipeline-sensor-integration/08-CONTEXT.md` — Phase 8 decisions: PostgreSQL storage, zone center-point + radius model, stale-data-with-timestamp fallback, exponential backoff retries

### Existing Map Components (MUST READ before implementing)
- `src/components/map/MapContainer.tsx` — Existing map rendering, layer composition, overlay mounting pattern
- `src/components/map/layers.ts` — buildHeatmapLayer and buildScatterplotFallback factory functions (pattern for new AQI/FIRMS layers)
- `src/components/map/DeckGlOverlay.tsx` — deck.gl → Google Maps bridge (GoogleMapsOverlay, interleaved mode, layer update lifecycle)
- `src/components/map/IssuePins.tsx` — InfoWindow popup pattern for marker click interaction
- `src/components/FilterChips.tsx` — Existing filter chips bar (extend with layer toggles per D-09)
- `src/hooks/useHeatmapData.ts` — SWR hook pattern for API data fetching (reuse for AQI/FIRMS data)

### Data Sources & Services
- `src/lib/services/sensor.service.ts` — fetchAndCacheAQI, fetchAndCacheFIRMS, getLatestSensorData (returns AQI reading + FIRMS hotspots per zone)
- `src/lib/services/dashboard.service.ts` — getCivicHealthScore (per-zone health score), getAdminStats
- `src/lib/constants.ts` — MUMBAI_ZONES, MUMBAI_CENTER zone definitions (center-points and radii for circle-based zones)

### Bottom Sheet Pattern (reusable for zone summary)
- `src/components/report/ReportFlow.tsx` — Bottom sheet pattern, opening/closing lifecycle
- `src/components/report/ResolveSheet.tsx` — Bottom sheet with data loading, same pattern

### Prior Decisions That Constrain This Phase
- `.planning/phases/01-foundation-map-core/01-CONTEXT.md` — D-13 (amber heatmap color), D-14 (non-linear intensity), D-15 (zoom level), D-21/D-22 (WebGL2 fallback)
- `.planning/PROJECT.md` — Core value (living heatmap), hackathon constraints, tech stack
- `.planning/research/STACK.md` — Locked tech stack (deck.gl, @vis.gl/react-google-maps, Next.js 14)

## Existing Code Insights

### Reusable Assets
- **DeckGlOverlay** (`src/components/map/DeckGlOverlay.tsx`) — Bridges deck.gl layers onto Google Maps. Add new AQI zone fill + FIRMS marker layers to the existing `layers` array passed to this component.
- **layers.ts pattern** (`src/components/map/layers.ts`) — Factory functions that return deck.gl Layer instances. Add `buildAqiZoneLayer()` and `buildFirmsMarkerLayer()` following the same pattern.
- **IssuePins InfoWindow** (`src/components/map/IssuePins.tsx`) — Existing InfoWindow popup for issue markers. Reuse the same pattern for FIRMS hotspot click interaction (D-08).
- **FilterChips** (`src/components/FilterChips.tsx`) — Horizontal chip bar with category filters. Extend with 3 new layer toggle chips (Sensor/Satellite/Citizen) per D-09.
- **Bottom sheet pattern** (ReportFlow, ResolveSheet) — Reusable bottom sheet component with shadcn Sheet. Use for zone summary panel (D-12).
- **getLatestSensorData** (`src/lib/services/sensor.service.ts`) — Already returns AQI + FIRMS data per zone ID. Consume directly for zone summary panel data.
- **getCivicHealthScore** (`src/lib/services/dashboard.service.ts`) — Already computes per-zone health score. Reuse for zone summary panel.
- **MUMBAI_ZONES** (`src/lib/constants.ts`) — Zone center-points + radii, directly usable for circle rendering.

### Established Patterns
- **deck.gl via GoogleMapsOverlay** — All visual map layers go through DeckGlOverlay with interleaved: true. New layers must follow this.
- **Layer separation in layers.ts** — Deck.gl layer construction is isolated in a factory module. New AQI and FIRMS layers belong here.
- **SWR for reads** — API routes for heatmap, issues, leaderboard. New AQI/FIRMS data reads follow the same pattern.
- **Bottom sheets for detail views** — Zone summary follows the established ReportFlow/ResolveSheet sheet pattern.
- **InfoWindow for marker clicks** — Click interaction on map elements opens an InfoWindow (IssuePins pattern).

### Integration Points
- **MapContainer.tsx** — Add AQI zone fill layer and FIRMS marker layer to the existing `layers` array. Layer toggles (D-09/D-10) control which layers are included.
- **layers.ts** — Add `buildAqiZoneLayer()` and `buildFirmsMarkerLayer()` exports.
- **FilterChips.tsx** — Extend with Sensor/Satellite/Citizen toggle chips. Layer state lifted to MapContainer or a new hook.
- **New ZoneSummarySheet component** — Bottom sheet for zone detail (D-12/D-13). Connected to zone click handler in MapContainer.
- **New API route** (optional) — `/api/zones/[zoneId]/summary` to aggregate AQI + FIRMS + issues + CHS for one zone. Or compute client-side from existing API responses.
- **sensor.service.ts** — `getLatestSensorData(zoneId)` already returns the AQI + FIRMS data needed.

## Specific Ideas

- Zone-color fill circles should visually feel like a "heatmap of air quality" — distinct from the amber issue heatmap but similarly glanceable. The standard AQI colors (green→yellow→orange→red) are global and immediately recognized.
- The FIRMS pulsing marker animation should be subtle enough not to distract from the main heatmap. Slow pulse (~1.5s cycle), small radius delta (base → 1.5x).
- Layer toggle chips should clearly show which are active (amber fill) vs inactive (gray outline), matching the existing FilterChips pattern.
- The zone summary bottom sheet should feel like "tapping a neighborhood for its health report" — concise data, easy to dismiss, encourages exploration of other zones.

## Deferred Ideas

None — discussion stayed within phase scope.

---

*Phase: 09-Fused Map & Visualization*
*Context gathered: 2026-07-07*
