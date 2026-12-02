import { Skeleton } from '@/components/ui/skeleton'

export default function AdminDashboardLoading() {
  return (
    <div className="space-y-8">
      {/* Stats Grid Skeleton */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-[#DFD5C0] bg-[#FAF7F0] p-6">
            <Skeleton className="h-3 w-36 bg-[#EAE1CD]" />
            <div className="flex items-baseline justify-between gap-2">
              <Skeleton className="h-9 w-16 bg-[#EAE1CD]" />
              <Skeleton className="h-5 w-24 rounded-[4px] bg-[#EAE1CD]" />
            </div>
          </div>
        ))}
      </section>

      {/* Table Skeleton */}
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 max-w-sm flex-1 rounded-lg bg-[#EAE1CD]" />
          <Skeleton className="h-10 w-36 rounded-lg bg-[#EAE1CD]" />
        </div>

        <div className="overflow-hidden rounded-xl border border-[#DFD5C0] bg-[#FAF7F0]">
          <div className="flex items-center gap-4 border-b border-[#DFD5C0] bg-[#EAE1CD]/60 px-4 py-3">
            <Skeleton className="h-3.5 w-12 bg-[#DFD5C0]" />
            <Skeleton className="h-3.5 w-40 flex-1 bg-[#DFD5C0]" />
            <Skeleton className="h-3.5 w-20 bg-[#DFD5C0]" />
            <Skeleton className="h-3.5 w-20 bg-[#DFD5C0]" />
            <Skeleton className="h-3.5 w-16 bg-[#DFD5C0]" />
          </div>

          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 border-b border-[#DFD5C0]/70 px-4 py-4 last:border-0"
            >
              <Skeleton className="h-10 w-10 rounded-lg bg-[#EAE1CD]" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-48 bg-[#EAE1CD]" />
                <Skeleton className="h-3 w-32 bg-[#EAE1CD]" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full bg-[#EAE1CD]" />
              <Skeleton className="h-4 w-16 bg-[#EAE1CD]" />
              <Skeleton className="h-8 w-8 rounded-lg bg-[#EAE1CD]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
