'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Package,
  Users,
  Wallet,
  Apple,
  Wrench,
  HelpCircle,
  HeartHandshake,
  CheckCircle2,
  BadgeCheck,
  UserCheck,
  MessageCircle,
  AlertCircle,
  Repeat,
  ChevronDown,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Prose } from '@/components/ui/prose'
import { trackSocialLead } from '@/lib/analytics'
import {
  buildWhatsAppUrl,
  getDonationWhatsAppMessage,
  getVolunteeringWhatsAppMessage,
} from '@/lib/whatsapp'
import { cn } from '@/lib/utils'

import type { NeedsTabProps, NeedItem } from '@/types'

const CATEGORY_MAP: Record<string, { label: string; icon: React.ElementType }> = {
  material: { label: 'Donación Material', icon: Package },
  voluntariado: { label: 'Voluntariado', icon: Users },
  economica: { label: 'Apoyo Económico', icon: Wallet },
  alimentos: { label: 'Alimentos', icon: Apple },
  servicios: { label: 'Servicios Profesionales', icon: Wrench },
  otro: { label: 'Otro', icon: HelpCircle },
}

const URGENCY_MAP: Record<
  string,
  { label: string; badgeClass: string; borderClass: string; dotClass: string }
> = {
  alta: {
    label: 'Con urgencia',
    badgeClass: 'bg-urgency-coral/10 text-urgency-coral border-urgency-coral/25',
    borderClass: 'border-l-4 border-l-urgency-coral',
    dotClass: 'bg-urgency-coral',
  },
  media: {
    label: 'Prioritaria',
    badgeClass: 'bg-urgency-coral/10 text-urgency-coral border-urgency-coral/25',
    borderClass: 'border-l-4 border-l-urgency-coral',
    dotClass: 'bg-urgency-coral',
  },
  baja: {
    label: 'Permanente',
    badgeClass: 'bg-primary/10 text-primary border-primary/20',
    borderClass: 'border-l-4 border-l-primary',
    dotClass: 'bg-primary',
  },
}

