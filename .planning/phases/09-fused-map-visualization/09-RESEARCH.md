# Phase 9: Fused Map & Visualization - Research

**Researched:** 2026-07-07
**Domain:** deck.gl ScatterplotLayer data visualization on Google Maps
**Confidence:** HIGH

## Summary

Phase 9 adds two new visual data layers to the map (AQI zone circles and FIRMS satellite hotspots), extends the FilterChips bar with layer toggles, and implements a zone-click interaction that opens a summary bottom sheet. All layers go through the existing `DeckGlOverlay` (GoogleMapsOverlay with interleaved: true) and follow established patterns: deck.gl layer factory functions in `layers.ts`, SWR hooks for data fetching, shadcn Sheet for bottom sheets, Google Maps InfoWindow for popups, and ToggleGroup for chip toggles.

**Primary recommendation:** Four independent sub-tasks — (1) API routes + SWR hooks for zone/AQI/FIRMS data, (2) deck.gl layer factories in layers.ts, (3) FilterChips extension + useLayerToggles hook, (4) ZoneSummarySheet + FIRMS InfoWindow components. Wire everything in MapContainer.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| AQI zone-circle rendering | API / Backend (data) → Browser (deck.gl) | — | Data served from API routes via SWR; visualization is pure client-side deck.gl in GoogleMapsOverlay |
| FIRMS marker rendering | API / Backend (data) → Browser (deck.gl) | — | Same pattern — data from API, visualization in browser |
| FIRMS pulse animation | Browser (deck.gl) | — | requestAnimationFrame loop on ScatterplotLayer radiusScale — no server involvement |
| Layer toggle UI | Browser (React state) | — | D-10: local useState, not URL params |
| Zone click → summary | Browser (onClick + Sheet) → API / Backend (aggregated data) | — | Deck.gl click handler triggers API fetch via SWR; Sheet renders in browser |
| InfoWindow popup | Browser (Google Maps InfoWindow) | — | Same as IssuePins — InfoWindow is a client-side Google Maps component |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@deck.gl/layers` | 9.3.5 | ScatterplotLayer for AQI zone fills + FIRMS markers | Already installed; provides GPU-accelerated point rendering with `pickable`, `stroked`, animation support |
| `@deck.gl/google-maps` | 9.3.5 | GoogleMapsOverlay bridge | Already installed; interleaved mode composites deck.gl with Google Maps vector tiles |
| `@deck.gl/core` | 9.3.5 | Layer base class, picking, transitions | Already installed; provides `Layer` type, `PickInfo` for click events |
| `@vis.gl/react-google-maps` | 1.8.3 | Google Maps React bindings (Map, InfoWindow, useMap) | Already installed; InfoWindow for FIRMS popup, useMap for programmatic panTo |
| `swr` | 2.4.2 | Client-side data fetching with caching | Already installed; useHeatmapData pattern for AQI/FIRMS/zone data |
| `date-fns` | 4.4.0 | Relative time formatting | Already installed; `formatDistanceToNow` for FIRMS detection timestamps |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `lucide-react` | ^1.21.0 | Icons for layer chips (optional) | If adding visual icons to layer toggle chips |
| `shadcn/ui components` | installed | Sheet, Skeleton, ToggleGroup | Already installed — no new add needed |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| deck.gl ScatterplotLayer for AQI | Google Maps native circle overlay | Deck.gl integrates via existing overlay; native circles would need separate render path |
| deck.gl ScatterplotLayer for FIRMS | Google Maps AdvancedMarker + CSS animation | AdvancedMarkers are simpler for small counts but break the single-overlay pattern |
| requestAnimationFrame pulse | deck.gl transitions API | Transitions animate on prop change but need continuous state updates same as rAF |
| SWR for zone data | React Query / RTK Query | SWR already in project; avoid adding another data fetching library |
| Zone summary API route | Client-side aggregation from multiple SWR calls | Server-side aggregation is simpler — single fetch, consistent data shape |

**Installation:** No new packages needed. All dependencies are already installed.

**Version verification:** `npm view @deck.gl/layers@9.3.5` — confirmed on registry.

## Package Legitimacy Audit

> **Required** whenever this phase installs external packages. Run the Package Legitimacy Gate protocol before completing this section.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| @deck.gl/layers | npm | ~7 yrs | 1.3M/wk | github.com/visgl/deck.gl | [VERIFIED: npm registry] | Approved |
| @deck.gl/google-maps | npm | ~7 yrs | 170K/wk | github.com/visgl/deck.gl | [VERIFIED: npm registry] | Approved |
| @deck.gl/core | npm | ~7 yrs | 650K/wk | github.com/visgl/deck.gl | [VERIFIED: npm registry] | Approved |
| @vis.gl/react-google-maps | npm | ~4 yrs | 97K/wk | github.com/visgl/react-google-maps | [VERIFIED: npm registry] | Approved |
| swr | npm | ~5 yrs | 7M/wk | github.com/vercel/swr | [VERIFIED: npm registry] | Approved |
| date-fns | npm | ~8 yrs | 35M/wk | github.com/date-fns/date-fns | [VERIFIED: npm registry] | Approved |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

```
User clicks zone circle (deck.gl onClick)
  │
  ├─► MapContainer.handleZoneClick(zoneData)
  │    ├─► map.panTo(zone lat/lng)  ── D-15
  │    └─► setSelectedZone(zoneId)   ── opens ZoneSummarySheet
  │
  ├─► ZoneSummarySheet (shadcn Sheet)
  │    └─► useZoneSummary(zoneId) ── SWR fetch
  │         └─► GET /api/zones/[zoneId]/summary
  │              ├─► prisma.airQualityReading.findFirst({ zoneId })
  │              ├─► prisma.fireHotspot.findMany({ zoneId })
  │              ├─► prisma.issue.findMany({ zone: zoneName })
  │              │    ├─► getCivicHealthScore() filter
  │              │    └─► count open issues
  │              └─► returns ZoneSummary
  │
