import { Skeleton } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-2xl mx-auto px-6 pt-16 pb-4">
        <Skeleton className="h-7 w-56 mb-2" />
        <Skeleton className="h-4 w-72" />
      </div>

      {/* Stats Grid */}
      <div className="max-w-2xl mx-auto px-6 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-lg border p-4">
              <Skeleton className="h-3 w-16 mb-2" />
              <Skeleton className="h-8 w-12" />
            </div>
          ))}
        </div>
      </div>

      {/* Civic Health Score */}
      <div className="max-w-2xl mx-auto px-6 pb-8">
        <Skeleton className="h-5 w-48 mb-4" />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      </div>

      {/* AI Insights */}
      <div className="max-w-2xl mx-auto px-6 pb-8">
        <Skeleton className="h-5 w-32 mb-4" />
        <div className="bg-white rounded-lg border p-6 space-y-4">
          <Skeleton className="h-10 w-40 rounded-md" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-stone-50 rounded-lg border p-4 h-32 space-y-2">
                <Skeleton className="h-4 w-1/2 mb-2" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* User Management */}
      <div className="max-w-2xl mx-auto px-6 pb-8">
        <Skeleton className="h-5 w-48 mb-4" />
        <div className="bg-white rounded-lg border shadow-sm p-6">
          <Skeleton className="h-[200px] w-full" />
        </div>
      </div>
    </div>
  );
}
