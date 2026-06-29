"use client";

// UI-SPEC line 140: error state text
export default function MapError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="grid h-screen w-screen place-items-center bg-stone-50">
      <div className="text-center">
        <p className="text-sm text-stone-700 mb-2">
          Couldn&apos;t load the map. Check your connection and refresh.
        </p>
        <button
          onClick={reset}
          className="text-sm text-amber-600 underline underline-offset-2 hover:text-amber-700"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
