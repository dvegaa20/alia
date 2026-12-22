'use client'

import { useState, useTransition, useEffect, useRef, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import {
  Search,
  MoreVertical,
  Pencil,
  Star,
  StarOff,
  Eye,
  CheckCircle2,
  EyeOff,
  RotateCcw,
  Trash2,
  Building2,
  Loader2,
  ArrowDownNarrowWide,
  ArrowUpNarrowWide,
  CalendarClock,
} from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { toast } from 'sonner'
import {
  toggleOrgStatus,
  toggleOrgFeatured,
  deleteOrganization,
  getOrganizationById,
  upsertOrganization,
} from '@/server/actions'
import { isOptimizableImageSrc, normalizeImageUrl } from '@/lib/image'
import { hasOrganizationContact } from '@/lib/schemas'
import type { OrganizationStatus } from '@/prisma/generated/enums'
import { OrganizationSheet } from './organization-sheet'
import { AdminPagination } from './admin-pagination'
import type { OrgWithAllRelations, OrganizationsTableProps as Props } from '@/types'

import {
  CAUSE_TYPE_OPTIONS,
  ORG_STATUS_CONFIG,
  getCauseTypeConfig,
  isCauseType,
} from '@/lib/constants'

export function OrganizationsTable({ organizations, meta, categories }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [isFilteringStatus, startFilteringStatus] = useTransition()

  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '')
  const [isDebouncing, setIsDebouncing] = useState(false)
  const initialMount = useRef(true)

  const isSearchLoading = isPending || isDebouncing

  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    name: string
  } | null>(null)
  const [pendingOrgId, setPendingOrgId] = useState<string | null>(null)
  const [isArchiving, setIsArchiving] = useState(false)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [isLoadingOrg, setIsLoadingOrg] = useState(false)
  const [editingOrg, setEditingOrg] = useState<OrgWithAllRelations | null>(null)

  useEffect(() => {
    if (searchParams.get('action') === 'new-org') {
      setEditingOrg(null)
      setIsLoadingOrg(false)
      setSheetOpen(true)
      const sp = new URLSearchParams(searchParams.toString())
      sp.delete('action')
      router.replace(`?${sp.toString()}`, { scroll: false })
    }
  }, [searchParams, router])

  async function handleEditClick(id: string) {
    setEditingOrg(null)
    setIsLoadingOrg(true)
    setSheetOpen(true)

    try {
      const result = await getOrganizationById(id)
      if (result.success && result.data) {
        setEditingOrg(result.data)
      } else {
        setSheetOpen(false)
        toast.error('No se pudo cargar la organización', {
          description: result.error || 'Intenta de nuevo en unos momentos.',
        })
      }
    } catch (error) {
      console.error('[handleEditClick] Error:', error)
      setSheetOpen(false)
      toast.error('Error al cargar la organización', {
        description: 'Ocurrió un problema al consultar el servidor.',
      })
    } finally {
      setIsLoadingOrg(false)
    }
  }

  const pushParams = useCallback(
    (params: Record<string, string | undefined>) => {
      const sp = new URLSearchParams(searchParams.toString())
      Object.entries(params).forEach(([key, value]) => {
        if (value) {
          sp.set(key, value)
        } else {
          sp.delete(key)
        }
      })
      if (!('page' in params)) {
        sp.delete('page')
      }
      startTransition(() => {
        router.push(`?${sp.toString()}`)
      })
    },
    [router, searchParams]
  )

  useEffect(() => {
    if (initialMount.current) {
      initialMount.current = false
      return
    }

    setIsDebouncing(true)
    const handler = setTimeout(() => {
      pushParams({ q: searchInput || undefined })
      setIsDebouncing(false)
    }, 400)

    return () => clearTimeout(handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    pushParams({ q: searchInput || undefined })
  }

  const currentStatus = searchParams.get('status') ?? 'ALL'
  const currentCauseType = isCauseType(searchParams.get('type'))
    ? (searchParams.get('type') as string)
    : 'ALL'
  const currentSort = searchParams.get('sort') ?? 'createdAt'
  const currentOrder = (searchParams.get('order') as 'asc' | 'desc') ?? 'desc'

  function toggleOrder() {
    const sp = new URLSearchParams(searchParams.toString())
    sp.set('order', currentOrder === 'desc' ? 'asc' : 'desc')
    sp.delete('page')
    startFilteringStatus(() => {
      router.push(`?${sp.toString()}`)
    })
  }

  async function handleToggleFeatured(org: Props['organizations'][number]) {
    setPendingOrgId(org.id)
    try {
      const res = await toggleOrgFeatured(org.id)
      if (res.success) {
        toast.success(org.featured ? 'Se quitó de destacadas' : 'Organización destacada', {
          description: org.name,
        })
      } else {
        toast.error('No se pudo actualizar destacada', {
          description: res.error || 'Intenta de nuevo.',
        })
      }
    } catch {
      toast.error('No se pudo actualizar destacada', {
        description: 'Ocurrió un error al comunicarse con el servidor.',
      })
    } finally {
      setPendingOrgId(null)
    }
  }

  async function handleChangeStatus(
    org: Props['organizations'][number],
    status: OrganizationStatus
  ) {
    setPendingOrgId(org.id)
    try {
      const res = await toggleOrgStatus(org.id, status)
      if (res.success) {
        if (status === 'PUBLISHED') {
          toast.success('Organización publicada', {
            description: `${org.name} ya es visible en el directorio público.`,
          })
        } else if (status === 'DRAFT') {
          toast.success(
            org.status === 'ARCHIVED'
              ? 'Organización restaurada a borrador'
              : 'Organización pasada a borrador',
            { description: org.name }
          )
        }
      } else {
        toast.error('No se pudo cambiar el estado', {
          description: res.error || 'Intenta de nuevo.',
        })
      }
    } catch {
      toast.error('No se pudo cambiar el estado', {
        description: 'Ocurrió un error al comunicarse con el servidor.',
      })
    } finally {
      setPendingOrgId(null)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setIsArchiving(true)
    try {
      const res = await deleteOrganization(deleteTarget.id)
      if (res.success) {
        toast.success('Organización archivada', {
          description: `${deleteTarget.name} dejó de mostrarse en el directorio público.`,
        })
        setDeleteTarget(null)
      } else {
        toast.error('No se pudo archivar la organización', {
          description: res.error || 'Intenta de nuevo.',
        })
      }
    } catch {
      toast.error('No se pudo archivar la organización', {
        description: 'Ocurrió un error al comunicarse con el servidor.',
      })
    } finally {
      setIsArchiving(false)
    }
  }

  return (
    <>
      <section className="bg-[#FAF7F0] rounded-xl overflow-hidden border border-[#DFD5C0]">
        {/* Header */}
        <div className="px-6 sm:px-8 py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DFD5C0]">
          <div className="space-y-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B]">
              Directorio
            </p>
            <h2 className="font-sans font-light text-2xl sm:text-[28px] text-[#0C354C] leading-tight">
              Gestión de{' '}
              <span className="font-serif italic font-normal text-[#16587B]">organizaciones</span>
            </h2>
            <p className="text-sm text-[#0C354C]/70">
              Administra perfiles, estados de publicación y causas destacadas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search */}
            <form onSubmit={handleSearch} className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0C354C]/50 size-4" />
              <Input
                className="pl-9 pr-9 py-2 bg-[#F5EEDD] border border-[#DFD5C0] rounded-[4px] text-sm w-full focus-visible:ring-1 focus-visible:ring-[#16587B] focus-visible:border-[#16587B] shadow-none"
                placeholder="Buscar por nombre..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {isSearchLoading && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 text-[#16587B] size-4 animate-spin" />
              )}
            </form>

            {/* Status Filter */}
            <Select
              value={currentStatus}
              onValueChange={(value) => {
                const sp = new URLSearchParams(searchParams.toString())
                if (value === 'ALL') {
                  sp.delete('status')
                } else {
                  sp.set('status', value)
                }
                sp.delete('page')
                startFilteringStatus(() => {
                  router.push(`?${sp.toString()}`)
                })
              }}
            >
              <SelectTrigger className="w-40 bg-[#F5EEDD] border border-[#DFD5C0] rounded-[4px] text-sm text-[#0C354C]">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos los estados</SelectItem>
                <SelectItem value="PUBLISHED">Publicadas</SelectItem>
                <SelectItem value="DRAFT">Borradores</SelectItem>
                <SelectItem value="ARCHIVED">Archivadas</SelectItem>
              </SelectContent>
            </Select>

            {/* Cause Type Filter */}
            <Select
              value={currentCauseType}
              onValueChange={(value) => {
                const sp = new URLSearchParams(searchParams.toString())
                if (value === 'ALL') {
                  sp.delete('type')
                } else {
                  sp.set('type', value)
                }
                sp.delete('page')
                startFilteringStatus(() => {
                  router.push(`?${sp.toString()}`)
                })
              }}
            >
              <SelectTrigger className="w-48 bg-[#F5EEDD] border border-[#DFD5C0] rounded-[4px] text-sm text-[#0C354C]">
                <SelectValue placeholder="Tipo de causa" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos los tipos</SelectItem>
                {CAUSE_TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Sort Filter */}
            <div className="flex items-center gap-1">
              <Select
                value={currentSort}
                onValueChange={(value) => {
                  const sp = new URLSearchParams(searchParams.toString())
                  sp.set('sort', value)
                  sp.delete('page')
                  startFilteringStatus(() => {
                    router.push(`?${sp.toString()}`)
                  })
                }}
              >
                <SelectTrigger className="w-32 bg-[#F5EEDD] border border-[#DFD5C0] rounded-[4px] text-sm text-[#0C354C]">
                  <SelectValue placeholder="Ordenar" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">Registro</SelectItem>
                  <SelectItem value="name">Nombre</SelectItem>
                  <SelectItem value="featured">Destacadas</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={toggleOrder}
                className="h-9 w-9 border-[#DFD5C0] bg-[#F5EEDD] hover:bg-[#EAE1CD] rounded-[4px] shrink-0 shadow-none"
                title={currentOrder === 'desc' ? 'Orden descendente' : 'Orden ascendente'}
              >
                {currentOrder === 'desc' ? (
                  <ArrowDownNarrowWide className="size-4 text-[#0C354C]/70" />
                ) : (
                  <ArrowUpNarrowWide className="size-4 text-[#0C354C]/70" />
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="relative overflow-x-auto">
          {isFilteringStatus && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#FAF7F0]/70 backdrop-blur-[1px]">
              <Loader2 className="size-8 text-[#16587B] animate-spin" />
            </div>
          )}
          <TooltipProvider delayDuration={200}>
            <Table className="w-full text-left">
              <TableHeader>
                <TableRow className="bg-[#F5EEDD]/80 hover:bg-[#F5EEDD]/80 border-b border-[#DFD5C0]">
                  <TableHead className="max-w-[240px] sm:max-w-[300px] px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                    Organización
                  </TableHead>
                  <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                    Tipo
                  </TableHead>
                  <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                    Categorías
                  </TableHead>
                  <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                    Ubicación
                  </TableHead>
                  <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                    Estado
                  </TableHead>
                  <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em] text-right">
                    Acciones
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {organizations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="px-8 py-16 text-center text-[#0C354C]/65">
                      <div className="flex flex-col items-center gap-2">
                        <Building2 className="size-8 opacity-40" strokeWidth={1.5} />
                        <p className="text-sm font-medium text-[#0C354C]">
                          No se encontraron organizaciones
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  organizations.map((org) => {
                    const statusCfg = ORG_STATUS_CONFIG[org.status] ?? ORG_STATUS_CONFIG.DRAFT
                    const causeCfg = getCauseTypeConfig(org.causeType)
                    const isPublished = org.status === 'PUBLISHED'
                    const isArchived = org.status === 'ARCHIVED'
                    const isDraft = org.status === 'DRAFT'
                    const hasContact = hasOrganizationContact(org)
                    const isRowPending = pendingOrgId === org.id
                    const extraCategories = org.categories.slice(1)

                    return (
                      <TableRow
                        key={org.id}
                        className="group border-b border-[#DFD5C0]/70 hover:bg-[#F5EEDD]/50"
                      >
                        <TableCell className="max-w-[240px] sm:max-w-[300px] overflow-hidden px-6 sm:px-8 py-4">
                          <div className="flex items-center gap-3.5 min-w-0 max-w-[200px] sm:max-w-[260px]">
                            <div className="size-10 rounded-lg border border-[#DFD5C0] bg-[#F5EEDD] flex items-center justify-center overflow-hidden shrink-0">
                              {org.logoUrl ? (
                                <Image
                                  src={normalizeImageUrl(org.logoUrl)}
                                  alt={`${org.name} Logo`}
                                  width={40}
                                  height={40}
                                  unoptimized={!isOptimizableImageSrc(org.logoUrl)}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Building2 className="size-4 text-[#16587B]" strokeWidth={1.5} />
                              )}
                            </div>
                            <div className="flex flex-col min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span
                                      tabIndex={0}
                                      className="font-medium text-sm text-[#0C354C] truncate block cursor-default focus-visible:outline-none focus-visible:underline"
                                    >
                                      {org.name}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="top"
                                    align="start"
                                    sideOffset={6}
                                    className="max-w-xs bg-[#0C354C] text-[#F5EEDD] text-xs font-normal"
                                  >
                                    {org.name}
                                  </TooltipContent>
                                </Tooltip>
                                {org.featured && (
                                  <Star className="size-3.5 text-[#16587B] fill-[#84B3CE] shrink-0" />
                                )}
                              </div>
                              <span className="text-xs text-[#0C354C]/60 truncate block">
                                {org.website ||
                                  org.email ||
                                  org.phone ||
                                  org.whatsapp ||
                                  ((org._count?.socialLinks ?? 0) > 0
                                    ? 'Redes sociales'
                                    : 'Sin contacto')}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="px-6 sm:px-8 py-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`inline-block px-2.5 py-0.5 font-mono text-[10px] font-medium rounded-[4px] uppercase tracking-[0.04em] whitespace-nowrap ${causeCfg.adminBadgeClass}`}
                            >
                              {causeCfg.label}
                            </span>
                            {org.isTemporary && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span
                                    tabIndex={0}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border border-[#C84B31]/30 bg-[#FAF7F0] text-[#9A3823] font-mono text-[10px] font-medium uppercase tracking-[0.04em] whitespace-nowrap cursor-default"
                                  >
                                    <CalendarClock
                                      className="size-2.5 text-[#C84B31]"
                                      strokeWidth={1.75}
                                    />
                                    Temporal
                                  </span>
                                </TooltipTrigger>
                                {org.temporaryNote && (
                                  <TooltipContent
                                    side="top"
                                    align="start"
                                    sideOffset={6}
                                    className="max-w-xs bg-[#0C354C] text-[#F5EEDD] text-xs font-normal"
                                  >
                                    {org.temporaryNote}
                                  </TooltipContent>
                                )}
                              </Tooltip>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="px-6 sm:px-8 py-4">
                          {org.categories.length > 0 ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-block px-2.5 py-0.5 bg-[#EAE1CD] text-[#0C354C] font-mono text-[10px] font-medium rounded-[4px] uppercase tracking-[0.04em]">
                                {org.categories[0].name}
                              </span>
                              {extraCategories.length > 0 && (
                                <HoverCard openDelay={150} closeDelay={100}>
                                  <HoverCardTrigger asChild>
                                    <button
                                      type="button"
                                      aria-label={`Ver ${extraCategories.length} categorías adicionales`}
                                      className="inline-flex items-center px-2 py-0.5 bg-[#16587B]/10 text-[#16587B] border border-[#16587B]/25 hover:bg-[#16587B]/20 font-mono text-[10px] font-semibold rounded-[4px] tabular-nums transition-colors cursor-default focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#16587B]"
                                    >
                                      +{extraCategories.length}
                                    </button>
                                  </HoverCardTrigger>
                                  <HoverCardContent
                                    align="start"
                                    sideOffset={6}
                                    className="w-60 bg-[#FAF7F0] border-[#DFD5C0] p-3"
                                  >
                                    <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#0C354C]/65 mb-2">
                                      Otras categorías ({extraCategories.length})
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                      {extraCategories.map((cat) => (
                                        <span
                                          key={cat.id}
                                          className="inline-block px-2.5 py-0.5 bg-[#EAE1CD] text-[#0C354C] font-mono text-[10px] font-medium rounded-[4px] uppercase tracking-[0.04em]"
                                        >
                                          {cat.name}
                                        </span>
                                      ))}
                                    </div>
                                  </HoverCardContent>
                                </HoverCard>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-[#0C354C]/50 italic">Sin categoría</span>
                          )}
                        </TableCell>

                        <TableCell className="px-6 sm:px-8 py-4">
                          {org.locations.length > 0 ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm text-[#0C354C]/75">
                                {org.locations[0].city}, {org.locations[0].state}
                              </span>
                              {org.locations.length > 1 && (
                                <span className="inline-flex items-center px-1.5 py-0.5 bg-[#16587B]/10 text-[#16587B] border border-[#16587B]/25 font-mono text-[10px] font-semibold rounded-[4px] tabular-nums">
                                  +{org.locations.length - 1}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-[#0C354C]/75">—</span>
                          )}
                        </TableCell>

                        <TableCell className="px-6 sm:px-8 py-4">
                          <div className="flex items-center gap-2">
                            <span className={`size-2 rounded-full ${statusCfg.dotColor}`} />
                            <span className={`text-xs font-medium ${statusCfg.textColor}`}>
                              {statusCfg.label}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="px-6 sm:px-8 py-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={isRowPending}
                                className="text-[#0C354C]/65 hover:text-[#0C354C] hover:bg-[#EAE1CD]"
                              >
                                {isRowPending ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <MoreVertical className="size-4" />
                                )}
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              className="w-56 bg-[#FAF7F0] border-[#DFD5C0]"
                            >
                              <DropdownMenuItem
                                disabled={isRowPending}
                                onClick={() => handleEditClick(org.id)}
                              >
                                <Pencil className="size-4 mr-2" />
                                Editar perfil
                              </DropdownMenuItem>

                              {isPublished && (
                                <DropdownMenuItem
                                  disabled={isRowPending}
                                  onClick={() => handleToggleFeatured(org)}
                                >
                                  {org.featured ? (
                                    <>
                                      <StarOff className="size-4 mr-2" />
                                      Quitar destacada
                                    </>
                                  ) : (
                                    <>
                                      <Star className="size-4 mr-2" />
                                      Destacar
                                    </>
                                  )}
                                </DropdownMenuItem>
                              )}

                              {isPublished && (
                                <DropdownMenuItem asChild>
                                  <Link
                                    href={`/directory/${org.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <Eye className="size-4 mr-2" />
                                    Ver perfil público
                                  </Link>
                                </DropdownMenuItem>
                              )}

                              <DropdownMenuSeparator />

                              {isPublished && (
                                <DropdownMenuItem
                                  disabled={isRowPending}
                                  onClick={() =>
                                    handleChangeStatus(org, 'DRAFT' as OrganizationStatus)
                                  }
                                >
                                  <EyeOff className="size-4 mr-2" />
                                  Pasar a borrador
                                </DropdownMenuItem>
                              )}

                              {isDraft && (
                                <DropdownMenuItem
                                  disabled={!hasContact || isRowPending}
                                  onClick={() =>
                                    handleChangeStatus(org, 'PUBLISHED' as OrganizationStatus)
                                  }
                                >
                                  <CheckCircle2 className="size-4 mr-2 text-[#1E8E68]" />
                                  {hasContact ? 'Publicar' : 'Publicar (requiere contacto)'}
                                </DropdownMenuItem>
                              )}

                              {isArchived && (
                                <>
                                  <DropdownMenuItem
                                    disabled={isRowPending}
                                    onClick={() =>
                                      handleChangeStatus(org, 'DRAFT' as OrganizationStatus)
                                    }
                                  >
                                    <RotateCcw className="size-4 mr-2 text-[#16587B]" />
                                    Restaurar a borrador
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    disabled={!hasContact || isRowPending}
                                    onClick={() =>
                                      handleChangeStatus(org, 'PUBLISHED' as OrganizationStatus)
                                    }
                                  >
                                    <CheckCircle2 className="size-4 mr-2 text-[#1E8E68]" />
                                    {hasContact ? 'Publicar' : 'Publicar (requiere contacto)'}
                                  </DropdownMenuItem>
                                </>
                              )}

                              {!isArchived && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    disabled={isRowPending}
                                    className="text-[#C84B31] focus:text-[#C84B31]"
                                    onClick={() => setDeleteTarget({ id: org.id, name: org.name })}
                                  >
                                    <Trash2 className="size-4 mr-2" />
                                    Archivar
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </TooltipProvider>
        </div>

        <AdminPagination meta={meta} />
      </section>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && !isArchiving && setDeleteTarget(null)}
      >
        <AlertDialogContent className="bg-[#FAF7F0] border-[#DFD5C0]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-sans text-lg font-semibold text-[#0C354C]">
              ¿Archivar organización?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#0C354C]/75">
              La organización{' '}
              <span className="font-semibold text-[#0C354C]">{deleteTarget?.name}</span> dejará de
              aparecer en el directorio público pero se conservará archivada en la base de datos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isArchiving} className="rounded-[4px] border-[#DFD5C0]">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isArchiving}
              onClick={(e) => {
                e.preventDefault()
                handleDelete()
              }}
              className="rounded-[4px] bg-[#C84B31] hover:bg-[#C84B31]/90 text-white"
            >
              {isArchiving ? 'Archivando...' : 'Archivar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <OrganizationSheet
        open={sheetOpen}
        onOpenChange={(open) => {
          setSheetOpen(open)
          if (!open) {
            setEditingOrg(null)
            setIsLoadingOrg(false)
          }
        }}
        organization={editingOrg}
        isLoading={isLoadingOrg}
        categories={categories || []}
        onSave={upsertOrganization}
      />
    </>
  )
}
