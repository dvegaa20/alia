'use client'

import { Button } from '@/components/ui/button'
import { MapPin, Mail, Phone, ExternalLink, MessageCircle, Globe, Share2 } from 'lucide-react'
import { trackSocialLead } from '@/lib/analytics'
import { buildWhatsAppUrl, getGeneralWhatsAppMessage } from '@/lib/whatsapp'
import type { SocialPlatform } from '@/prisma/generated/enums'
import type { OrgLocationItem } from '@/types'

interface SocialLinkItem {
  id: string
  platform: SocialPlatform
  url: string
}

interface ContactSidebarProps {
  orgName: string
  location?: string | null
  locations?: OrgLocationItem[]
  address?: string | null
  googleMapsUrl?: string | null
  email?: string | null
  phone?: string | null
  whatsapp?: string | null
  website?: string | null
  socialLinks?: SocialLinkItem[]
}

const SOCIAL_LABELS: Record<SocialPlatform, string> = {
  INSTAGRAM: 'Instagram',
  FACEBOOK: 'Facebook',
  LINKEDIN: 'LinkedIn',
  TIKTOK: 'TikTok',
  X: 'X',
  YOUTUBE: 'YouTube',
  OTHER: 'Enlace',
}

const SOCIAL_ORDER: Record<SocialPlatform, number> = {
  INSTAGRAM: 0,
  FACEBOOK: 1,
  LINKEDIN: 2,
  TIKTOK: 3,
  YOUTUBE: 4,
  X: 5,
  OTHER: 6,
}

function SocialPlatformIcon({
  platform,
  className,
}: {
  platform: SocialPlatform
  className?: string
}) {
  switch (platform) {
    case 'INSTAGRAM':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
        </svg>
      )
    case 'FACEBOOK':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      )
    case 'LINKEDIN':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      )
    case 'YOUTUBE':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      )
    case 'TIKTOK':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
        </svg>
      )
    case 'X':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      )
    default:
      return <Share2 className={className} strokeWidth={1.5} aria-hidden="true" />
  }
}

