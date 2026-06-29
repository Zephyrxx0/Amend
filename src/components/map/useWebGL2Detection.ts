"use client";

import { useEffect, useState } from "react";

/**
 * Detects WebGL2 availability for the deck.gl HeatmapLayer fallback decision.
 * D-21/D-22: if WebGL2 unavailable, caller renders ScatterplotLayer — no visual cue.
 * Defaults to true (optimistic) to avoid flash of fallback on supported devices.
 */
export function useWebGL2Detection(): boolean {
  const [supported, setSupported] = useState(true); // optimistic default

  useEffect(() => {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    setSupported(gl !== null);
  }, []);

  return supported;
}