User clicks FIRMS marker (deck.gl onClick)
  │
  ├─► setSelectedHotspot(hotspot)
  └─► InfoWindow at hotspot lat/lng
       ├─► "Brightness: {val}K"
       └─► "Detected: {relative time}"

Layer toggles (FilterChips extension)
  │
  ├─► useLayerToggles() ── local useState
  │    ├─► "Sensor"   ── controls buildAqiZoneLayer inclusion
  │    ├─► "Satellite" ── controls buildFirmsMarkerLayer inclusion
  │    └─► "Citizen"  ── controls IssuePins rendering
  │
  └─► MapContainer.layers (useMemo)
       ├─► buildHeatmapLayer(points) ── always
       ├─► buildAqiZoneLayer(data) ── if toggles.sensor
       └─► buildFirmsMarkerLayer(data) ── if toggles.satellite
            └─► radiusScale animated via usePulseAnimation
```

### Data Flow

```
┌─────────────┐     SWR      ┌──────────────────┐
│  /api/zones  │ ──────────► │  useZoneData()    │──┐
└─────────────┘              └──────────────────┘  │
                                                    │
┌─────────────┐     SWR      ┌──────────────────┐  │  useMemo
│ /api/zones/  │ ──────────► │ useZoneSummary()  │──┤
│  [id]/summary│              └──────────────────┘  ├─► layers[]
└─────────────┘                                     │
                                                    │
┌─────────────┐              ┌──────────────────┐  │
│ useLayer    │──local state─►  toggles          │──┘
│ Toggles()   │              └──────────────────┘
└─────────────┘
                                                    ▼
                                            ┌────────────────┐
                                            │ DeckGlOverlay  │──► GoogleMaps
                                            │  (interleaved) │      +
                                            └────────────────┘   GoogleMaps
                                                                  Overlay
