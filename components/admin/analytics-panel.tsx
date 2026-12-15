'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Activity,
  AlertTriangle,
  Archive,
  BarChart3,
  Calendar,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  HeartHandshake,
  Info,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  MousePointerClick,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Terminal,
  TrendingUp,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  recalculateMonthlyAnalytics,
  refreshAdminAnalytics,
  resetAdminAnalyticsBaseline,
} from '@/server/actions'
import type {
  AdminAnalyticsResult,
  AnalyticsMeta,
  DbTelemetry,
  Ga4EventBreakdown,
} from '@/server/admin/ga4'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface AnalyticsPanelProps {
  result: AdminAnalyticsResult
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
  DONATION_CLICK: 'Clic en donación',
  CREATE: 'Creación',
  UPDATE: 'Actualización',
  DELETE: 'Eliminación',
  SOFT_DELETE: 'Archivada',
  UPDATE_STATUS: 'Cambio de estado',
  TOGGLE_FEATURED: 'Destacada actualizada',
  APPROVE_SUGGESTION: 'Sugerencia aprobada',
  REJECT_SUGGESTION: 'Sugerencia rechazada',
  SUGGESTION_APPROVED: 'Sugerencia aprobada',
  SUGGESTION_REJECTED: 'Sugerencia rechazada',
}

function getChannels(breakdown: Ga4EventBreakdown) {
  return [
    {
      label: 'WhatsApp directo',
      value: breakdown.whatsapp,
      icon: MessageCircle,
      color: 'bg-[#1E8E68]',
    },
    {
      label: 'Botón Donar / Apoyar',
      value: breakdown.donate,
      icon: HeartHandshake,
      color: 'bg-[#0C354C]',
    },
    { label: 'Sitio web externo', value: breakdown.website, icon: Link2, color: 'bg-[#16587B]' },
    {
      label: 'Correo / Teléfono',
      value: breakdown.emailPhone,
      icon: Mail,
      color: 'bg-[#16587B]/80',
    },
    { label: 'Abrir en Maps', value: breakdown.maps, icon: MapPin, color: 'bg-[#84B3CE]' },
    { label: 'Redes sociales', value: breakdown.social, icon: Share2, color: 'bg-[#16587B]/65' },
    { label: 'Perfiles compartidos', value: breakdown.share, icon: Compass, color: 'bg-[#C84B31]' },
    {
      label: 'Búsquedas en directorio',
      value: breakdown.search,
      icon: Search,
      color: 'bg-[#0C354C]/70',
    },
    {
      label: 'Sugerencias enviadas',
      value: breakdown.suggest,
      icon: TrendingUp,
      color: 'bg-[#1E8E68]/80',
    },
  ]
}

