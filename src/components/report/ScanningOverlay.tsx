"use client";

interface ScanningOverlayProps {
  visible: boolean;
}

/** Amber sweep animation over photo during AI processing (D-06). CSS-only, pointer-events-none. */
export function ScanningOverlay({ visible }: ScanningOverlayProps) {
  if (!visible) return null;

  return (
    <div
      className="absolute inset-0 pointer-events-none rounded-lg motion-reduce:animate-none"
      style={{
        background:
          "linear-gradient(to bottom, transparent 0%, rgba(245,158,11,0.15) 40%, rgba(245,158,11,0.25) 50%, rgba(245,158,11,0.15) 60%, transparent 100%)",
        backgroundSize: "100% 200%",
        animation: "scan-sweep 1.8s linear infinite",
      }}
      aria-live="polite"
      aria-label="Analyzing your photo..."
      role="status"
    />
  );
}
