"use client";

type Step = "photo" | "review" | "confirm";

const STEPS: { key: Step; label: string }[] = [
  { key: "photo", label: "Photo" },
  { key: "review", label: "Review" },
  { key: "confirm", label: "Confirm" },
];

interface ProgressDotsProps {
  current: Step;
}

export function ProgressDots({ current }: ProgressDotsProps) {
  const currentIndex = STEPS.findIndex((s) => s.key === current);

  return (
    <div
      className="flex items-center justify-center gap-6"
      role="progressbar"
      aria-label={`Step ${currentIndex + 1} of 3: ${STEPS[currentIndex].label}`}
      aria-valuenow={currentIndex + 1}
      aria-valuemin={1}
      aria-valuemax={3}
    >
      {STEPS.map((step, idx) => {
        const isActive = idx === currentIndex;
        const isCompleted = idx < currentIndex;

        return (
          <div key={step.key} className="flex flex-col items-center gap-1">
            <div
              className={`h-2 w-2 transition-transform duration-200 ${
                isActive
                  ? "scale-110 bg-primary"
                  : isCompleted
                  ? "bg-muted-foreground"
                  : "bg-border"
              }`}
            />
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isActive
                  ? "text-primary"
                  : isCompleted
                  ? "text-muted-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
