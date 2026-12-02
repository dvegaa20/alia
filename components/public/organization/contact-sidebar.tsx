'use client'

import { Button } from '@/components/ui/button'
import { MapPin, Mail, Phone, ExternalLink, MessageCircle, Globe, Share2 } from 'lucide-react'
import { trackSocialLead } from '@/lib/analytics'
import type { SocialPlatform } from '@/prisma/generated/enums'

interface SocialLinkItem {
  id: string
  platform: SocialPlatform
  url: string
}

interface ContactSidebarProps {
  orgName: string
  location?: string | null
  address?: string | null
  googleMapsUrl?: string | null
  email?: string | null
  phone?: string | null
  whatsapp?: string | null
  website?: string | null
  socialLinks?: SocialLinkItem[]
}

const SOCIAL_LABELS: Record<SocialPlatform, string> = {
  FACEBOOK: 'Facebook',
  INSTAGRAM: 'Instagram',
  TIKTOK: 'TikTok',
  X: 'X',
  LINKEDIN: 'LinkedIn',
  YOUTUBE: 'YouTube',
  OTHER: 'Enlace',
}

export function ContactSidebar({
  orgName,
  location,
  address,
  googleMapsUrl,
  email,
  phone,
  whatsapp,
  website,
  socialLinks = [],
}: ContactSidebarProps) {
  const cleanWhatsapp = whatsapp?.replace(/\D/g, '')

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
        {(cleanWhatsapp || website) && (
          <div className="space-y-2.5">
            {cleanWhatsapp && (
              <Button
                asChild
                className="w-full py-3 h-auto bg-verified-emerald hover:bg-verified-emerald/90 text-white font-sans font-medium text-sm rounded-full transition-colors gap-2"
              >
                <a
                  href={`https://wa.me/${cleanWhatsapp}`}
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
                variant={cleanWhatsapp ? 'outline' : 'default'}
                className={
                  cleanWhatsapp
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
          {(location || address) &&
            (googleMapsUrl ? (
              <a
                href={googleMapsUrl}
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
                    Ubicación
                  </p>
                  <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                    {address || location}
                  </p>
                </div>
              </a>
            ) : (
              <div className="flex items-start gap-3.5">
                <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <MapPin className="size-4" strokeWidth={1.5} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-foreground-muted uppercase tracking-[0.04em]">
                    Ubicación
                  </p>
                  <p className="text-sm font-medium text-foreground">{address || location}</p>
                </div>
              </div>
            ))}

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
        {socialLinks.length > 0 && (
          <div className="pt-4 border-t border-border space-y-2.5">
            <p className="text-[11px] font-medium text-foreground-muted uppercase tracking-[0.04em]">
              Redes sociales
            </p>
            <div className="flex flex-wrap gap-2">
              {socialLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSocialLead('click_social', orgName)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary hover:text-primary transition-colors"
                >
                  <Share2 className="size-3 text-primary" strokeWidth={1.5} />
                  <span>{SOCIAL_LABELS[link.platform] || 'Red social'}</span>
                  <ExternalLink className="size-3 text-foreground-muted" strokeWidth={1.5} />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
