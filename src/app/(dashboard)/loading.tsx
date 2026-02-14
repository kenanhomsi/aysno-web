export default function DashboardLoading() {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome banner skeleton */}
      <div className="h-40 animate-shimmer rounded-2xl" />

      {/* Stat cards skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-border bg-card p-6 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-3">
                <div className="h-3 w-20 animate-shimmer rounded" />
                <div className="h-8 w-16 animate-shimmer rounded" />
                <div className="h-3 w-28 animate-shimmer rounded" />
              </div>
              <div className="size-12 animate-shimmer rounded-xl" />
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions skeleton */}
      <div className="space-y-4">
        <div className="h-5 w-32 animate-shimmer rounded" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-border bg-card p-4 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <div className="size-10 animate-shimmer rounded-lg" />
                <div className="space-y-2">
                  <div className="h-3 w-20 animate-shimmer rounded" />
                  <div className="h-2.5 w-28 animate-shimmer rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
