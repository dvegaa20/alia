'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import type { PaginationMeta } from '@/types'

interface AdminPaginationProps {
  meta: PaginationMeta
  onPageChange?: (page: number) => void
}

export function AdminPagination({ meta, onPageChange }: AdminPaginationProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const { page, totalPages, total, limit } = meta

  if (total <= 0) return null

  const start = (page - 1) * limit + 1
  const end = Math.min(page * limit, total)

  function pushParams(updates: Record<string, string>) {
    if (onPageChange && updates.page) {
      onPageChange(Number(updates.page))
      return
    }

    const sp = new URLSearchParams(searchParams.toString())
    Object.entries(updates).forEach(([key, value]) => {
      sp.set(key, value)
    })
    router.push(`${pathname}?${sp.toString()}`, { scroll: false })
  }

  return (
    <div className="px-6 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#DFD5C0]">
      <span className="font-mono text-xs tabular-nums text-[#0C354C]/65">
        Mostrando {start}–{end} de {total} resultados
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => pushParams({ page: String(page - 1) })}
          className="px-3 py-1 rounded-[4px] border border-[#DFD5C0] bg-[#F5EEDD] text-[#0C354C] hover:bg-[#EAE1CD] transition-colors font-mono text-xs disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          &lt;
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
          <button
            type="button"
            key={p}
            onClick={() => pushParams({ page: String(p) })}
            className={`px-3 py-1 rounded-[4px] transition-colors font-mono text-xs tabular-nums cursor-pointer ${
              p === page
                ? 'bg-[#16587B] text-white font-medium'
                : 'text-[#0C354C]/75 hover:bg-[#EAE1CD]'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => pushParams({ page: String(page + 1) })}
          className="px-3 py-1 rounded-[4px] border border-[#DFD5C0] bg-[#F5EEDD] text-[#0C354C] hover:bg-[#EAE1CD] transition-colors font-mono text-xs disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          &gt;
        </button>
      </div>
    </div>
  )
}
