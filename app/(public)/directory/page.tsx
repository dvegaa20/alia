import { Suspense } from 'react'
import { type Metadata } from 'next'
import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'
import { getPublishedMapPoints, getPublishedOrgs } from '@/server/queries/organizations'
import { getAllCategoriesWithCount } from '@/server/queries/categories'
import { SidebarFilters } from '@/components/public/directory/sidebar-filters'
import { ResultsGrid } from '@/components/public/directory/results-grid'
import { DirectoryShowcase } from '@/components/public/directory/directory-showcase'
import { DirectoryHeader } from '@/components/public/directory/directory-header'
import { Button } from '@/components/ui/button'
import { isCauseType } from '@/lib/constants'
import type { CauseType } from '@/prisma/generated/enums'
import type { OrganizationCardProps } from '@/components/public/directory/organization-card'
import type { DirectoryTab } from '@/types'

export const metadata: Metadata = {
  title: 'Directorio',
  description:
    'Explora el directorio completo de organizaciones sociales verificadas. Filtra por categoría, estado y ciudad.',
  alternates: { canonical: '/directory' },
}

function hasUrgentNeeds(needs: unknown): boolean {
  return (
    Array.isArray(needs) &&
    needs.some(
      (n: { title?: string; urgency?: string }) => Boolean(n?.title) && n?.urgency === 'alta'
    )
  )
}

function mapOrgToCard(org: {
  slug: string
  name: string
  shortDescription: string
  categories?: { name: string }[]
  locations?: { city: string; state: string }[]
  coverImageUrl?: string | null
  logoUrl?: string | null
  verified: boolean
  causeType: string
  isTemporary: boolean
  temporaryNote?: string | null
  isDonatariaAutorizada: boolean
  needs?: unknown
}): OrganizationCardProps {
  const primaryLocation = org.locations?.[0]
  const extraLocationsCount = Math.max(0, (org.locations?.length ?? 0) - 1)

  return {
    slug: org.slug,
    name: org.name,
    description: org.shortDescription,
    categories: org.categories?.map((c) => c.name) || ['Organización'],
    location: primaryLocation ? `${primaryLocation.city}, ${primaryLocation.state}` : 'México',
    extraLocationsCount,
    coverImage: org.coverImageUrl || '/images/landscape3.jpg',
    logoImage: org.logoUrl || '',
    verified: org.verified,
    causeType: (isCauseType(org.causeType) ? org.causeType : 'ONG') as CauseType,
    isTemporary: org.isTemporary,
    temporaryNote: org.temporaryNote,
    isDonatariaAutorizada: org.isDonatariaAutorizada,
    hasUrgentNeeds: hasUrgentNeeds(org.needs),
  }
}