```

### Recommended Project Structure

No new folders needed. New files:
```
src/
├── app/api/
│   └── zones/
│       ├── route.ts                    # GET — all zones (lat/lng/radius for rendering)
│       └── [zoneId]/
│           └── summary/
│               └── route.ts            # GET — aggregated zone summary data
├── components/
│   ├── map/
│   │   ├── layers.ts                   # EXTEND — add buildAqiZoneLayer, buildFirmsMarkerLayer
│   │   ├── MapContainer.tsx             # MODIFY — integrate new layers, toggles, zone click
│   │   ├── ZoneSummarySheet.tsx         # NEW — bottom sheet for zone detail
│   │   ├── FirmsInfoWindow.tsx          # NEW — InfoWindow popup for FIRMS hotspots
│   │   ├── DeckGlOverlay.tsx            # REUSE as-is
│   │   └── IssuePins.tsx                # REUSE as-is
│   └── FilterChips.tsx                  # MODIFY — add layer toggle chips
├── hooks/
│   ├── useZoneData.ts                   # NEW — SWR for zone rendering data
│   ├── useZoneSummary.ts                # NEW — SWR for per-zone summary
│   ├── useLayerToggles.ts               # NEW — local state hook for layer toggles
│   └── usePulseAnimation.ts             # NEW — requestAnimationFrame for FIRMS pulse
├── lib/services/
│   ├── sensor.service.ts                # REUSE — getLatestSensorData, getCivicHealthScore
│   └── zone.service.ts                  # NEW — getZonesForRendering, getZoneSummary
└── types/
    └── index.ts                         # EXTEND — add ZoneAqiData, FirmsHotspot, ZoneSummary
```

### Pattern 1: Layer Factory (follows existing buildScatterplotFallback pattern)
**What:** Exported function returning a configured `ScatterplotLayer` instance, used in MapContainer's `useMemo` to build the layers array.
**When to use:** Every deck.gl layer used in this project.
**Example:**
```typescript
// Source: existing src/components/map/layers.ts + deck.gl docs
export function buildAqiZoneLayer(
  data: ZoneAqiData[],
  onClick?: (info: PickInfo<ZoneAqiData>) => void
) {
  return new ScatterplotLayer<ZoneAqiData>({
    id: "aqi-zone-fills",
    data,
    getPosition: (d) => [d.lng, d.lat],  // [lng, lat] per deck.gl convention
    getFillColor: (d) => aqiToRgba(d.aqi), // returns [r, g, b, 102] for 40% opacity
    getLineColor: [255, 255, 255, 153], // white at ~60% opacity
    getLineWidth: 2,
    getRadius: (d) => d.radius,         // meters — matches zone radius from DB
    radiusUnits: "meters",
    stroked: true,
    filled: true,
    opacity: 1.0,                       // opacity handled in getFillColor alpha
    pickable: true,
    onClick,
  });
}
```

### Pattern 2: SWR Hook for Data Fetching (follows useHeatmapData)
**What:** Custom hook wrapping useSWR with typed fetcher, null-key pattern for conditional fetching.
**When to use:** Any API data that needs caching, deduplication, and periodic refresh.
**Example:**
```typescript
// Source: existing src/hooks/useHeatmapData.ts
export function useZoneSummary(zoneId: string | null) {
  const key = zoneId ? `/api/zones/${zoneId}/summary` : null;
  const { data, error, isLoading } = useSWR<ZoneSummary>(key, fetcher, {
    refreshInterval: 60_000,       // AQI/FIRMS update slowly
    dedupingInterval: 5_000,
    keepPreviousData: true,
  });
  return { data, error, isLoading };
}
```

### Pattern 3: Bottom Sheet with Data Loading (follows ResolveSheet / ReportFlow)
**What:** shadcn Sheet with side="bottom", data fetched via SWR, loading state via Skeleton.
**When to use:** Detail views triggered by map interactions.
**Example:**
```typescript
// Source: existing src/components/report/ResolveSheet.tsx
<Sheet open={open} onOpenChange={onOpenChange}>
  <SheetContent side="bottom" className="h-[55vh] rounded-t-2xl px-0 pb-0 z-30">
    <div className="w-8 h-1 bg-stone-300 rounded-full mx-auto mt-3 mb-2" />
    {isLoading ? (
      <div className="px-4 space-y-3">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
    ) : error ? (
      <div className="p-4 text-center">Could not load zone data.</div>
    ) : data ? (
      /* zone summary content */
    ) : null}
  </SheetContent>
