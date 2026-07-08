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
      <div className="flex items-center gap-2 overflow-x-auto border-2 border-border bg-card/95 px-2 py-1.5 backdrop-blur">
        {/* Phase 9: Layer toggle chips — outside ToggleGroup to avoid leaking __layer_* into URL */}
        {layerToggles && onLayerToggle && (
          <div className="flex gap-1.5 flex-nowrap shrink-0" role="group" aria-label="Map layer toggles">
            <button
              type="button"
              data-state={layerToggles.sensor ? "on" : "off"}
              onClick={() => onLayerToggle("sensor")}
              className="h-9 min-w-11 shrink-0 border-2 border-border px-3 text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:border-primary data-[state=off]:bg-card data-[state=off]:text-foreground data-[state=off]:hover:bg-muted"
              aria-label="Toggle sensor (AQI) layer"
              aria-pressed={layerToggles.sensor}
            >
              Sensor
            </button>
            <button
              type="button"
              data-state={layerToggles.satellite ? "on" : "off"}
              onClick={() => onLayerToggle("satellite")}
              className="h-9 min-w-11 shrink-0 border-2 border-border px-3 text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:border-primary data-[state=off]:bg-card data-[state=off]:text-foreground data-[state=off]:hover:bg-muted"
              aria-label="Toggle satellite (FIRMS) layer"
              aria-pressed={layerToggles.satellite}
            >
              Satellite
            </button>
            <button
              type="button"
              data-state={layerToggles.citizen ? "on" : "off"}
              onClick={() => onLayerToggle("citizen")}
              className="h-9 min-w-11 shrink-0 border-2 border-border px-3 text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:border-primary data-[state=off]:bg-card data-[state=off]:text-foreground data-[state=off]:hover:bg-muted"
              aria-label="Toggle citizen reports"
              aria-pressed={layerToggles.citizen}
            >
              Citizen
            </button>
            <div className="w-px h-6 bg-border mx-1 flex-shrink-0 self-center" />
          </div>
        )}

        <ToggleGroup
          multiple
          value={selectedCats}
          onValueChange={(slugs) => handleToggle(slugs as string[])}
          className="flex gap-1.5 flex-nowrap"
        >
          {CATEGORIES.map((cat) => (
            <ToggleGroupItem
              key={cat.slug}
              value={cat.slug}
              className="h-9 min-w-11 shrink-0 border-2 border-border px-3 text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:border-primary"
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
            className="shrink-0 ml-1 text-xs font-bold uppercase tracking-wider text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Clear all filters"
          >
            Clear
          </button>
        )}
      </div>

      {/* D-20: empty filter state — inline below the chip row */}
      {isEmpty && (
        <div className="mt-2 border-2 border-border bg-card px-3 py-2">
          {/* UI-SPEC line 136 */}
          <p className="text-xs font-medium text-foreground">No issues match these filters</p>
          {/* UI-SPEC line 137 */}
          <p className="text-xs text-muted-foreground mt-0.5">
            Try selecting different categories or zoom out to see the whole city.
          </p>
          {/* UI-SPEC line 138 */}
          <button
            onClick={clearFilter}
            className="mt-1.5 text-xs font-bold uppercase tracking-wider text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
