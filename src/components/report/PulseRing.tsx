"use client";

interface PulseRingProps {
  active: boolean;
}

/** One-shot expanding ring animation for nearby pins. D-12: highlights nearby issues on confirm step. */
export function PulseRing({ active }: PulseRingProps) {
  if (!active) return null;

  return (
    <div
      className="absolute left-1/2 top-1/2 h-6 w-6 rounded-full border-2 border-amber-500/60 pointer-events-none motion-reduce:hidden"
      style={{
        animation: "pulse-expand 2s ease-out forwards",
      }}
      aria-hidden="true"
    />
  );
}
