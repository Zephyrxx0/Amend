import { Skeleton } from "@/components/ui/skeleton";

export default function LeaderboardLoading() {
  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-2xl mx-auto px-6 pt-8 pb-4">
        <Skeleton className="h-7 w-36 mb-2" />
        <Skeleton className="h-4 w-80" />
      </div>

      <div className="max-w-2xl mx-auto px-6 pb-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <Skeleton className="h-9 w-48 rounded-md" />
          <Skeleton className="h-9 w-[180px] rounded-md" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6">
        <div className="bg-white rounded-lg border shadow-sm divide-y divide-stone-100">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 py-3 px-4">
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-8 w-8 rounded-full" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-10 ml-auto" />
              <Skeleton className="h-4 w-16 ml-4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
