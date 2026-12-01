'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Sparkles, Clock, LayoutGrid, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { DirectoryTab, ViewMode } from '@/types'

interface DirectoryShowcaseProps {
  activeTab: DirectoryTab
  allCount: number
  youthCount: number
  newCount: number
  sort?: string
  children: React.ReactNode
}

const DIRECTORY_TAB_TRIGGER_CX =
  'flex-none h-full rounded-full border-0 px-3 sm:px-3.5 py-1.5 text-xs sm:text-[13px] font-medium text-[#0C354C]/75 hover:text-[#0C354C]/75 dark:text-[#0C354C]/75 dark:hover:text-[#0C354C]/75 data-[state=active]:bg-[#16587B] data-[state=active]:text-white data-[state=active]:hover:text-white dark:data-[state=active]:bg-[#16587B] dark:data-[state=active]:text-white dark:data-[state=active]:hover:text-white data-[state=active]:shadow-none cursor-pointer transition-none gap-1.5 shrink-0'

const TAB_BADGE_CX =
  'rounded-full bg-[#124866] text-[#84B3CE] group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white border-none px-1.5 py-0 text-[10px] font-medium tabular-nums'

export function DirectoryShowcase({
  activeTab,
  allCount,
  youthCount,
  newCount,
  sort = 'relevance',
  children,
}: DirectoryShowcaseProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const currentView: ViewMode = (searchParams.get('view') as ViewMode) || 'list'

  const handleTabChange = (nextTab: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('page')

    if (nextTab === 'youth') {
      params.set('type', 'YOUTH_INITIATIVE')
      params.delete('tab')
    } else if (nextTab === 'new') {
      params.set('tab', 'new')
      params.delete('sort')
      if (params.get('type') === 'YOUTH_INITIATIVE') {
        params.delete('type')
      }
    } else {
      params.delete('tab')
      if (params.get('type') === 'YOUTH_INITIATIVE') {
        params.delete('type')
      }
    }

    const qs = params.toString()
    router.push(`/directory${qs ? `?${qs}` : ''}`, { scroll: false })
  }

  const handleViewChange = (view: ViewMode) => {
    const params = new URLSearchParams(searchParams.toString())
    if (view === 'list') {
      params.delete('view')
    } else {
      params.set('view', view)
    }
    const qs = params.toString()
    router.push(`/directory${qs ? `?${qs}` : ''}`, { scroll: false })
  }

  const handleSortChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('sort', value)
    params.delete('page')
    const qs = params.toString()
    router.push(`/directory${qs ? `?${qs}` : ''}`, { scroll: false })
  }

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full space-y-6">
      {/* Top Tab Bar + Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <TabsList className="bg-[#FAF7F0] border border-[#DFD5C0] rounded-full p-0 overflow-x-auto overflow-y-hidden scrollbar-none h-auto group-data-horizontal/tabs:h-auto inline-flex flex-nowrap gap-0 max-w-full w-fit">
          <TabsTrigger value="all" className={`group ${DIRECTORY_TAB_TRIGGER_CX}`}>
            Directorio completo
            <Badge className={TAB_BADGE_CX}>{allCount}</Badge>
          </TabsTrigger>
          <TabsTrigger value="youth" className={`group ${DIRECTORY_TAB_TRIGGER_CX}`}>
            <Sparkles className="size-3.5" strokeWidth={1.5} />
            Iniciativas jóvenes
            <Badge className={TAB_BADGE_CX}>{youthCount}</Badge>
          </TabsTrigger>
          <TabsTrigger value="new" className={`group ${DIRECTORY_TAB_TRIGGER_CX}`}>
            <Clock className="size-3.5" strokeWidth={1.5} />
            Recién sumadas
            <Badge className={TAB_BADGE_CX}>{newCount}</Badge>
          </TabsTrigger>
        </TabsList>

        <div className="flex flex-wrap items-center justify-end gap-3 shrink-0">
          {/* Sort — only visible in list view and outside "Recién sumadas" */}
          {currentView === 'list' && activeTab !== 'new' && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-xs uppercase tracking-[0.06em] text-[#0C354C]/60">
                Ordenar:
              </span>
              <Select value={sort} onValueChange={handleSortChange}>
                <SelectTrigger className="rounded-xl border border-[#DFD5C0] bg-[#FAF7F0] hover:border-[#84B3CE] px-3.5 h-9 text-sm font-medium text-[#0C354C] focus:ring-0">
                  <SelectValue placeholder="Relevancia" />
                </SelectTrigger>
                <SelectContent position="popper" align="end" className="w-45">
                  <SelectItem value="relevance">Relevancia</SelectItem>
                  <SelectItem value="oldest">Antiguas primero</SelectItem>
                  <SelectItem value="name-asc">Nombre (A - Z)</SelectItem>
                  <SelectItem value="name-desc">Nombre (Z - A)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* View Toggle */}
          <div className="flex items-center bg-[#FAF7F0] border border-[#DFD5C0] rounded-full p-1 gap-0.5">
            <button
              type="button"
              onClick={() => handleViewChange('list')}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 cursor-pointer',
                currentView === 'list'
                  ? 'bg-[#16587B] text-white'
                  : 'text-[#0C354C]/75 hover:text-[#16587B]'
              )}
            >
              <LayoutGrid className="size-3.5" strokeWidth={1.5} />
              <span>Lista</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewChange('map')}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 cursor-pointer',
                currentView === 'map'
                  ? 'bg-[#16587B] text-white'
                  : 'text-[#0C354C]/75 hover:text-[#16587B]'
              )}
            >
              <MapPin className="size-3.5" strokeWidth={1.5} />
              <span>Mapa</span>
            </button>
          </div>
        </div>
      </div>

      {/* Unified Directory Content */}
      <div className="w-full">{children}</div>
    </Tabs>
  )
}
