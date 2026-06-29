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
              className={`h-2 w-2 rounded-full transition-transform duration-200 ${
                isActive
                  ? "bg-amber-500 scale-110"
                  : isCompleted
                  ? "bg-stone-500"
                  : "bg-stone-300"
              }`}
            />
            <span
              className={`text-xs ${
                isActive
                  ? "font-semibold text-amber-600"
                  : isCompleted
                  ? "font-normal text-stone-500"
                  : "font-normal text-stone-400"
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
