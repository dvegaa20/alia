import { Skeleton } from '@/components/ui/skeleton'

export default function AnalyticsLoading() {
  return (
    <div className="space-y-6">
      {/* Header + range selector + refresh */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3 w-40 bg-[#EAE1CD]" />
          <Skeleton className="h-8 w-64 bg-[#EAE1CD]" />
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-52 rounded-lg bg-[#EAE1CD]" />
          <Skeleton className="h-9 w-36 rounded-lg bg-[#EAE1CD]" />
        </div>
      </div>

      {/* 4 KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-3 rounded-lg border border-[#DFD5C0] bg-[#FAF7F0] p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-28 bg-[#EAE1CD]" />
              <Skeleton className="h-8 w-8 rounded-md bg-[#EAE1CD]" />
            </div>
            <Skeleton className="h-9 w-24 bg-[#EAE1CD]" />
            <Skeleton className="h-3 w-32 bg-[#EAE1CD]" />
          </div>
        ))}
      </div>

      {/* 2 Columns */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, col) => (
          <div key={col} className="space-y-4 rounded-lg border border-[#DFD5C0] bg-[#FAF7F0] p-6">
            <div className="space-y-1.5 border-b border-[#DFD5C0]/70 pb-4">
              <Skeleton className="h-5 w-48 bg-[#EAE1CD]" />
              <Skeleton className="h-3 w-64 bg-[#EAE1CD]" />
            </div>
            {Array.from({ length: 5 }).map((_, row) => (
              <div key={row} className="space-y-2">
                <Skeleton className="h-4 w-full bg-[#EAE1CD]" />
                <Skeleton className="h-1.5 w-full rounded-full bg-[#EAE1CD]" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
