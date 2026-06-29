---
plan: 01-05
phase: 01-foundation-map-core
status: complete
completed: 2026-06-29
---

# Plan 01-05: Map UI — Full-Screen Living Heatmap — Summary

## What was built

- **`src/components/map/useWebGL2Detection.ts`** — Inline `canvas.getContext('webgl2')` check, optimistic default `true` (no dependencies)
- **`src/components/map/layers.ts`** — `buildHeatmapLayer()`: amber 5-stop AMBER_RANGE, `radiusPixels: 50`, `intensity: 1.5`, `threshold: 0.05`, `aggregation: SUM`, `opacity: 0.75`. `buildScatterplotFallback()`: amber dots `[245,158,11,200]`, `getRadius: 8` pixels. Both: `getPosition: d => [d.lng, d.lat]` (deck.gl GeoJSON convention).
- **`src/components/map/DeckGlOverlay.tsx`** — `GoogleMapsOverlay({ interleaved: true })` in `useMemo`, separate `useEffect`s for map bind vs layer updates. Composites deck.gl WITH map labels.
- **`src/components/map/IssuePins.tsx`** — `AdvancedMarker` per issue, color from `STATUS_PIN_COLORS` + computed OVERDUE detection. Hidden at zoom < 13 (D-15 progressive disclosure via `zoom_changed` listener). `InfoWindow` with photo thumbnail, title, age, "Sign in to verify" / "View on map" action.
- **`src/components/FilterChips.tsx`** — `ToggleGroup multiple` (base-ui API), 6 chip items from CATEGORIES. URL-bound via `router.replace` (Pitfall #10). Active: `data-[state=on]:bg-amber-500 data-[state=on]:text-white`. Empty filter state with exact UI-SPEC strings (D-20).
- **`src/components/map/MapContainer.tsx`** — `APIProvider` + `Map` (Vector mapId from env, `defaultZoom: 11`, MUMBAI_CENTER, `gestureHandling: greedy`, `disableDefaultUI`, `reuseMaps`). `DeckGlOverlay` + `IssuePins` + `FilterChips` + `UserMenu`. `Suspense` wrappers for useSearchParams consumers.
- **`src/app/(main)/page.tsx`** — `dynamic()` import of MapContainer with `ssr: false`. Loading: "Loading map..."
- **`src/app/(main)/layout.tsx`** — Suspense wrapper
- **`src/app/(main)/loading.tsx`** — "Loading map..." centered on stone-50
- **`src/app/(main)/error.tsx`** — "Couldn't load the map. Check your connection and refresh." with retry

## Self-Check: PASSED

- `pnpm tsc --noEmit` exits 0
- All deck.gl layer factories type-check
- ToggleGroup uses correct base-ui API (`multiple` prop, not `type="multiple"`)
- FilterChips + IssuePins properly wrapped in Suspense for useSearchParams

## Human verification pending (Task 5 checkpoint)

Requires real `.env.local` (Google Maps API key, Vector Map ID, DB populated with seed data):
1. `pnpm dev` → http://localhost:3000 → "Loading map..."
2. Google Map of Mumbai appears at zoom 11
3. Amber heatmap visible over Bandra/Andheri/Powai neighborhoods
4. Zoom to 14+ → colored status pins appear
5. Click "Pothole" chip → only pothole pins; URL → `?cats=pothole`
6. Disable WebGL2 in DevTools → ScatterplotLayer renders (no banner)
7. Mobile viewport → chip row scrolls horizontally

## Key files created

- `src/components/map/useWebGL2Detection.ts`
- `src/components/map/layers.ts`
- `src/components/map/DeckGlOverlay.tsx`
- `src/components/map/MapContainer.tsx`
- `src/components/map/IssuePins.tsx`
- `src/components/FilterChips.tsx`
- `src/app/(main)/page.tsx`
- `src/app/(main)/layout.tsx`
- `src/app/(main)/loading.tsx`
- `src/app/(main)/error.tsx`
