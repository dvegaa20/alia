'use client'

import { useState, useTransition, useEffect, useRef, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Search,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Eye,
  ClipboardList,
  Loader2,
  ExternalLink,
  Clock,
  MapPin,
  Tag,
  FileText,
  Globe,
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
import { Textarea } from '@/components/ui/textarea'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { approveSuggestion, rejectSuggestion } from '@/server/actions'
import { AdminPagination } from './admin-pagination'
import type { SuggestionRow as Suggestion, SuggestionsTableProps as Props } from '@/types'

import { SUGG_STATUS_CONFIG, CATEGORY_LABELS } from '@/lib/constants'

function formatRelativeDate(dateInput: string | Date): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'ahora mismo'
  if (diffMins < 60) return `hace ${diffMins} min`
  if (diffHours < 24) return `hace ${diffHours}h`
  if (diffDays < 7) return `hace ${diffDays}d`
  return date.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: diffDays > 365 ? 'numeric' : undefined,
  })
}

export function SuggestionsTable({ suggestions, meta }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [isFilteringStatus, startFilteringStatus] = useTransition()

  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '')
  const [isDebouncing, setIsDebouncing] = useState(false)
  const initialMount = useRef(true)
  const isSearchLoading = isPending || isDebouncing

  const [detailSuggestion, setDetailSuggestion] = useState<Suggestion | null>(null)
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null)
  const [adminNotes, setAdminNotes] = useState('')
  const [isActionPending, setIsActionPending] = useState(false)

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

  function openDetail(suggestion: Suggestion) {
    setDetailSuggestion(suggestion)
    setActionType(null)
    setAdminNotes('')
  }

  function openAction(suggestion: Suggestion, type: 'approve' | 'reject') {
    setDetailSuggestion(suggestion)
    setActionType(type)
    setAdminNotes('')
  }

  async function handleAction() {
    if (!detailSuggestion || !actionType) return

    setIsActionPending(true)

    try {
      const res =
        actionType === 'approve'
          ? await approveSuggestion(detailSuggestion.id, adminNotes || undefined)
          : await rejectSuggestion(detailSuggestion.id, adminNotes || undefined)

      if (!res.success) {
        toast.error(
          actionType === 'approve'
            ? 'No se pudo aprobar la sugerencia'
            : 'No se pudo rechazar la sugerencia',
          { description: res.error || 'Intenta de nuevo.' }
        )
        return
      }

      if (actionType === 'approve') {
        toast.success('Sugerencia aprobada', {
          description: `Se creó "${detailSuggestion.orgName}" como borrador en Organizaciones.`,
        })
      } else {
        toast.success('Sugerencia rechazada', {
          description: `"${detailSuggestion.orgName}" fue marcada como rechazada.`,
        })
      }

      setDetailSuggestion(null)
      setActionType(null)
      setAdminNotes('')

      startTransition(() => {
        router.refresh()
      })
    } catch (error) {
      console.error('Action failed:', error)
      toast.error('Error inesperado', {
        description: 'No se pudo completar la operación.',
      })
    } finally {
      setIsActionPending(false)
    }
  }

  return (
    <>
      <section className="bg-[#FAF7F0] rounded-xl overflow-hidden border border-[#DFD5C0]">
        {/* Header */}
        <div className="px-6 sm:px-8 py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DFD5C0]">
          <div className="space-y-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B]">
              Curaduría
            </p>
            <h2 className="font-sans font-light text-2xl sm:text-[28px] text-[#0C354C] leading-tight">
              Sugerencias de la{' '}
              <span className="font-serif italic font-normal text-[#16587B]">comunidad</span>
            </h2>
            <p className="text-sm text-[#0C354C]/70">
              Revisa y valida organizaciones propuestas antes de pasarlas a borrador.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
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
                <SelectItem value="ALL">Todas</SelectItem>
                <SelectItem value="PENDING">Pendientes</SelectItem>
                <SelectItem value="APPROVED">Aprobadas</SelectItem>
                <SelectItem value="REJECTED">Rechazadas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <div className="relative overflow-x-auto">
          {isFilteringStatus && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#FAF7F0]/70 backdrop-blur-[1px]">
              <Loader2 className="size-8 text-[#16587B] animate-spin" />
            </div>
          )}
          <Table className="w-full text-left">
            <TableHeader>
              <TableRow className="bg-[#F5EEDD]/80 hover:bg-[#F5EEDD]/80 border-b border-[#DFD5C0]">
                <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                  Organización
                </TableHead>
                <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                  Categoría
                </TableHead>
                <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                  Ubicación
                </TableHead>
                <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                  Fecha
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
              {suggestions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-8 py-16 text-center text-[#0C354C]/65">
                    <div className="flex flex-col items-center gap-2">
                      <ClipboardList className="size-8 opacity-40" strokeWidth={1.5} />
                      <p className="text-sm font-medium text-[#0C354C]">
                        No se encontraron sugerencias
                      </p>
                      <p className="text-xs text-[#0C354C]/60">
                        Las sugerencias enviadas por la comunidad aparecerán aquí.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                suggestions.map((suggestion) => {
                  const statusCfg =
                    SUGG_STATUS_CONFIG[suggestion.status] ?? SUGG_STATUS_CONFIG.PENDING

                  return (
                    <TableRow
                      key={suggestion.id}
                      className="group border-b border-[#DFD5C0]/70 hover:bg-[#F5EEDD]/50"
                    >
                      <TableCell className="px-6 sm:px-8 py-4">
                        <div className="flex flex-col min-w-0">
                          <span className="font-medium text-sm text-[#0C354C] truncate">
                            {suggestion.orgName}
                          </span>
                          <a
                            href={suggestion.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-[#16587B] truncate hover:underline inline-flex items-center gap-1"
                          >
                            {suggestion.url.replace(/^https?:\/\//, '').substring(0, 32)}
                            <ExternalLink className="size-3 shrink-0" />
                          </a>
                        </div>
                      </TableCell>

                      <TableCell className="px-6 sm:px-8 py-4">
                        <span className="px-2.5 py-0.5 bg-[#EAE1CD] text-[#0C354C] font-mono text-[10px] font-medium rounded-[4px] uppercase tracking-[0.04em]">
                          {CATEGORY_LABELS[suggestion.category] || suggestion.category}
                        </span>
                      </TableCell>

                      <TableCell className="px-6 sm:px-8 py-4">
                        <span className="text-sm text-[#0C354C]/75">{suggestion.location}</span>
                      </TableCell>

                      <TableCell className="px-6 sm:px-8 py-4">
                        <span className="font-mono text-xs tabular-nums text-[#0C354C]/65">
                          {formatRelativeDate(suggestion.createdAt)}
                        </span>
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
                              className="text-[#0C354C]/65 hover:text-[#0C354C] hover:bg-[#EAE1CD]"
                            >
                              <MoreVertical className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="w-52 bg-[#FAF7F0] border-[#DFD5C0]"
                          >
                            <DropdownMenuItem onClick={() => openDetail(suggestion)}>
                              <Eye className="size-4 mr-2" />
                              Ver detalles
                            </DropdownMenuItem>

                            {suggestion.status === 'PENDING' && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => openAction(suggestion, 'approve')}>
                                  <CheckCircle2 className="size-4 mr-2 text-[#1E8E68]" />
                                  Aprobar
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-[#C84B31] focus:text-[#C84B31]"
                                  onClick={() => openAction(suggestion, 'reject')}
                                >
                                  <XCircle className="size-4 mr-2" />
                                  Rechazar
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
        </div>

        <AdminPagination meta={meta} />
      </section>

      <Dialog
        open={!!detailSuggestion}
        onOpenChange={(open) => {
          if (!open) {
            setDetailSuggestion(null)
            setActionType(null)
            setAdminNotes('')
          }
        }}
      >
        <DialogContent className="sm:max-w-lg bg-[#FAF7F0] border-[#DFD5C0] shadow-none rounded-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-sans font-light text-2xl text-[#0C354C]">
              {actionType === 'approve' && <CheckCircle2 className="size-5 text-[#1E8E68]" />}
              {actionType === 'reject' && <XCircle className="size-5 text-[#C84B31]" />}
              {!actionType && <FileText className="size-5 text-[#16587B]" />}
              {actionType === 'approve'
                ? 'Aprobar sugerencia'
                : actionType === 'reject'
                  ? 'Rechazar sugerencia'
                  : 'Detalle de sugerencia'}
            </DialogTitle>
            <DialogDescription className="text-[#0C354C]/70 text-sm">
              {actionType === 'approve'
                ? 'Se creará una organización en borrador con estos datos.'
                : actionType === 'reject'
                  ? 'Esta sugerencia quedará registrada como rechazada.'
                  : 'Información completa enviada por la comunidad.'}
            </DialogDescription>
          </DialogHeader>

          {detailSuggestion && (
            <div className="space-y-4 py-2">
              <div className="bg-[#F5EEDD] border border-[#DFD5C0] rounded-xl p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <ClipboardList className="size-4 text-[#16587B] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-medium text-[#0C354C]/60 uppercase tracking-[0.06em]">
                      Organización
                    </p>
                    <p className="text-sm font-medium text-[#0C354C]">{detailSuggestion.orgName}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-start gap-3">
                    <Tag className="size-4 text-[#16587B] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] font-medium text-[#0C354C]/60 uppercase tracking-[0.06em]">
                        Categoría
                      </p>
                      <p className="text-sm text-[#0C354C]">
                        {CATEGORY_LABELS[detailSuggestion.category] || detailSuggestion.category}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="size-4 text-[#16587B] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] font-medium text-[#0C354C]/60 uppercase tracking-[0.06em]">
                        Ubicación
                      </p>
                      <p className="text-sm text-[#0C354C]">{detailSuggestion.location}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Globe className="size-4 text-[#16587B] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#0C354C]/60 uppercase tracking-[0.06em]">
                      URL
                    </p>
                    <a
                      href={detailSuggestion.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[#16587B] hover:underline inline-flex items-center gap-1 break-all"
                    >
                      {detailSuggestion.url}
                      <ExternalLink className="size-3 shrink-0" />
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="size-4 text-[#16587B] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-medium text-[#0C354C]/60 uppercase tracking-[0.06em]">
                      Fecha de envío
                    </p>
                    <p className="font-mono text-xs tabular-nums text-[#0C354C]">
                      {new Date(detailSuggestion.createdAt).toLocaleDateString('es-MX', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-[#0C354C]/60 uppercase tracking-[0.06em]">
                  Descripción
                </p>
                <p className="text-sm text-[#0C354C] leading-relaxed bg-[#F5EEDD]/60 border border-[#DFD5C0] rounded-xl p-3">
                  {detailSuggestion.description}
                </p>
              </div>

              {detailSuggestion.status !== 'PENDING' && (
                <div className="flex items-center gap-2 py-2 px-3 rounded-xl bg-[#F5EEDD] border border-[#DFD5C0]">
                  <span
                    className={`size-2 rounded-full ${SUGG_STATUS_CONFIG[detailSuggestion.status]?.dotColor}`}
                  />
                  <span
                    className={`text-sm font-medium ${SUGG_STATUS_CONFIG[detailSuggestion.status]?.textColor}`}
                  >
                    {SUGG_STATUS_CONFIG[detailSuggestion.status]?.label}
                  </span>
                  {detailSuggestion.adminNotes && (
                    <span className="text-xs text-[#0C354C]/70 ml-2">
                      — {detailSuggestion.adminNotes}
                    </span>
                  )}
                </div>
              )}

              {actionType && detailSuggestion.status === 'PENDING' && (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[#0C354C]/60 uppercase tracking-[0.06em]">
                    Notas del admin (opcional)
                  </label>
                  <Textarea
                    placeholder={
                      actionType === 'approve'
                        ? 'Notas sobre la aprobación...'
                        : 'Razón del rechazo...'
                    }
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    className="min-h-[80px] bg-[#F5EEDD] border-[#DFD5C0]"
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            {!actionType && detailSuggestion?.status === 'PENDING' && (
              <div className="flex gap-2 w-full">
                <Button
                  variant="outline"
                  className="flex-1 rounded-[4px] border-[#DFD5C0] text-[#0C354C]"
                  onClick={() => setActionType('reject')}
                >
                  <XCircle className="size-4 mr-2 text-[#C84B31]" />
                  Rechazar
                </Button>
                <Button
                  className="flex-1 rounded-[4px] bg-[#1E8E68] hover:bg-[#1E8E68]/90 text-white"
                  onClick={() => setActionType('approve')}
                >
                  <CheckCircle2 className="size-4 mr-2" />
                  Aprobar
                </Button>
              </div>
            )}

            {actionType && detailSuggestion?.status === 'PENDING' && (
              <div className="flex gap-2 w-full">
                <Button
                  variant="outline"
                  className="flex-1 rounded-[4px] border-[#DFD5C0]"
                  onClick={() => setActionType(null)}
                  disabled={isActionPending}
                >
                  Cancelar
                </Button>
                <Button
                  className={`flex-1 rounded-[4px] text-white ${
                    actionType === 'approve'
                      ? 'bg-[#1E8E68] hover:bg-[#1E8E68]/90'
                      : 'bg-[#C84B31] hover:bg-[#C84B31]/90'
                  }`}
                  onClick={handleAction}
                  disabled={isActionPending}
                >
                  {isActionPending ? (
                    <Loader2 className="size-4 animate-spin mr-2" />
                  ) : actionType === 'approve' ? (
                    <CheckCircle2 className="size-4 mr-2" />
                  ) : (
                    <XCircle className="size-4 mr-2" />
                  )}
                  {isActionPending
                    ? 'Procesando...'
                    : actionType === 'approve'
                      ? 'Confirmar aprobación'
                      : 'Confirmar rechazo'}
                </Button>
              </div>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