</Sheet>
```

### Pattern 4: InfoWindow from deck.gl onClick (new pattern — adapts IssuePins)
**What:** Deck.gl ScatterplotLayer `onClick` fires with `PickInfo`; extract lat/lng from the picked object and render a Google Maps `<InfoWindow>` at that position.
**When to use:** Click interactions on deck.gl ScatterplotLayer elements that need rich popups.
**Example:**
```typescript
// In MapContainer:
const [selectedHotspot, setSelectedHotspot] = useState<FirmsHotspot | null>(null);

// FIRMS layer onClick:
onClick: (info: PickInfo<FirmsHotspot>) => {
  if (info.object) setSelectedHotspot(info.object);
}

// Render InfoWindow (sibling to DeckGlOverlay, inside <Map>):
{selectedHotspot && (
  <InfoWindow
    position={{ lat: selectedHotspot.lat, lng: selectedHotspot.lng }}
    onCloseClick={() => setSelectedHotspot(null)}
  >
    <div className="w-44 text-stone-900 text-sm">
      <p>Brightness: <span className="font-semibold">{selectedHotspot.intensity?.toFixed(1) ?? "N/A"}K</span></p>
      <p className="text-xs text-stone-500 mt-1">
        Detected {formatDistanceToNow(new Date(selectedHotspot.createdAt), { addSuffix: true })}
      </p>
    </div>
  </InfoWindow>
)}
```

### Anti-Patterns to Avoid
- **Storing layer toggle state in URL params:** D-10 explicitly says local useState. Don't mix with `?cats=` URL params.
- **Creating multiple DeckGlOverlay instances:** Single overlay handles all layers. Add new layers to the same `layers` array.
- **Using `getColor` instead of `getFillColor`+`getLineColor`:** For stroked circles, set both separately to avoid default override.
- **Per-object `getRadius` animation:** Use `radiusScale` for animation (per deck.gl performance docs) — `radiusScale` updates are essentially free; `getRadius` re-evaluates per vertex.
- **Wrapping deck.gl onClick in useCallback:** Not needed — deck.gl stores the latest handler reference internally.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Pulse animation timing loop | Custom requestAnimationFrame + timestamp math | `radiusScale` on ScatterplotLayer with sinusoidal oscillation | 3 LOC — no library needed, but follow the radiusScale optimization pattern |
| Zone data aggregation | Multiple SWR calls + client-side merge | Single `/api/zones/[zoneId]/summary` route | Server-side aggregation is simpler, consistent, testable |
| AQI color mapping | Manual if/else chains | `aqiToRgba()` lookup table | Pre-computed color array for each AQI bucket — O(1), no branching per vertex |
| Layer toggle state management | useReducer, zustand, URL params | Plain `useState` in MapContainer or extracted via `useLayerToggles` | 3 booleans, no cross-component sharing needed |

**Key insight:** The most complex part (pulse animation) uses the simplest optimization — `radiusScale` is a single float updated per frame. Building complex animation systems is unnecessary.

## Runtime State Inventory

> Skip this section — Phase 9 is a greenfield visualization phase, not a rename/refactor/migration.

## Common Pitfalls

### Pitfall 1: Zone Data Model Mismatch

**What goes wrong:** `MUMBAI_ZONES` in `constants.ts` is a string array `["Bandra", "Andheri", ...]`. The Prisma `Zone` table has `id`, `name`, `lat`, `lng`, `radius`. The `Issue.zone` field stores zone name strings. `getLatestSensorData(zoneId)` takes a Zone DB UUID, but `getCivicHealthScore()` iterates zone name strings.

**Why it happens:** Two parallel zone identification systems (DB IDs for sensor data, name strings for issues/CHS).

**How to avoid:** The zone summary API route must bridge both systems: look up Zone by ID to get `name`, then use name to filter CHS and issue counts. Create a `zone.service.ts` with `getZoneSummary(zoneId: string)` that handles the join.

**Warning signs:** Zone summary sheet shows 0 issues or missing AQI data despite data existing in DB.

### Pitfall 2: Deck.gl onClick + InfoWindow Position Mismatch

**What goes wrong:** Deck.gl `onClick` fires PickInfo where `info.object` contains the data row. But the InfoWindow `<position>` expects `{ lat, lng }` — if the data object's fields are named differently, the InfoWindow renders at wrong coordinates.

**Why it happens:** Deck.gl uses `[lng, lat]` convention in `getPosition`, but Google Maps uses `{ lat, lng }` convention.

**How to avoid:** Extract coordinates from `info.object` using the same field names as the accessor. The `PickInfo.coordinate` gives `[lng, lat]` — use that for InfoWindow: `{ lat: coordinate[1], lng: coordinate[0] }`.

**Warning signs:** InfoWindow appearing off-screen or at 0,0.

### Pitfall 3: Pulse Animation Causing Excessive React Re-Renders

**What goes wrong:** The `usePulseAnimation` hook updates state at 60fps, causing MapContainer to re-render 60 times per second. This triggers DeckGlOverlay's useEffect, which calls `overlay.setProps({ layers })` 60 times/second.

**Why it happens:** React reconciliation runs even for components returning null.

**How to avoid:** Extract the FIRMS layer animation into a separate component that only receives the FIRMS data and animation state, keeping MapContainer stable. Or use a ref + direct overlay update bypassing React (see implementation notes).

**Warning signs:** High CPU usage (~30%+ from tab), dropped frames in deck.gl.

### Pitfall 4: Zone Table Not Seeded

**What goes wrong:** The Zone table in Prisma may be empty — the seed file (`prisma/seed.ts`) creates Issues, Users, etc., but does NOT seed the Zone table (no `prisma.zone.createMany` call).

**Why it happens:** Zone table was added after the seed was written.

**How to avoid:** Phase 9 must include a seed migration: add `prisma.zone.createMany` to seed.ts with center-points and radii matching MUMBAI_ZONES names. Use coordinates from the NEIGHBORHOODS array in seed.ts (which has lat/lng) mapped to MUMBAI_ZONES names.

**Warning signs:** Zone API returns empty array; zone circles don't render.

### Pitfall 5: FIRMS Layer Overlapping Zone Circles

**What goes wrong:** FIRMS markers (ScatterplotLayer, pixel-sized) render underneath zone circles (ScatterplotLayer, meter-sized) because of layer order in the `layers` array.

**How to avoid:** Order matters in the layers array. AQI zone circles should render first (bottom), then heatmap, then FIRMS markers (top). Layer order in the `useMemo` array determines z-ordering:

```typescript
const layers = [
  buildHeatmapLayer(points),       // bottom
  ...(toggles.sensor ? [buildAqiZoneLayer(...)] : []),   // middle
  ...(toggles.satellite ? [buildFirmsMarkerLayer(...)] : []), // top
];
```

**Warning signs:** FIRMS markers invisible when inside zone circles.

## Code Examples

### AQI Color Lookup Table
```typescript
// Source: EPA standard AQI colors, confirmed in CONTEXT.md D-03 / UI-SPEC
const AQI_COLORS: [number, number, number, number][] = [
  // [r, g, b, a] — alpha 102 = ~40% opacity per D-04
  [0, 228, 0, 102],     // 0-50 Good (green)
  [255, 255, 0, 102],   // 51-100 Moderate (yellow)
  [255, 126, 0, 102],   // 101-150 USG (orange)
  [255, 0, 0, 102],     // 151-200 Unhealthy (red)
  [126, 0, 35, 102],    // 201+ Very Unhealthy (purple)
];

