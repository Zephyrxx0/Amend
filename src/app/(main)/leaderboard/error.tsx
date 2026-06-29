"use client";

export default function LeaderboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="grid h-screen w-screen place-items-center bg-stone-50">
      <div className="text-center">
        <p className="text-sm text-stone-700 mb-2">
          Couldn&apos;t load the leaderboard. Check your connection.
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