export function ContactSidebar({
  orgName,
  location,
  locations = [],
  address,
  googleMapsUrl,
  email,
  phone,
  whatsapp,
  website,
  socialLinks = [],
}: ContactSidebarProps) {
  const whatsappUrl = buildWhatsAppUrl(whatsapp, getGeneralWhatsAppMessage(orgName))
  const sortedSocialLinks = [...socialLinks].sort(
    (a, b) => (SOCIAL_ORDER[a.platform] ?? 99) - (SOCIAL_ORDER[b.platform] ?? 99)
  )

  const resolvedLocations: OrgLocationItem[] =
    locations.length > 0
      ? locations
      : location || address
        ? [
            {
              label: null,
              address: address || null,
              city: location || 'México',
              state: '',
              googleMapsUrl: googleMapsUrl || null,
            },
          ]
        : []

  return (
    <aside className="lg:sticky lg:top-28 space-y-6">
      <div className="bg-surface rounded-2xl p-6 lg:p-7 border border-border space-y-6">
        <div className="space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-primary">
            Contacto directo
          </p>
          <h3 className="font-sans text-xl font-semibold text-foreground">
            Conecta sin intermediarios
          </h3>
        </div>

        {/* Primary Action Buttons */}
        {(whatsappUrl || website) && (
          <div className="space-y-2.5">
            {whatsappUrl && (
              <Button
                asChild
                className="w-full py-3 h-auto bg-verified-emerald hover:bg-verified-emerald/90 text-white font-sans font-medium text-sm rounded-full transition-colors gap-2"
              >
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSocialLead('click_whatsapp', orgName)}
                >
                  <MessageCircle className="size-4" strokeWidth={1.75} />
                  <span>Contactar por WhatsApp</span>
                </a>
              </Button>
            )}

            {website && (
              <Button
                asChild
                variant={whatsappUrl ? 'outline' : 'default'}
                className={
                  whatsappUrl
                    ? 'w-full py-3 h-auto rounded-full border-border bg-background/50 text-foreground hover:border-primary hover:text-primary font-sans font-medium text-sm gap-2'
                    : 'w-full py-3 h-auto bg-primary hover:bg-primary-hover text-primary-foreground font-sans font-medium text-sm rounded-full transition-colors gap-2'
                }
              >
                <a
                  href={website}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSocialLead('click_website', orgName)}
                >
                  <Globe className="size-4" strokeWidth={1.5} />
                  <span>Visitar sitio web</span>
                  <ExternalLink className="size-3.5" strokeWidth={1.5} />
                </a>
              </Button>
            )}
          </div>
        )}

        {/* Direct Contact Details */}
        <div className="space-y-4 pt-2 border-t border-border">
          {resolvedLocations.length === 1 &&
            (() => {
              const loc = resolvedLocations[0]
              const cityState = loc.state ? `${loc.city}, ${loc.state}` : loc.city
              const primaryLine = loc.address || cityState
              const secondaryLine = loc.address && cityState ? cityState : null
              const eyebrow = loc.label?.trim() || 'Ubicación'

              return loc.googleMapsUrl ? (
                <a
                  href={loc.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSocialLead('click_maps', orgName)}
                  className="flex items-start gap-3.5 group"
                >
                  <div className="size-10 rounded-full bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex items-center justify-center shrink-0 transition-colors">
                    <MapPin className="size-4" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-foreground-muted uppercase tracking-[0.04em]">
                      {eyebrow}
                    </p>
                    <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                      {primaryLine}
                    </p>
                    {secondaryLine && (
                      <p className="text-xs text-foreground-muted mt-0.5">{secondaryLine}</p>
                    )}
                  </div>
                </a>
              ) : (
                <div className="flex items-start gap-3.5">
                  <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <MapPin className="size-4" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-foreground-muted uppercase tracking-[0.04em]">
                      {eyebrow}
                    </p>
                    <p className="text-sm font-medium text-foreground">{primaryLine}</p>
                    {secondaryLine && (
                      <p className="text-xs text-foreground-muted mt-0.5">{secondaryLine}</p>
                    )}
                  </div>
                </div>
              )
            })()}

          {resolvedLocations.length > 1 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="size-3.5 text-primary shrink-0" strokeWidth={1.5} />
                <p className="text-[11px] font-medium text-foreground-muted uppercase tracking-[0.04em]">
                  Ubicaciones ({resolvedLocations.length})
                </p>
              </div>
              <div className="space-y-2.5">
                {resolvedLocations.map((loc, idx) => {
                  const cityState = loc.state ? `${loc.city}, ${loc.state}` : loc.city
                  const primaryLine = loc.address || cityState
                  const secondaryLine = loc.address && cityState ? cityState : null

                  return (
                    <div
                      key={loc.id || idx}
                      className="rounded-xl border border-border bg-background/60 p-3 space-y-1"
                    >
                      {loc.label && (
                        <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-primary">
                          {loc.label}
                        </p>
                      )}
                      <p className="text-sm font-medium text-foreground leading-snug">
                        {primaryLine}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        {secondaryLine ? (
                          <p className="text-xs text-foreground-muted truncate">{secondaryLine}</p>
                        ) : (
                          <span />
                        )}
                        {loc.googleMapsUrl && (
                          <a
                            href={loc.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackSocialLead('click_maps', orgName)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0"
                          >
                            <span>Ver mapa</span>
                            <ExternalLink className="size-3" strokeWidth={1.5} />
                          </a>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {email && (
            <a
              href={`mailto:${email}`}
              className="flex items-center gap-3.5 group"
              onClick={() => trackSocialLead('click_email', orgName)}
            >
              <div className="size-10 rounded-full bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex items-center justify-center shrink-0 transition-colors">
                <Mail className="size-4" strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-foreground-muted uppercase tracking-[0.04em]">
                  Correo
                </p>
                <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                  {email}
                </p>
              </div>
            </a>
          )}

          {phone && (
            <a
              href={`tel:${phone.replace(/\s+/g, '')}`}
              className="flex items-center gap-3.5 group"
              onClick={() => trackSocialLead('click_phone', orgName)}
            >
              <div className="size-10 rounded-full bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex items-center justify-center shrink-0 transition-colors">
                <Phone className="size-4" strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-foreground-muted uppercase tracking-[0.04em]">
                  Teléfono
                </p>
                <p className="font-mono text-sm font-medium text-foreground tabular-nums group-hover:text-primary transition-colors">
                  {phone}
                </p>
              </div>
            </a>
          )}
        </div>

        {/* Social Links */}
        {sortedSocialLinks.length > 0 && (
          <div className="pt-4 border-t border-border space-y-2.5">
            <p className="text-[11px] font-medium text-foreground-muted uppercase tracking-[0.04em]">
              Redes sociales
            </p>
            <div className="flex flex-wrap gap-2">
              {sortedSocialLinks.map((link) => {
                const label = SOCIAL_LABELS[link.platform] || 'Red social'
                return (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${label} de ${orgName}`}
                    onClick={() => trackSocialLead('click_social', orgName)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary hover:text-primary transition-colors"
                  >
                    <SocialPlatformIcon
                      platform={link.platform}
                      className="size-3.5 text-primary"
                    />
                    <span>{label}</span>
                    <ExternalLink className="size-3 text-foreground-muted" strokeWidth={1.5} />
                  </a>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
