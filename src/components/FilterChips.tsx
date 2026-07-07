"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CATEGORIES } from "@/lib/constants";
import { useIssues } from "@/hooks/useIssues";
import type { LayerToggles } from "@/hooks/useLayerToggles";

/**
 * Multi-select category filter chip row.
 * D-17: all deselected = show all categories
 * D-19: horizontal scrollable row across the top
 * D-20: empty filter state with inline message
 * Pitfall #10: router.replace (not push) to avoid filling back-button history
 * Requires Suspense boundary (useSearchParams).
 */
interface FilterChipsProps {
  layerToggles?: LayerToggles;
  onLayerToggle?: (key: keyof LayerToggles) => void;
}

export function FilterChips({ layerToggles, onLayerToggle }: FilterChipsProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { data } = useIssues();

  const selectedCats = params.get("cats")?.split(",").filter(Boolean) ?? [];

  function handleToggle(slugs: string[]) {
    const searchParams = new URLSearchParams();
    if (slugs.length > 0) searchParams.set("cats", slugs.join(","));
    router.replace(
      `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`,
      { scroll: false }
    );
  }

  function clearFilter() {
    router.replace(pathname, { scroll: false });
  }

  const hasActiveFilter = selectedCats.length > 0;
  const isEmpty = hasActiveFilter && data.length === 0;

  return (
    <div className="absolute top-4 left-4 right-16 z-10">
      {/* Chip row */}
      <div className="flex items-center gap-2 overflow-x-auto rounded-lg bg-white/80 px-2 py-1.5 backdrop-blur shadow-sm">
        <ToggleGroup
          multiple
          value={selectedCats}
          onValueChange={(slugs) => handleToggle(slugs as string[])}
          className="flex gap-1.5 flex-nowrap"
        >
          {/* Phase 9: Layer toggle chips — only if layerToggles provided */}
          {layerToggles && onLayerToggle && (
            <>
              <ToggleGroupItem
                value="__layer_sensor"
                data-state={layerToggles.sensor ? "on" : "off"}
                onClick={(e) => { e.preventDefault(); onLayerToggle("sensor"); }}
                className="h-9 min-w-11 shrink-0 rounded-md px-3 text-xs font-normal transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 data-[state=on]:bg-amber-500 data-[state=on]:text-white data-[state=off]:bg-white/80 data-[state=off]:text-stone-700"
                aria-label="Toggle sensor (AQI) layer"
              >
                Sensor
              </ToggleGroupItem>
              <ToggleGroupItem
                value="__layer_satellite"
                data-state={layerToggles.satellite ? "on" : "off"}
                onClick={(e) => { e.preventDefault(); onLayerToggle("satellite"); }}
                className="h-9 min-w-11 shrink-0 rounded-md px-3 text-xs font-normal transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 data-[state=on]:bg-amber-500 data-[state=on]:text-white data-[state=off]:bg-white/80 data-[state=off]:text-stone-700"
                aria-label="Toggle satellite (FIRMS) layer"
              >
                Satellite
              </ToggleGroupItem>
              <ToggleGroupItem
                value="__layer_citizen"
                data-state={layerToggles.citizen ? "on" : "off"}
                onClick={(e) => { e.preventDefault(); onLayerToggle("citizen"); }}
                className="h-9 min-w-11 shrink-0 rounded-md px-3 text-xs font-normal transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 data-[state=on]:bg-amber-500 data-[state=on]:text-white data-[state=off]:bg-white/80 data-[state=off]:text-stone-700"
                aria-label="Toggle citizen reports"
              >
                Citizen
              </ToggleGroupItem>
              {/* Divider */}
              <div className="w-px h-6 bg-stone-300 mx-1 flex-shrink-0 self-center" />
            </>
          )}

          {CATEGORIES.map((cat) => (
            <ToggleGroupItem
              key={cat.slug}
              value={cat.slug}
              className="h-9 min-w-11 shrink-0 rounded-md px-3 text-xs font-normal transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 data-[state=on]:bg-amber-500 data-[state=on]:text-white"
              aria-label={`Filter by ${cat.name}`}
            >
              {cat.name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {/* Clear button — visible when any chip selected */}
        {hasActiveFilter && (
          <button
            onClick={clearFilter}
            className="shrink-0 ml-1 text-xs text-stone-500 hover:text-stone-900 underline underline-offset-2 transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none"
            aria-label="Clear all filters"
          >
            Clear
          </button>
        )}
      </div>

      {/* D-20: empty filter state — inline below the chip row */}
      {isEmpty && (
        <div className="mt-2 rounded-lg bg-white/80 px-3 py-2 backdrop-blur shadow-sm">
          {/* UI-SPEC line 136 */}
          <p className="text-xs text-stone-600">No issues match these filters</p>
          {/* UI-SPEC line 137 */}
          <p className="text-xs text-stone-500 mt-0.5">
            Try selecting different categories or zoom out to see the whole city.
          </p>
          {/* UI-SPEC line 138 */}
          <button
            onClick={clearFilter}
            className="mt-1.5 text-xs text-amber-600 hover:text-amber-700 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