function NeedCard({ need }: { need: NeedItem }) {
  const cat = CATEGORY_MAP[need.category || 'otro'] || CATEGORY_MAP.otro
  const urgency = URGENCY_MAP[need.urgency || 'media'] || URGENCY_MAP.media
  const Icon = cat.icon
  const [isExpanded, setIsExpanded] = useState(false)
  const [isTruncated, setIsTruncated] = useState(false)
  const descriptionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = descriptionRef.current
    if (!el || isExpanded) return

    const checkOverflow = () => {
      setIsTruncated(el.scrollHeight > el.clientHeight + 2)
    }

    checkOverflow()

    const observer = new ResizeObserver(checkOverflow)
    observer.observe(el)
    return () => observer.disconnect()
  }, [need.description, isExpanded])

  return (
    <Card
      className={cn(
        'rounded-2xl border border-border bg-surface transition-colors duration-200 hover:border-rock-blue overflow-hidden h-full flex flex-col py-0',
        urgency.borderClass
      )}
    >
      <CardContent className="p-6 flex-1 flex flex-col gap-4">
        <div className="flex justify-between items-start gap-3">
          <div className="inline-flex items-center gap-1.5 text-primary bg-primary/10 px-2.5 py-1 rounded-full shrink-0">
            <Icon className="size-3.5" strokeWidth={1.5} />
            <span className="text-[10px] font-medium uppercase tracking-[0.04em]">{cat.label}</span>
          </div>

          <span
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border shrink-0 text-[10px] font-medium uppercase tracking-[0.04em]',
              urgency.badgeClass
            )}
          >
            <span className={cn('size-1.5 rounded-full', urgency.dotClass)} aria-hidden="true" />
            {urgency.label}
          </span>
        </div>

        <h4 className="font-sans text-lg font-semibold text-foreground leading-snug">
          {need.title}
        </h4>

        {need.description && (
          <div className="flex-1 flex flex-col gap-1.5">
            <div ref={descriptionRef} className={cn(!isExpanded && 'line-clamp-4')}>
              <Prose content={need.description} size="sm" className="text-sm" />
            </div>
            {(isTruncated || isExpanded) && (
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                aria-expanded={isExpanded}
                className="self-start inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                <span>{isExpanded ? 'Ver menos' : 'Ver más'}</span>
                <ChevronDown
                  className={cn(
                    'size-3.5 transition-transform duration-200',
                    isExpanded && 'rotate-180'
                  )}
                  strokeWidth={1.75}
                />
              </button>
            )}
          </div>
        )}

        {need.quantity && (
          <div className="mt-auto pt-4 border-t border-border flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium text-foreground-muted uppercase tracking-[0.04em]">
              Cantidad requerida
            </p>
            <p className="font-mono text-xs font-medium tabular-nums text-foreground bg-background border border-border px-3 py-1 rounded-full">
              {need.quantity}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function NeedsTab({
  needs,
  howToDonate,
  isDonatariaAutorizada,
  volunteering,
  whatsapp,
  orgName,
}: NeedsTabProps) {
  const activeNeeds = needs && Array.isArray(needs) ? needs.filter((n) => n.title) : []
  const urgentNeeds = activeNeeds.filter(
    (n) => n.urgency === 'alta' || n.urgency === 'media' || !n.urgency
  )
  const permanentNeeds = activeNeeds.filter((n) => n.urgency === 'baja')

  const volunteeringPrograms = Array.isArray(volunteering)
    ? volunteering.filter(
        (program) =>
          Boolean(program.title?.trim()) ||
          Boolean(program.description?.trim()) ||
          Boolean(program.ageRequirement?.trim()) ||
          (program.activities?.filter(Boolean).length ?? 0) > 0
      )
    : []
  const hasVolunteering = volunteeringPrograms.length > 0

  const donationWhatsappUrl = buildWhatsAppUrl(whatsapp, getDonationWhatsAppMessage(orgName || ''))
  const hasDonationInfo = Boolean(howToDonate || isDonatariaAutorizada || donationWhatsappUrl)
  const hasAnySupportContent = hasDonationInfo || activeNeeds.length > 0 || hasVolunteering

  if (!hasAnySupportContent) {
    return (
      <div className="py-14 px-6 text-center text-foreground-muted border border-dashed border-border rounded-2xl bg-surface">
        <HeartHandshake className="size-9 mx-auto text-primary/60 mb-3" strokeWidth={1.5} />
        <p className="font-sans text-base font-medium text-foreground">
          Apoya directamente a esta causa
        </p>
        <p className="font-sans text-sm mt-1.5 max-w-md mx-auto text-foreground-secondary">
          Esta organización aún no ha detallado sus necesidades específicas aquí. Puedes escribirles
          directamente usando los canales del panel lateral.
        </p>
      </div>
    )
  }

  return (
    <div className="py-2 space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-400">
      {/* Header + "¿Cómo donar?" Box */}
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-sans text-2xl font-semibold text-foreground">Cómo puedes apoyar</h2>
          <p className="font-sans text-sm text-foreground-secondary max-w-2xl leading-relaxed">
            Conoce las necesidades prioritarias, apoyos permanentes y oportunidades de voluntariado.
          </p>
        </div>

        {hasDonationInfo && (
          <Card className="rounded-2xl border border-border bg-surface py-0 overflow-hidden">
            <CardContent className="p-6 md:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="size-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <HeartHandshake className="size-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-primary">
                      Canal directo
                    </p>
                    <h3 className="font-sans text-xl font-semibold text-foreground">
                      ¿Cómo donar?
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {isDonatariaAutorizada && (
                    <Badge className="bg-[#1E8E68]/12 text-[#1E8E68] border border-[#1E8E68]/25 rounded-full px-3 py-1 h-auto text-[11px] font-medium uppercase tracking-[0.05em] gap-1.5">
                      <BadgeCheck className="size-3.5" strokeWidth={1.5} />
                      Donataria Autorizada (ISR)
                    </Badge>
                  )}

                  {donationWhatsappUrl && (
                    <Button
                      asChild
                      className="rounded-full bg-primary hover:bg-primary-hover text-primary-foreground px-5 py-2.5 h-auto text-sm font-medium gap-2"
                    >
                      <a
                        href={donationWhatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackSocialLead('click_whatsapp', orgName || '')}
                      >
                        <MessageCircle className="size-4" strokeWidth={1.5} />
                        Contactar por WhatsApp
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#DFD5C0] bg-[#F5EEDD] p-5">
                {howToDonate ? (
                  <Prose content={howToDonate} size="sm" className="text-foreground-secondary" />
                ) : (
                  <p className="font-sans text-sm text-foreground-secondary leading-relaxed">
                    {isDonatariaAutorizada
                      ? 'Esta organización es Donataria Autorizada y puede emitir recibos deducibles de impuestos (ISR). Contáctalos directamente para recibir los datos de entrega o transferencia.'
                      : 'Contáctalos directamente por WhatsApp o correo para coordinar la entrega de donativos o apoyos en especie.'}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Needs Blocks: Render only non-empty groups */}
      {urgentNeeds.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-urgency-coral/10 text-urgency-coral border border-urgency-coral/25 flex items-center justify-center shrink-0">
                <AlertCircle className="size-5" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="font-sans text-xl font-semibold text-foreground">
                  Necesidades con urgencia
                </h3>
                <p className="font-sans text-xs text-foreground-secondary">
                  Insumos y apoyos prioritarios que la causa necesita cubrir lo antes posible.
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className="rounded-full border-urgency-coral/25 bg-urgency-coral/10 text-urgency-coral font-mono text-xs font-medium tabular-nums px-3 py-1 h-auto"
            >
              {urgentNeeds.length} {urgentNeeds.length === 1 ? 'necesidad' : 'necesidades'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {urgentNeeds.map((need, idx) => (
              <NeedCard key={`urgent-${idx}`} need={need} />
            ))}
          </div>
        </section>
      )}

      {permanentNeeds.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <Repeat className="size-5" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="font-sans text-xl font-semibold text-foreground">
                  Necesidades permanentes
                </h3>
                <p className="font-sans text-xs text-foreground-secondary">
                  Apoyos recurrentes que la organización recibe durante todo el año.
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className="rounded-full border-primary/20 bg-primary/10 text-primary font-mono text-xs font-medium tabular-nums px-3 py-1 h-auto"
            >
              {permanentNeeds.length} {permanentNeeds.length === 1 ? 'necesidad' : 'necesidades'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {permanentNeeds.map((need, idx) => (
              <NeedCard key={`perm-${idx}`} need={need} />
            ))}
          </div>
        </section>
      )}

      {/* Voluntariado */}
      {hasVolunteering && (
        <section className="space-y-6 pt-6 border-t border-border">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Users className="size-5" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="font-sans text-2xl font-semibold text-foreground">Voluntariado</h3>
                <p className="font-sans text-sm text-foreground-secondary">
                  Conoce cómo puedes involucrarte directamente y donar tu tiempo.
                </p>
              </div>
            </div>
            {volunteeringPrograms.length > 1 && (
              <Badge
                variant="outline"
                className="rounded-full border-primary/20 bg-primary/10 text-primary font-mono text-xs font-medium tabular-nums px-3 py-1 h-auto"
              >
                {volunteeringPrograms.length} programas
              </Badge>
            )}
          </div>

          <div className="space-y-5">
            {volunteeringPrograms.map((program, programIdx) => {
              const cleanActivities = program.activities?.filter(Boolean) || []
              const programWhatsappUrl = buildWhatsAppUrl(
                whatsapp,
                getVolunteeringWhatsAppMessage(orgName || '', program.title)
              )

              return (
                <Card
                  key={program.id || programIdx}
                  className="rounded-2xl border border-border bg-surface py-0 overflow-hidden"
                >
                  <CardContent className="p-6 md:p-8 space-y-6">
                    {(program.title || programWhatsappUrl) && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        {program.title ? (
                          <h4 className="font-sans text-xl font-semibold text-foreground">
                            {program.title}
                          </h4>
                        ) : (
                          <div />
                        )}

                        {programWhatsappUrl && (
                          <Button
                            asChild
                            size="sm"
                            className="rounded-full bg-verified-emerald hover:bg-verified-emerald/90 text-white px-4 py-2 h-auto text-xs sm:text-sm font-medium gap-2 self-start sm:self-auto shrink-0"
                          >
                            <a
                              href={programWhatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => trackSocialLead('click_whatsapp', orgName || '')}
                            >
                              <MessageCircle className="size-4" strokeWidth={1.75} />
                              Postularme por WhatsApp
                            </a>
                          </Button>
                        )}
                      </div>
                    )}

                    {(program.description || program.ageRequirement) && (
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                        {program.description && (
                          <div className="space-y-2 flex-1">
                            <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-foreground-muted">
                              ¿De qué trata?
                            </p>
                            <Prose content={program.description} size="sm" />
                          </div>
                        )}

                        {program.ageRequirement && (
                          <div className="bg-background border border-border rounded-2xl p-4 md:w-64 shrink-0 flex items-start gap-3">
                            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                              <UserCheck className="size-4" strokeWidth={1.5} />
                            </div>
                            <div>
                              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-foreground-muted">
                                ¿Quién puede ayudar?
                              </p>
                              <p className="font-sans text-sm font-semibold text-foreground mt-1">
                                {program.ageRequirement}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {cleanActivities.length > 0 && (
                      <div className="pt-5 border-t border-border space-y-3">
                        <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-foreground-muted">
                          Actividades en las que puedes apoyar
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {cleanActivities.map((activity, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-2.5 bg-[#F5EEDD]/80 rounded-xl p-3 border border-[#DFD5C0]"
                            >
                              <CheckCircle2
                                className="size-4 text-primary shrink-0 mt-0.5"
                                strokeWidth={1.5}
                              />
                              <span className="font-sans text-sm font-medium text-foreground">
                                {activity}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