export default async function DirectoryPage(props: {
  searchParams: Promise<{
    q?: string
    category?: string
    page?: string
    state?: string
    city?: string
    verified?: string
    sort?: string
    type?: string
    tab?: string
    donataria?: string
    temporary?: string
  }>
}) {
  const searchParams = await props.searchParams
  const query = searchParams?.q || ''
  const page = Number(searchParams?.page) || 1
  const categorySlug = searchParams?.category
  const state = searchParams?.state
  const city = searchParams?.city
  const verified = searchParams?.verified === 'true' ? true : undefined
  const sort = searchParams?.sort
  const causeType: CauseType | undefined = isCauseType(searchParams?.type)
    ? searchParams.type
    : undefined
  const activeTab: DirectoryTab =
    causeType === 'YOUTH_INITIATIVE' ? 'youth' : searchParams?.tab === 'new' ? 'new' : 'all'
  const effectiveCauseType = activeTab === 'youth' ? 'YOUTH_INITIATIVE' : causeType
  const effectiveSort = activeTab === 'new' ? undefined : sort
  const isDonatariaAutorizada = searchParams?.donataria === 'true' ? true : undefined
  const isTemporary = searchParams?.temporary === 'true' ? true : undefined

  const sharedFilters = {
    query: query || undefined,
    categorySlug,
    state,
    city,
    verified,
    isDonatariaAutorizada,
    isTemporary,
  }

  // eslint-disable-next-line react-hooks/purity -- Server Component per-request 60-day cutoff
  const recentCutoff = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)

  const [recentWindowCheck, categoriesResult, otherTabResult, allTotalWhenNew] = await Promise.all([
    getPublishedOrgs({
      ...sharedFilters,
      causeType: activeTab === 'youth' ? undefined : effectiveCauseType,
      limit: 1,
      createdAfter: recentCutoff,
    }),
    getAllCategoriesWithCount({
      query: query || undefined,
      state,
      city,
      verified,
      isDonatariaAutorizada,
      isTemporary,
      causeType: effectiveCauseType,
    }),
    activeTab === 'youth'
      ? getPublishedOrgs({
          ...sharedFilters,
          limit: 1,
        })
      : getPublishedOrgs({
          ...sharedFilters,
          causeType: 'YOUTH_INITIATIVE',
          limit: 1,
        }),
    activeTab === 'new'
      ? getPublishedOrgs({
          ...sharedFilters,
          causeType: effectiveCauseType,
          limit: 1,
        })
      : Promise.resolve(null),
  ])

  const hasRecent60Days = (recentWindowCheck.meta?.total ?? 0) > 0
  const effectiveCreatedAfter = activeTab === 'new' && hasRecent60Days ? recentCutoff : undefined
  const effectiveLimit = activeTab === 'new' && !hasRecent60Days ? 6 : 12

  const [result, mapResult] = await Promise.all([
    getPublishedOrgs({
      ...sharedFilters,
      page: activeTab === 'new' && !hasRecent60Days ? 1 : page,
      limit: effectiveLimit,
      sort: effectiveSort,
      causeType: effectiveCauseType,
      createdAfter: effectiveCreatedAfter,
    }),
    getPublishedMapPoints({
      ...sharedFilters,
      causeType: effectiveCauseType,
      createdAfter: effectiveCreatedAfter,
    }),
  ])

  const categories = categoriesResult.data || []
  const organizations: OrganizationCardProps[] = (result.data || []).map(mapOrgToCard)
  const meta = result.meta || { total: 0, page: 1, limit: effectiveLimit, totalPages: 0 }
  const allCount =
    activeTab === 'youth'
      ? (otherTabResult.meta?.total ?? 0)
      : activeTab === 'new'
        ? (allTotalWhenNew?.meta?.total ?? meta.total)
        : meta.total
  const youthCount = activeTab === 'youth' ? meta.total : (otherTabResult.meta?.total ?? 0)
  const newCount = hasRecent60Days ? (recentWindowCheck.meta?.total ?? 0) : Math.min(allCount, 6)
  const mapPoints = mapResult.data || []

  return (
    <div
      data-nav-theme="light"
      className="pt-28 pb-20 w-full max-w-[1440px] mx-auto px-6 md:px-10 lg:px-14 flex flex-col gap-6 lg:gap-8"
    >
      <DirectoryHeader activeTab={activeTab} />

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-10">
        <Suspense>
          <SidebarFilters
            searchQuery={query}
            categories={categories}
            activeCategorySlug={categorySlug}
            activeCauseType={effectiveCauseType}
            activeState={state}
            activeCity={city}
            activeVerified={verified}
            activeDonataria={isDonatariaAutorizada}
            activeTemporary={isTemporary}
            totalResults={meta.total}
          />
        </Suspense>

        <div className="flex-1 min-w-0 w-full">
          {!result.success ? (
            <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border border-[#DFD5C0] bg-[#FAF7F0] px-6 space-y-4">
              <div className="size-14 rounded-xl bg-[#C84B31]/10 border border-[#C84B31]/25 text-[#C84B31] flex items-center justify-center">
                <AlertTriangle className="size-7" strokeWidth={1.5} />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-sans text-xl font-medium text-[#0C354C]">
                  No pudimos cargar el directorio
                </h2>
                <p className="font-sans text-sm text-[#0C354C]/70 max-w-md">
                  Ocurrió un problema temporal al consultar la base de datos. Intenta recargar la
                  página.
                </p>
              </div>
              <Button
                asChild
                className="rounded-full bg-[#16587B] hover:bg-[#0C354C] text-white px-5"
              >
                <Link href="/directory">Reintentar</Link>
              </Button>
            </div>
          ) : (
            <Suspense>
              <DirectoryShowcase
                activeTab={activeTab}
                allCount={allCount}
                youthCount={youthCount}
                newCount={newCount}
                sort={effectiveSort}
              >
                <ResultsGrid
                  organizations={organizations}
                  mapPoints={mapPoints}
                  total={meta.total}
                  currentPage={meta.page}
                  totalPages={meta.totalPages}
                  searchQuery={query}
                  sort={effectiveSort}
                  activeTab={activeTab}
                />
              </DirectoryShowcase>
            </Suspense>
          )}
        </div>
      </div>
    </div>
  )
}
