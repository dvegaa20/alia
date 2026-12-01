'use client'

import { useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { SearchX, Rocket } from 'lucide-react'
import { OrganizationCard } from './organization-card'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { MapView } from './map-view'
import type { ViewMode, ResultsGridProps } from '@/types'

function buildPageHref(page: number, searchParams: { toString(): string }) {
  const params = new URLSearchParams(searchParams.toString())
  if (page > 1) {
    params.set('page', String(page))
  } else {
    params.delete('page')
  }
  const qs = params.toString()
  return `/directory${qs ? `?${qs}` : ''}`
}

export function ResultsGrid({
  organizations,
  mapPoints,
  total,
  currentPage,
  totalPages,
  searchQuery,
  activeTab = 'all',
}: ResultsGridProps) {
  const searchParams = useSearchParams()

  const currentView: ViewMode = (searchParams.get('view') as ViewMode) || 'list'

  const hasResults = organizations.length > 0

  return (
    <section className="flex-1 min-w-0 space-y-8">
      {/* Content: List View or Map View */}
      <AnimatePresence mode="wait">
        {currentView === 'map' ? (
          <motion.div
            key="map-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <MapView total={total} mapPoints={mapPoints} />
          </motion.div>
        ) : hasResults ? (
          <motion.div
            key={`grid-${activeTab}-${searchQuery}-${currentPage}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6"
          >
            {organizations.map((org, idx) => (
              <motion.div
                key={org.slug}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
              >
                <OrganizationCard {...org} surface="on-merino" />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center justify-center py-24 text-center rounded-[20px] border border-border bg-surface px-6"
          >
            <div className="size-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-5">
              {!searchQuery && activeTab === 'youth' ? (
                <Rocket className="size-8" strokeWidth={1.5} />
              ) : (
                <SearchX className="size-8" strokeWidth={1.5} />
              )}
            </div>
            <h2 className="font-sans text-2xl font-semibold text-foreground mb-2">
              {!searchQuery && activeTab === 'youth' ? 'Sin iniciativas jóvenes' : 'Sin resultados'}
            </h2>
            <p className="font-sans text-sm text-foreground-secondary max-w-sm">
              {searchQuery
                ? `No encontramos organizaciones para "${searchQuery}". Intenta con otro término.`
                : activeTab === 'youth'
                  ? 'Aún no hay iniciativas jóvenes disponibles con los filtros actuales.'
                  : 'No hay organizaciones disponibles con los filtros actuales.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pagination */}
      {currentView === 'list' && totalPages > 1 && (
        <motion.footer
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="pt-8"
        >
          <Pagination>
            <PaginationContent>
              {currentPage > 1 && (
                <PaginationItem>
                  <PaginationPrevious
                    href={buildPageHref(currentPage - 1, searchParams)}
                    text="Anterior"
                  />
                </PaginationItem>
              )}

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((page) => {
                  if (page === 1 || page === totalPages) return true
                  if (Math.abs(page - currentPage) <= 1) return true
                  return false
                })
                .reduce<(number | 'ellipsis')[]>((acc, page, idx, arr) => {
                  if (idx > 0 && page - (arr[idx - 1] as number) > 1) {
                    acc.push('ellipsis')
                  }
                  acc.push(page)
                  return acc
                }, [])
                .map((item, idx) =>
                  item === 'ellipsis' ? (
                    <PaginationItem key={`ellipsis-${idx}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={item}>
                      <PaginationLink
                        href={buildPageHref(item, searchParams)}
                        isActive={item === currentPage}
                      >
                        {item}
                      </PaginationLink>
                    </PaginationItem>
                  )
                )}

              {currentPage < totalPages && (
                <PaginationItem>
                  <PaginationNext
                    href={buildPageHref(currentPage + 1, searchParams)}
                    text="Siguiente"
                  />
                </PaginationItem>
              )}
            </PaginationContent>
          </Pagination>
        </motion.footer>
      )}
    </section>
  )
}