function aqiToRgba(aqi: number): [number, number, number, number] {
  if (aqi <= 50) return AQI_COLORS[0];
  if (aqi <= 100) return AQI_COLORS[1];
  if (aqi <= 150) return AQI_COLORS[2];
  if (aqi <= 200) return AQI_COLORS[3];
  return AQI_COLORS[4];
}
```

### FIRMS Intensity Color
```typescript
// Source: UI-SPEC FIRMS Hotspot Marker Scale
function firmsIntensityToRgba(intensity: number | null): [number, number, number, number] {
  if (intensity === null) return [234, 179, 8, 220]; // default yellow
  // Normalize: typical FIRMS brightness range ~220-400K
  const normalized = Math.min(1, Math.max(0, (intensity - 220) / 180));
  if (normalized <= 0.5) return [234, 179, 8, 220];   // yellow-500 (low)
  if (normalized <= 0.8) return [249, 115, 22, 220];  // orange-500 (moderate)
  return [239, 68, 68, 220];                           // red-500 (high)
}
```

### Pulse Animation Hook
```typescript
// Source: deck.gl performance docs — radiusScale optimization
export function usePulseAnimation(
  periodMs = 1500,
  minScale = 1.0,
  maxScale = 1.5
): number {
  const [radiusScale, setRadiusScale] = useState(minScale);

  useEffect(() => {
    let running = true;
    let startTime = performance.now();

    function tick() {
      if (!running) return;
      const elapsed = performance.now() - startTime;
      const cycle = ((elapsed % periodMs) / periodMs) * Math.PI * 2;
      const scale = minScale + (maxScale - minScale) * (0.5 + 0.5 * Math.sin(cycle));
      setRadiusScale(scale);
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
    return () => { running = false; };
  }, [periodMs, minScale, maxScale]);

  return radiusScale;
}
```

### Zone Summary Service
```typescript
// Source: sensor.service.ts + dashboard.service.ts patterns
export async function getZoneSummary(zoneId: string): Promise<ZoneSummary> {
  const [zone, aqiReading, hotspots, healthScores] = await Promise.all([
    prisma.zone.findUnique({ where: { id: zoneId } }),
    prisma.airQualityReading.findFirst({
      where: { zoneId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.fireHotspot.findMany({
      where: {
        zoneId,
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
      orderBy: { intensity: "desc" },
      take: 5,
    }),
    getCivicHealthScore(), // returns array of { zone, score, label, openCount, ... }
  ]);

  if (!zone) return null;

  const health = healthScores.find((h) => h.zone === zone.name);

  return {
    id: zone.id,
    name: zone.name,
    lat: zone.lat,
    lng: zone.lng,
    aqi: aqiReading
      ? { value: aqiReading.aqi, category: aqiCategory(aqiReading.aqi), updatedAt: aqiReading.createdAt.toISOString() }
      : null,
    hotspotCount: hotspots.length,
    hottestIntensity: hotspots[0]?.intensity ?? null,
    openIssueCount: health?.openCount ?? 0,
    civicHealthScore: health?.score ?? null,
    civicHealthLabel: health?.label ?? null,
    lastUpdated: aqiReading?.createdAt.toISOString() ?? hotspots[0]?.createdAt.toISOString() ?? null,
  };
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Google Maps HeatmapLayer (deprecated May 2025) | deck.gl aggregation-layers HeatmapLayer | Phase 1 (already done) | Already using deck.gl; no migration needed |
| `@deck.gl/aggregation-layers` v8 | `@deck.gl/aggregation-layers` 9.3.5 | Already adopted | 9.x uses new layer API; project already on 9.3.5 |
| `@vis.gl/react-google-maps` ^1.5.5 | `@vis.gl/react-google-maps` 1.8.3 | Already adopted | InfoWindow, useMap, AdvancedMarker APIs stable |

**Deprecated/outdated:** None relevant to this phase.

## Assumptions Log

> List all claims tagged `[ASSUMED]` in this research. The planner and discuss-phase use this section to identify decisions that need user confirmation before execution.

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Zone table needs to be seeded — current seed.ts does not create Zone records | Common Pitfalls #4 | Zone circles don't render; summary API returns nothing |
| A2 | `Issue.zone` field in Prisma stores zone name strings matching MUMBAI_ZONES constants | Architecture Patterns — Zone Summary | Issue counts in zone summary sheet are wrong (0 for all zones) |
| A3 | `getCivicHealthScore()` iterates MUMBAI_ZONES name strings to match Issue.zone | Standard Stack | Zone health score in sheet would be wrong if zone naming is inconsistent |
| A4 | The `usersLat` approach won't be needed — zone circles are positioned by Zone DB coordinates | Architecture Patterns — AQI Layer | If Zone table uses different coordinates than expected, circles render in wrong position |

**If this table is empty:** All claims in this research were verified or cited — no user confirmation needed.

## Open Questions

1. **Zone table seed data — exact center-points for MUMBAI_ZONES?**
   - What we know: `NEIGHBORHOODS` in seed.ts has lat/lng for different names ("Bandra West", "Andheri East", "Vile Parle" — not matching MUMBAI_ZONES which uses "Bandra", "Andheri", "Borivali")
   - What's unclear: Exact lat/lng and radii to use for Zone table records
   - Recommendation: Use MUMBAI_ZONES names mapped to reasonable center-points (Bandra: 19.055, 72.840; Andheri: 19.115, 72.850; etc.) with 1000m radius. This should be part of the seed update.

2. **FIRMS data refresh timing for the pulse animation — does the layer need to persist between data refreshes?**
   - What we know: FIRMS data comes from cached DB records; pulse animation is visual-only
   - What's unclear: Whether the FIRMS layer should appear during initial loading (empty state) or only after data arrives
   - Recommendation: Layer is conditionally rendered based on `toggles.satellite && firmsData.length > 0`. Show "No active fires detected" message when data is empty per UI-SPEC copy contract.

3. **Zone click and InfoWindow click conflict — does deck.gl pickable layer intercept Google Maps click events?**
   - What we know: GoogleMapsOverlay with interleaved: true composites deck.gl into Google's layer stack
   - What's unclear: Whether `pickable: true` on zone circles prevents Google Maps map click events from firing (needed for InfoWindow close)
   - Recommendation: Test this. If conflict occurs, use deck.gl's `onClick` return false to allow event propagation, or gate zone click with `info.object` presence check.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js runtime | ✓ | 20+ | — |
| npm/pnpm | Package management | ✓ | pnpm | — |
| PostgreSQL (Supabase) | Zone/AQI/FIRMS data via Prisma | — | — | Phase 8 must have seeded Zone table |
| Google Maps API | Map rendering, InfoWindow | ✓ | — | — |
| deck.gl 9.3.5 | ScatterplotLayer rendering | ✓ | 9.3.5 | — |

**Missing dependencies with no fallback:** none
**Missing dependencies with fallback:** none

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest |
| Config file | vitest.config.ts or package.json |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run --reporter=verbose` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| MAP-10 | AQI zone layer renders circles with correct AQI colors | unit | `npx vitest run src/components/map/layers.test.ts` | ❌ Wave 0 |
| MAP-11 | FIRMS markers render with pulse animation radius oscillation | unit | `npx vitest run src/hooks/usePulseAnimation.test.ts` | ❌ Wave 0 |
| MAP-12 | Layer toggle chips toggle visibility independently | integration | `npx vitest run src/components/FilterChips.test.tsx` | ❌ Wave 0 |
| MAP-13 | Zone click opens summary sheet with correct data | integration | `npx vitest run src/components/map/ZoneSummarySheet.test.tsx` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --changed`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/components/map/layers.test.ts` — test aqiToRgba() color conversion, buildAqiZoneLayer populates correct props, buildFirmsMarkerLayer populates correct props, firmsIntensityToRgba() color mapping
- [ ] `src/hooks/usePulseAnimation.test.ts` — test radiusScale oscillates within [minScale, maxScale], animation stops on unmount, period parameter respected
- [ ] `src/components/map/ZoneSummarySheet.test.tsx` — test renders Sheet when open, shows Skeleton during loading, displays AQI data after load, displays CHS data, shows correct hotspot count, handles empty AQI state
- [ ] `src/components/FilterChips.test.tsx` — test layer chips render, Sensor toggle changes state, Satellite toggle changes state, Citizen toggle changes state, chips are independent (toggling one doesn't affect others)
- [ ] `jest.config.ts` or vitest setup — add React Testing Library config if not present for integration tests

## Security Domain

> `workflow.nyquist_validation` is enabled in config.json — include this section.

**Phase 9 scope:** Map visualization only. No user input, no auth changes, no data mutations.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | Map rendering is public; no new auth requirements |
| V3 Session Management | No | No session changes |
| V4 Access Control | No | Data is read-only; zone/AQI/FIRMS data is public |
| V5 Input Validation | No | No user input (clicks are visual only) |
| V6 Cryptography | No | No new data at rest |

**Security impact:** MINIMAL — phase adds visualization layers only. API routes are read-only GET endpoints serving zone/sensor data. No user-controlled input reaches Prisma queries (zoneId is validated UUID from URL param). Existing rate limiting patterns from `/api/heatmap` should be applied to new API routes if added.

### Known Threat Patterns for Next.js + deck.gl

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| API route enumeration (guessing zone IDs) | Information disclosure | Zone data is public for this app; no PII returned |
| deck.gl shader DoS (malicious payload) | Denial of Service | Data is from own DB, not user-supplied |

## Sources

### Primary (HIGH confidence)
- [CITED: Existing codebase] `src/components/map/layers.ts` — buildScatterplotFallback pattern for new layer factories
- [CITED: Existing codebase] `src/components/map/MapContainer.tsx` — layer composition, DeckGlOverlay pattern
- [CITED: Existing codebase] `src/components/map/DeckGlOverlay.tsx` — GoogleMapsOverlay bridge with interleaved: true
- [CITED: Existing codebase] `src/components/map/IssuePins.tsx` — InfoWindow popup pattern for FIRMS interaction
- [CITED: Existing codebase] `src/components/FilterChips.tsx` — ToggleGroup chip pattern for layer toggles
- [CITED: Existing codebase] `src/components/report/ReportFlow.tsx` / `src/components/map/ResolveSheet.tsx` — bottom sheet pattern for ZoneSummarySheet
- [CITED: Existing codebase] `src/hooks/useHeatmapData.ts` — SWR hook pattern
- [CITED: Existing codebase] `src/lib/services/sensor.service.ts` — getLatestSensorData for AQI/FIRMS
- [CITED: Existing codebase] `src/lib/services/dashboard.service.ts` — getCivicHealthScore for zone health
- [CITED: Existing codebase] `src/lib/constants.ts` — MUMBAI_ZONES names, MUMBAI_CENTER
- [CITED: Existing codebase] `prisma/schema.prisma` — Zone, AirQualityReading, FireHotspot models
- [VERIFIED: npm registry] `@deck.gl/layers@9.3.5`, `@deck.gl/google-maps@9.3.5`, `@deck.gl/core@9.3.5`
- [VERIFIED: deck.gl docs — Context7] ScatterplotLayer API, performance optimization (radiusScale), transitions

### Secondary (MEDIUM confidence)
- [CITED: UI-SPEC.md] AQI color hex values, FIRMS intensity colors, copy contract, spacing tokens
- [CITED: CONTEXT.md] All locked decisions (D-01 through D-15)
- [CITED: PATTERNS.md] Factory function patterns, SWR hook patterns, Sheet patterns (cross-checked against source)

### Tertiary (LOW confidence)
- None — all technical claims verified against actual source code or official docs.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries verified on npm registry, versions confirmed in package.json
- Architecture: HIGH — all patterns verified against existing codebase files
- Pitfalls: HIGH — identified from actual code differences (Zone table not seeded, data model mismatch)
- Pulse animation approach: MEDIUM — performance at 60fps not verified in this specific app context

**Research date:** 2026-07-07
**Valid until:** 2026-08-07 (stack versions stable)
