"use client";

import { useEffect, useState } from "react";

/**
 * Animation hook that oscillates a value between minScale and maxScale
 * using requestAnimationFrame and sinusoidal timing.
 * Used for FIRMS hotspot pulse animation (D-07).
 *
 * Performance note: This hook updates at 60fps via rAF. It should be used
 * in an isolated component (FirmsOverlay) to prevent re-rendering MapContainer.
 *
 * @param periodMs - Full oscillation period in ms (default 1500)
 * @param minScale - Minimum value (default 1.0 — 8px base radius)
 * @param maxScale - Maximum value (default 1.5 — 12px peak radius)
 * @returns Current scale value, oscillating between min and max
 */
export function usePulseAnimation(
  periodMs = 1500,
  minScale = 1.0,
  maxScale = 1.5
): number {
  const [radiusScale, setRadiusScale] = useState(minScale);

  useEffect(() => {
    let running = true;
    const startTime = performance.now();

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
