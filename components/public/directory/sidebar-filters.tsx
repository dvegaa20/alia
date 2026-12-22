'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Grid2x2,
  GraduationCap,
  TreePine,
  Stethoscope,
  Hash,
  X,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { CAUSE_TYPE_OPTIONS } from '@/lib/constants'
import { MEXICO_STATES } from '@/lib/mexico-states'
import { getAvailableCities } from '@/server/actions'
import { OrgSearchTrigger } from '@/components/public/search/org-search-command'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
} from '@/components/ui/select'

import type { SidebarFiltersProps } from '@/types'

const iconMap: Record<string, React.ElementType> = {
  educacion: GraduationCap,
  'medio-ambiente': TreePine,
  salud: Stethoscope,
}

export function SidebarFilters({
  searchQuery = '',
  categories = [],
  activeCategorySlug = '',
  activeCauseType,
  activeState,
  activeCity,
  activeVerified,
  activeDonataria,
  activeTemporary,
  totalResults = 0,
}: SidebarFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false)
  const [availableCities, setAvailableCities] = useState<string[]>([])
  const [isCitiesLoading, startCitiesTransition] = useTransition()

  useEffect(() => {
    if (!activeState) return
    startCitiesTransition(async () => {
      const result = await getAvailableCities(activeState)
      setAvailableCities(result.data || [])
    })
  }, [activeState])

  const citiesForState = activeState ? availableCities : []

  const activeFilterCount = [
    Boolean(searchQuery),
    Boolean(activeCategorySlug),
    Boolean(activeCauseType),
    Boolean(activeState),
    Boolean(activeCity),
    activeVerified === true,
    activeDonataria === true,
    activeTemporary === true,
  ].filter(Boolean).length

  const pushDirectoryParams = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString())
    mutate(params)
    params.delete('page')
    const qs = params.toString()
    router.push(`/directory${qs ? `?${qs}` : ''}`, { scroll: false })
  }

  const clearAllFilters = () => {
    pushDirectoryParams((params) => {
      params.delete('q')
      params.delete('category')
      params.delete('type')
      params.delete('state')
      params.delete('city')
      params.delete('verified')
      params.delete('donataria')
      params.delete('temporary')
    })
    setIsMobileFiltersOpen(false)
  }

  const clearSearchQuery = () => {
    pushDirectoryParams((params) => {
      params.delete('q')
    })
  }

  const handleCategoryClick = (slug: string | null) => {
    pushDirectoryParams((params) => {
      if (slug) {
        params.set('category', slug)
      } else {
        params.delete('category')
      }
    })
    setIsDialogOpen(false)
    setIsMobileFiltersOpen(false)
  }

  const renderFilterControls = (idPrefix: string) => (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-primary">
            Filtros
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:text-primary-hover transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3" strokeWidth={1.75} />
              Limpiar ({activeFilterCount})
            </button>
          )}
        </div>
        <h2 className="font-sans text-lg font-semibold text-foreground">Explorar por causa</h2>

        {searchQuery && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#DFD5C0] bg-[#F5EEDD]/70 px-3 py-1.5 text-xs text-[#0C354C]">
            <span className="truncate">
              Búsqueda: <strong className="font-medium">&ldquo;{searchQuery}&rdquo;</strong>
            </span>
            <button
              type="button"
              onClick={clearSearchQuery}
              aria-label="Limpiar búsqueda"
              className="text-foreground-muted hover:text-primary transition-colors shrink-0 cursor-pointer"
            >
              <X className="size-3.5" strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>

      {/* Categories */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleCategoryClick(null)}
            className={cn(
              'flex-1 min-w-0 rounded-xl px-3.5 py-2.5 flex items-center gap-3 transition-colors duration-200 text-left cursor-pointer',
              !activeCategorySlug
                ? 'bg-primary/10 text-primary font-semibold'
                : 'text-foreground-secondary hover:bg-background/70 hover:text-primary'
            )}
          >
            <Grid2x2 className="size-4 shrink-0" strokeWidth={1.5} />
            <span className="font-sans text-sm flex-1 truncate">Todas las causas</span>
          </button>
          <OrgSearchTrigger variant="light" />
        </div>

        {categories.slice(0, 4).map((category) => {
          const Icon = iconMap[category.slug] || Hash
          const isActive = activeCategorySlug === category.slug
          const count = category._count.organizations

          return (
            <button
              key={`${idPrefix}-${category.id}`}
              type="button"
              onClick={() => handleCategoryClick(category.slug)}
              className={cn(
                'w-full rounded-xl px-3.5 py-2.5 flex items-center gap-3 transition-colors duration-200 text-left cursor-pointer',
                isActive
                  ? 'bg-primary/10 text-primary font-semibold'
                  : 'text-foreground-secondary hover:bg-background/70 hover:text-primary'
              )}
            >
              <Icon className="size-4 shrink-0" strokeWidth={1.5} />
              <span className="font-sans text-sm flex-1 truncate">{category.name}</span>
              <span
                className={cn(
                  'font-mono text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-full',
                  count > 0
                    ? 'text-primary bg-primary/10'
                    : 'text-foreground-muted bg-background/60'
                )}
              >
                {count}
              </span>
            </button>
          )
        })}

        {categories.length > 4 && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <button
                type="button"
                className="w-full rounded-xl px-3.5 py-2.5 flex items-center gap-3 transition-colors duration-200 text-foreground-muted hover:bg-background/70 hover:text-primary cursor-pointer"
              >
                <Grid2x2 className="size-4 shrink-0" strokeWidth={1.5} />
                <span className="font-sans text-sm font-medium">Ver todas las causas</span>
              </button>
            </DialogTrigger>

            <DialogContent
              className="sm:max-w-[700px] gap-6 px-6 sm:px-8 py-8 rounded-[20px] border border-border bg-surface shadow-none ring-0 max-h-[90vh] overflow-y-auto"
              data-lenis-prevent
            >
              <DialogHeader>
                <DialogTitle className="text-2xl font-sans font-semibold text-center mb-2 text-foreground">
                  Todas las causas
                </DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((category) => {
                  const Icon = iconMap[category.slug] || Hash
                  const isActive = activeCategorySlug === category.slug

                  return (
                    <button
                      key={`dialog-${category.id}`}
                      type="button"
                      onClick={() => handleCategoryClick(category.slug)}
                      className={cn(
                        'flex flex-col items-center justify-center p-5 rounded-[20px] border text-center transition-all duration-200 cursor-pointer',
                        isActive
                          ? 'bg-primary/10 border-primary text-primary'
                          : 'border-border bg-background/40 text-foreground-secondary hover:border-rock-blue hover:text-primary'
                      )}
                    >
                      <Icon className="size-7 mb-2.5" strokeWidth={1.5} />
                      <span className="font-sans font-semibold text-sm mb-1 leading-tight">
                        {category.name}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-foreground-muted">
                        {category._count.organizations} ONG
                        {category._count.organizations !== 1 && 's'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Location & Status Switches */}
      <div className="border-t border-border pt-5 space-y-5">
        {/* Tipo de causa */}
        <div className="space-y-2">
          <Label className="text-[11px] font-medium uppercase tracking-[0.04em] text-foreground-muted">
            Tipo de causa
          </Label>
          <Select
            value={activeCauseType || 'all'}
            onValueChange={(value) => {
              pushDirectoryParams((params) => {
                if (value && value !== 'all') {
                  params.set('type', value)
                  if (value === 'YOUTH_INITIATIVE') {
                    params.delete('tab')
                  }
                } else {
                  params.delete('type')
                }
              })
            }}
          >
            <SelectTrigger className="w-full h-10 bg-[#F5EEDD]/70 border border-[#DFD5C0] hover:border-[#84B3CE] rounded-xl text-sm font-sans text-[#0C354C]">
              <SelectValue placeholder="Todos los tipos" />
            </SelectTrigger>
            <SelectContent position="popper" className="max-h-64" data-lenis-prevent>
              <SelectGroup>
                <SelectItem value="all">Todos los tipos</SelectItem>
                {CAUSE_TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        {/* Estado */}
        <div className="space-y-2">
          <Label className="text-[11px] font-medium uppercase tracking-[0.04em] text-foreground-muted">
            Estado
          </Label>
          <Select
            value={activeState || 'all'}
            onValueChange={(value) => {
              pushDirectoryParams((params) => {
                if (value && value !== 'all') {
                  params.set('state', value)
                } else {
                  params.delete('state')
                }
                params.delete('city')
              })
            }}
          >
            <SelectTrigger className="w-full h-10 bg-[#F5EEDD]/70 border border-[#DFD5C0] hover:border-[#84B3CE] rounded-xl text-sm font-sans text-[#0C354C]">
              <SelectValue placeholder="Todo México" />
            </SelectTrigger>
            <SelectContent position="popper" className="max-h-64" data-lenis-prevent>
              <SelectGroup>
                <SelectItem value="all">Todo México</SelectItem>
                {MEXICO_STATES.map((state) => (
                  <SelectItem key={state.slug} value={state.name}>
                    {state.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        {/* Municipio */}
        {activeState && (
          <div className="space-y-2">
            <Label className="text-[11px] font-medium uppercase tracking-[0.04em] text-foreground-muted">
              Municipio
            </Label>
            <Select
              value={activeCity || 'all'}
              onValueChange={(value) => {
                pushDirectoryParams((params) => {
                  if (value && value !== 'all') {
                    params.set('city', value)
                  } else {
                    params.delete('city')
                  }
                })
              }}
            >
              <SelectTrigger className="w-full h-10 bg-[#F5EEDD]/70 border border-[#DFD5C0] hover:border-[#84B3CE] rounded-xl text-sm font-sans text-[#0C354C]">
                <SelectValue
                  placeholder={isCitiesLoading ? 'Cargando...' : 'Todos los municipios'}
                />
              </SelectTrigger>
              <SelectContent position="popper" className="max-h-72" data-lenis-prevent>
                <SelectGroup>
                  <SelectItem value="all">Todos los municipios</SelectItem>
                  {citiesForState.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Verified Toggle */}
        <div className="flex items-center justify-between pt-1">
          <Label
            htmlFor={`${idPrefix}-verified-toggle`}
            className="font-sans text-sm font-medium text-foreground-secondary cursor-pointer"
          >
            Solo verificadas
          </Label>
          <Switch
            id={`${idPrefix}-verified-toggle`}
            checked={activeVerified === true}
            onCheckedChange={(checked) => {
              pushDirectoryParams((params) => {
                if (checked) {
                  params.set('verified', 'true')
                } else {
                  params.delete('verified')
                }
              })
            }}
          />
        </div>

        {/* Donataria Autorizada Toggle */}
        <div className="flex items-center justify-between">
          <Label
            htmlFor={`${idPrefix}-donataria-toggle`}
            className="font-sans text-sm font-medium text-foreground-secondary cursor-pointer"
          >
            Donataria Autorizada (ISR)
          </Label>
          <Switch
            id={`${idPrefix}-donataria-toggle`}
            checked={activeDonataria === true}
            onCheckedChange={(checked) => {
              pushDirectoryParams((params) => {
                if (checked) {
                  params.set('donataria', 'true')
                } else {
                  params.delete('donataria')
                }
              })
            }}
          />
        </div>

        {/* Temporary / Seasonal Toggle */}
        <div className="flex items-center justify-between">
          <Label
            htmlFor={`${idPrefix}-temporary-toggle`}
            className="font-sans text-sm font-medium text-foreground-secondary cursor-pointer"
          >
            Solo causas temporales
          </Label>
          <Switch
            id={`${idPrefix}-temporary-toggle`}
            checked={activeTemporary === true}
            onCheckedChange={(checked) => {
              pushDirectoryParams((params) => {
                if (checked) {
                  params.set('temporary', 'true')
                } else {
                  params.delete('temporary')
                }
              })
            }}
          />
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile & Tablet (< lg) Filter Drawer Trigger */}
      <div className="lg:hidden flex items-center justify-between bg-[#FAF7F0] p-2.5 rounded-2xl border border-[#DFD5C0]">
        <Sheet open={isMobileFiltersOpen} onOpenChange={setIsMobileFiltersOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-xl text-[#0C354C] hover:bg-[#EAE1CD]/60 gap-2 px-3"
            >
              <SlidersHorizontal className="size-4 text-[#16587B]" strokeWidth={1.75} />
              <span className="font-sans font-medium text-sm">Filtros</span>
              {activeFilterCount > 0 && (
                <span className="font-mono text-[11px] font-medium tabular-nums rounded-full bg-[#16587B] text-white px-2 py-0.5 leading-none">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </SheetTrigger>

          <SheetContent
            side="left"
            data-lenis-prevent
            className="w-[88vw] sm:max-w-sm bg-[#FAF7F0] border-r border-[#DFD5C0] p-6 overflow-y-auto"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Filtros del directorio</SheetTitle>
              <SheetDescription>
                Filtra organizaciones por causa, ubicación y estatus.
              </SheetDescription>
            </SheetHeader>
            {renderFilterControls('mobile')}
          </SheetContent>
        </Sheet>

        <span className="font-mono text-xs text-[#0C354C]/65 mr-2 tabular-nums">
          {totalResults} {totalResults === 1 ? 'resultado' : 'resultados'}
        </span>
      </div>

      {/* Desktop (>= lg) Sticky Sidebar */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="hidden lg:block w-72 shrink-0 h-fit max-h-[calc(100vh-8rem)] sticky top-24 rounded-2xl border border-[#DFD5C0] bg-[#FAF7F0] p-5 overflow-y-auto scrollbar-none"
      >
        {renderFilterControls('desktop')}
      </motion.aside>
    </>
  )
}