function formatDateTimeEsMx(iso: string) {
  return new Date(iso).toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDateShortEsMx(iso: string) {
  return new Date(iso).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function DbTelemetrySection({ db, meta }: { db: DbTelemetry; meta: AnalyticsMeta }) {
  const maxClicks = Math.max(...db.topDonationOrgs.map((o) => o.clicks), 1)

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* DB Donation Clicks */}
      <div className="rounded-lg border border-[#DFD5C0] bg-[#FAF7F0] p-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#DFD5C0]/70 pb-4">
          <div className="flex items-center gap-2.5">
            <HeartHandshake className="h-4 w-4 text-[#1E8E68]" />
            <div>
              <h3 className="text-base font-medium text-[#0C354C]">
                Clics en donación (Base de datos)
              </h3>
              <p className="text-xs text-[#0C354C]/65">
                Registrados vía servidor en {meta.monthLabel}
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[#1E8E68]/25 bg-[#1E8E68]/10 px-2.5 py-0.5 font-mono text-xs font-medium text-[#1E8E68] tabular-nums">
            {db.donationClicksInRange.toLocaleString('es-MX')} clics
          </span>
        </div>

        {db.topDonationOrgs.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#0C354C]/60">
            No se registran clics de donación en {meta.monthLabel}.
          </div>
        ) : (
          <div className="space-y-3.5">
            {db.topDonationOrgs.map((org, idx) => {
              const widthPct = Math.max(Math.round((org.clicks / maxClicks) * 100), 5)
              return (
                <div key={org.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="w-5 font-mono text-xs text-[#0C354C]/50 tabular-nums">
                        {idx + 1}.
                      </span>
                      {org.slug ? (
                        <Link
                          href={`/directory/${org.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 truncate font-medium text-[#0C354C] hover:text-[#16587B] hover:underline"
                        >
                          <span className="truncate">{org.name}</span>
                          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                        </Link>
                      ) : (
                        <span className="truncate font-medium text-[#0C354C]">{org.name}</span>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-xs font-medium text-[#0C354C] tabular-nums">
                      {org.clicks.toLocaleString('es-MX')}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAE1CD]">
                    <div
                      className="h-full rounded-full bg-[#1E8E68] transition-all duration-500"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Recent Audit Logs */}
      <div className="rounded-lg border border-[#DFD5C0] bg-[#FAF7F0] p-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#DFD5C0]/70 pb-4">
          <div className="flex items-center gap-2.5">
            <Activity className="h-4 w-4 text-[#16587B]" />
            <div>
              <h3 className="text-base font-medium text-[#0C354C]">
                Actividad reciente (AuditLog)
              </h3>
              <p className="text-xs text-[#0C354C]/65">
                Últimos movimientos registrados en {meta.monthLabel}
              </p>
            </div>
          </div>
        </div>

        {db.recentLogs.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#0C354C]/60">
            No hay movimientos registrados en {meta.monthLabel}.
          </div>
        ) : (
          <div className="divide-y divide-[#DFD5C0]/60">
            {db.recentLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-4 py-2.5 text-sm first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#0C354C]">
                    {AUDIT_ACTION_LABELS[log.action] ?? log.action}
                  </p>
                  <p className="truncate text-xs text-[#0C354C]/65">{log.entityLabel}</p>
                </div>
                <time className="shrink-0 font-mono text-[11px] text-[#0C354C]/55 tabular-nums">
                  {new Date(log.createdAt).toLocaleString('es-MX', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </time>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function AnalyticsPanel({ result }: AnalyticsPanelProps) {
  const router = useRouter()
  const [isRefreshing, startRefreshTransition] = useTransition()
  const [isSwitchingMonth, startMonthTransition] = useTransition()
  const [isResetting, startResetTransition] = useTransition()
  const [resetDialogOpen, setResetDialogOpen] = useState(false)

  if (result.status === 'unauthorized') {
    return (
      <div className="rounded-lg border border-[#C84B31]/30 bg-[#FAF7F0] p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-[#C84B31]" />
        <h2 className="text-lg font-medium text-[#0C354C]">Acceso no autorizado</h2>
        <p className="mt-1 text-sm text-[#0C354C]/70">{result.message}</p>
      </div>
    )
  }

  const { meta } = result

  const handleMonthChange = (nextMonth: string) => {
    startMonthTransition(() => {
      if (nextMonth === meta.currentMonth) {
        router.push('/admin/analytics')
      } else {
        router.push(`/admin/analytics?month=${nextMonth}`)
      }
    })
  }

  const handleRefreshOrRecalculate = () => {
    startRefreshTransition(async () => {
      if (meta.isCurrentMonth) {
        const res = await refreshAdminAnalytics()
        if (res.success) {
          toast.success('Caché de analítica actualizada')
          router.refresh()
        } else {
          toast.error(res.error || 'No se pudo actualizar la analítica')
        }
      } else {
        const res = await recalculateMonthlyAnalytics(meta.month)
        if (res.success) {
          toast.success(`Cierre de ${meta.monthLabel} recalculado y guardado`)
          router.refresh()
        } else {
          toast.error(res.error || 'No se pudo recalcular el cierre mensual')
        }
      }
    })
  }

  const handleConfirmReset = () => {
    startResetTransition(async () => {
      const res = await resetAdminAnalyticsBaseline()
      if (res.success) {
        setResetDialogOpen(false)
        toast.success('Fecha de corte de producción actualizada', {
          description:
            'Las métricas de Supabase inician en 0 desde ahora y GA4 filtrará a partir de hoy.',
        })
        router.push('/admin/analytics')
        router.refresh()
      } else {
        toast.error(res.error || 'No se pudo reiniciar las métricas')
      }
    })
  }

  const headerBar = (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-3">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="font-mono text-[10px] font-medium tracking-[0.16em] text-[#16587B] uppercase">
              Telemetría mensual · GA4 + Supabase
            </span>
            <h2 className="mt-1 text-2xl font-light tracking-[-0.02em] text-[#0C354C]">
              Analítica e{' '}
              <span className="font-serif font-normal text-[#16587B] italic">impacto digital</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={meta.month}
              onValueChange={handleMonthChange}
              disabled={isSwitchingMonth}
            >
              <SelectTrigger
                aria-label="Seleccionar mes"
                className="h-9 w-56 border-[#DFD5C0] bg-[#FAF7F0] text-xs font-medium text-[#0C354C]"
              >
                <Calendar className="mr-1.5 h-3.5 w-3.5 shrink-0 text-[#16587B]" />
                <SelectValue placeholder="Seleccionar mes" />
              </SelectTrigger>
              <SelectContent className="bg-[#FAF7F0] border-[#DFD5C0]">
                {meta.availableMonths.map((option) => (
                  <SelectItem key={option.value} value={option.value} className="text-xs">
                    <span>{option.label}</span>
                    {option.isCurrent && (
                      <span className="ml-1.5 text-[10px] font-medium text-[#1E8E68]">
                        (Mes actual)
                      </span>
                    )}
                    {!option.isCurrent && option.hasSnapshot && (
                      <span className="ml-1.5 text-[10px] text-[#0C354C]/55">· Guardado</span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshOrRecalculate}
              disabled={isRefreshing || isResetting}
              className="h-9 border-[#DFD5C0] bg-[#FAF7F0] text-[#0C354C] hover:bg-[#EAE1CD]"
            >
              <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', isRefreshing && 'animate-spin')} />
              {meta.isCurrentMonth
                ? isRefreshing
                  ? 'Actualizando...'
                  : 'Actualizar datos'
                : isRefreshing
                  ? 'Recalculando...'
                  : 'Recalcular cierre'}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setResetDialogOpen(true)}
              disabled={isRefreshing || isResetting}
              className="h-9 border-[#C84B31]/30 bg-[#FAF7F0] text-[#C84B31] hover:bg-[#C84B31]/10 hover:text-[#C84B31]"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Reiniciar métricas
            </Button>
          </div>
        </div>

        {/* Period & Baseline Status Badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {meta.isCurrentMonth ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E8E68]/25 bg-[#1E8E68]/10 px-3 py-1 font-medium text-[#1E8E68]">
              <span className="size-1.5 rounded-full bg-[#1E8E68]" aria-hidden="true" />
              {meta.monthLabel} · Mes actual en vivo
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#16587B]/25 bg-[#16587B]/10 px-3 py-1 font-medium text-[#16587B]">
              <Archive className="h-3 w-3" />
              {meta.monthLabel} · Cierre guardado en BD
              {meta.snapshotCapturedAt && (
                <span className="font-mono text-[10px] opacity-80">
                  ({formatDateShortEsMx(meta.snapshotCapturedAt)})
                </span>
              )}
            </span>
          )}

          {meta.baselineAt && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span
                  tabIndex={0}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD5C0] bg-[#F5EEDD] px-3 py-1 text-[#0C354C]/80 cursor-default"
                >
                  <span>Tracking activo desde {formatDateTimeEsMx(meta.baselineAt)}</span>
                  <Info className="h-3 w-3 text-[#16587B]" />
                </span>
              </TooltipTrigger>
              <TooltipContent
                side="bottom"
                align="start"
                className="max-w-xs bg-[#0C354C] text-[#F5EEDD] text-xs"
              >
                Supabase filtra desde la hora exacta del corte. La API de GA4 filtra por día
                completo (YYYY-MM-DD), por lo que puede incluir eventos previos del mismo día del
                reset.
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>

      <AlertDialog
        open={resetDialogOpen}
        onOpenChange={(open) => !isResetting && setResetDialogOpen(open)}
      >
        <AlertDialogContent className="bg-[#FAF7F0] border-[#DFD5C0]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-sans text-lg font-semibold text-[#0C354C]">
              ¿Reiniciar métricas desde hoy?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#0C354C]/75 space-y-2">
              <span className="block">
                Esto fijará una nueva fecha de inicio de producción a partir de este momento:
              </span>
              <span className="block">
                • Los meses anteriores quedarán ocultos del selector y sus cierres previos se
                limpiarán.
                <br />• Los clics de donación y actividad reciente de Supabase mostrarán únicamente
                registros posteriores al corte.
                <br />• Google Analytics 4 filtrará sus consultas a partir de la fecha de hoy
                (granularidad diaria de la API de GA4).
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isResetting} className="rounded-[4px] border-[#DFD5C0]">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isResetting}
              onClick={(e) => {
                e.preventDefault()
                handleConfirmReset()
              }}
              className="rounded-[4px] bg-[#C84B31] hover:bg-[#C84B31]/90 text-white"
            >
              {isResetting ? 'Reiniciando...' : 'Sí, fijar corte desde hoy'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  )

  if (result.status === 'not_configured') {
    return (
      <div className="space-y-6">
        {headerBar}

        <div className="rounded-lg border border-[#DFD5C0] bg-[#FAF7F0] p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#DFD5C0] bg-[#F5EEDD] text-[#16587B]">
              <Terminal className="h-5 w-5" />
            </div>
            <div className="space-y-3">
              <div>
                <h3 className="text-lg font-medium text-[#0C354C]">
                  Conecta Google Analytics 4 Data API
                </h3>
                <p className="mt-1 text-sm text-[#0C354C]/70">
                  La telemetría interna de base de datos ya está activa abajo. Para ver métricas de
                  audiencia y conversiones de GA4, configura las siguientes variables de entorno en
                  el servidor:
                </p>
              </div>
              {result.missing.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {result.missing.map((envVar) => (
                    <li
                      key={envVar}
                      className="rounded-md border border-[#DFD5C0] bg-[#F5EEDD] px-2.5 py-1 font-mono text-xs text-[#0C354C]"
                    >
                      {envVar}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-[#0C354C]/60">
                Asegúrate también de definir{' '}
                <code className="rounded bg-[#EAE1CD] px-1.5 py-0.5 font-mono text-[11px] text-[#0C354C]">
                  NEXT_PUBLIC_GA_ID
                </code>{' '}
                en producción para capturar visitas y eventos desde las páginas públicas.
              </p>
            </div>
          </div>
        </div>

        <DbTelemetrySection db={result.db} meta={meta} />
      </div>
    )
  }

  if (result.status === 'error') {
    return (
      <div className="space-y-6">
        {headerBar}

        <div className="rounded-lg border border-[#C84B31]/30 bg-[#FAF7F0] p-6">
          <div className="flex items-start gap-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#C84B31]" />
            <div>
              <h3 className="text-base font-medium text-[#0C354C]">
                No se pudo consultar la API de Google Analytics 4
              </h3>
              <p className="mt-1 font-mono text-xs text-[#C84B31]">{result.message}</p>
            </div>
          </div>
        </div>

        <DbTelemetrySection db={result.db} meta={meta} />
      </div>
    )
  }

  const { report, db } = result
  const maxViews = Math.max(...report.topOrgs.map((o) => o.views), 1)
  const channels = getChannels(report.breakdown)
  const maxChannelCount = Math.max(...channels.map((c) => c.value), 1)

  const kpis = [
    {
      label: 'Usuarios únicos',
      value: report.activeUsers,
      icon: Users,
      sub: meta.monthLabel,
    },
    {
      label: 'Páginas vistas',
      value: report.pageViews,
      icon: Eye,
      sub: 'Rutas públicas totales',
    },
    {
      label: 'Sesiones',
      value: report.sessions,
      icon: Activity,
      sub: 'Visitas registradas',
    },
    {
      label: 'Conversiones directas',
      value: report.socialLeads,
      icon: MousePointerClick,
      sub: 'WhatsApp, donación, web y contacto',
    },
  ]

  return (
    <div className="space-y-6">
      {headerBar}

      {result.status === 'empty' && (
        <div className="flex items-start gap-3 rounded-lg border border-[#16587B]/25 bg-[#FAF7F0] p-4 text-sm text-[#0C354C]/85">
          <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-[#16587B]" />
          <p>{result.message}</p>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div key={kpi.label} className="rounded-lg border border-[#DFD5C0] bg-[#FAF7F0] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#0C354C]/70">{kpi.label}</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#DFD5C0] bg-[#F5EEDD] text-[#16587B]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-mono text-3xl font-light tracking-tight text-[#0C354C] tabular-nums">
                {kpi.value.toLocaleString('es-MX')}
              </p>
              <p className="mt-1 text-xs text-[#0C354C]/55">{kpi.sub}</p>
            </div>
          )
        })}
      </div>

      {/* GA4 Channel Breakdown + Top Orgs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-[#DFD5C0] bg-[#FAF7F0] p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#DFD5C0]/70 pb-4">
            <div className="flex items-center gap-2.5">
              <MousePointerClick className="h-4 w-4 text-[#16587B]" />
              <div>
                <h3 className="text-base font-medium text-[#0C354C]">Desglose por canal (GA4)</h3>
                <p className="text-xs text-[#0C354C]/65">
                  Eventos emitidos desde fichas públicas y buscador
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#0C354C]/55">
              <Clock className="h-3 w-3" />
              {new Date(report.fetchedAt).toLocaleTimeString('es-MX', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>

          <div className="space-y-3">
            {channels.map((channel) => {
              const Icon = channel.icon
              const widthPct =
                channel.value > 0
                  ? Math.max(Math.round((channel.value / maxChannelCount) * 100), 4)
                  : 0
              return (
                <div key={channel.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-[#0C354C]/85">
                      <Icon className="h-3.5 w-3.5 text-[#16587B]" />
                      {channel.label}
                    </span>
                    <span className="font-mono text-[#0C354C] tabular-nums">
                      {channel.value.toLocaleString('es-MX')}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAE1CD]">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        channel.color
                      )}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Top Organizations GA4 */}
        <div className="rounded-lg border border-[#DFD5C0] bg-[#FAF7F0] p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#DFD5C0]/70 pb-4">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="h-4 w-4 text-[#16587B]" />
              <div>
                <h3 className="text-base font-medium text-[#0C354C]">
                  Organizaciones más visitadas (GA4)
                </h3>
                <p className="text-xs text-[#0C354C]/65">
                  Top 10 perfiles publicados en {meta.monthLabel}
                </p>
              </div>
            </div>
          </div>

          {report.topOrgs.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#0C354C]/60">
              Aún no hay vistas registradas en perfiles publicados durante {meta.monthLabel}.
            </div>
          ) : (
            <div className="space-y-3.5">
              {report.topOrgs.map((org, idx) => {
                const widthPct = Math.max(Math.round((org.views / maxViews) * 100), 4)
                return (
                  <div key={org.path} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-4 text-sm">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-5 font-mono text-xs text-[#0C354C]/50 tabular-nums">
                          {idx + 1}.
                        </span>
                        <Link
                          href={org.path}
                          target="_blank"
                          className="inline-flex items-center gap-1 truncate font-medium text-[#0C354C] hover:text-[#16587B] hover:underline"
                        >
                          <span className="truncate">{org.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                        </Link>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-[#0C354C] tabular-nums">
                        {org.views.toLocaleString('es-MX')} vistas
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAE1CD]">
                      <div
                        className="h-full rounded-full bg-[#0C354C] transition-all duration-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Supabase DB Telemetry */}
      <DbTelemetrySection db={db} meta={meta} />
    </div>
  )
}
