import type { CauseType } from '@/prisma/generated/enums'
import type { StatusConfig } from '@/types'

export const ALIA_SOCIAL_URLS = {
  instagram:
    process.env.NEXT_PUBLIC_ALIA_INSTAGRAM_URL ||
    'https://www.instagram.com/proyectoalia_?utm_source=ig_web_button_share_sheet&hvrq=ZDNlZDc0MzIxNw==',
  facebook:
    process.env.NEXT_PUBLIC_ALIA_FACEBOOK_URL ||
    'https://www.facebook.com/share/1GohaP6CGJ/?mibextid=wwXIfr',
} as const

export const TEMPORARY_CAUSE_DEFAULT_NOTE = 'Esta es una causa de temporada con vigencia limitada.'

export interface CauseTypeConfigEntry {
  value: CauseType
  label: string
  badgeClass: string
  adminBadgeClass: string
}

export const CAUSE_TYPE_CONFIG: Record<CauseType, CauseTypeConfigEntry> = {
  ONG: {
    value: 'ONG',
    label: 'Organización',
    badgeClass: 'bg-[#EAE1CD] text-[#0C354C] border border-[#DFD5C0]',
    adminBadgeClass: 'bg-[#EAE1CD] text-[#0C354C] border border-[#DFD5C0]',
  },
  YOUTH_INITIATIVE: {
    value: 'YOUTH_INITIATIVE',
    label: 'Iniciativa joven / escolar',
    badgeClass: 'bg-[#124866] text-[#84B3CE] border border-[#124866]',
    adminBadgeClass: 'bg-[#124866] text-[#84B3CE] border border-[#124866]',
  },
  INITIATIVE: {
    value: 'INITIATIVE',
    label: 'Iniciativa',
    badgeClass: 'bg-[#16587B]/10 text-[#16587B] border border-[#16587B]/25',
    adminBadgeClass: 'bg-[#16587B]/10 text-[#16587B] border border-[#16587B]/25',
  },
  CAUSE: {
    value: 'CAUSE',
    label: 'Causa',
    badgeClass: 'bg-[#0C354C]/8 text-[#0C354C] border border-[#0C354C]/20',
    adminBadgeClass: 'bg-[#0C354C]/8 text-[#0C354C] border border-[#0C354C]/20',
  },
  CAMPAIGN: {
    value: 'CAMPAIGN',
    label: 'Campaña',
    badgeClass: 'bg-[#C84B31]/10 text-[#C84B31] border border-[#C84B31]/25',
    adminBadgeClass: 'bg-[#C84B31]/10 text-[#C84B31] border border-[#C84B31]/25',
  },
  COLLECTION: {
    value: 'COLLECTION',
    label: 'Colecta',
    badgeClass: 'bg-[#84B3CE]/25 text-[#0C354C] border border-[#84B3CE]/50',
    adminBadgeClass: 'bg-[#84B3CE]/25 text-[#0C354C] border border-[#84B3CE]/50',
  },
  FOUNDATION: {
    value: 'FOUNDATION',
    label: 'Fundación',
    badgeClass: 'bg-[#16587B] text-[#F5EEDD] border border-[#16587B]',
    adminBadgeClass: 'bg-[#16587B] text-[#F5EEDD] border border-[#16587B]',
  },
}

export const CAUSE_TYPE_OPTIONS: CauseTypeConfigEntry[] = [
  CAUSE_TYPE_CONFIG.ONG,
  CAUSE_TYPE_CONFIG.YOUTH_INITIATIVE,
  CAUSE_TYPE_CONFIG.INITIATIVE,
  CAUSE_TYPE_CONFIG.CAUSE,
  CAUSE_TYPE_CONFIG.CAMPAIGN,
  CAUSE_TYPE_CONFIG.COLLECTION,
  CAUSE_TYPE_CONFIG.FOUNDATION,
]

export function isCauseType(value: unknown): value is CauseType {
  return typeof value === 'string' && value in CAUSE_TYPE_CONFIG
}

export function getCauseTypeConfig(value?: string | null): CauseTypeConfigEntry {
  if (value && isCauseType(value)) {
    return CAUSE_TYPE_CONFIG[value]
  }
  return CAUSE_TYPE_CONFIG.ONG
}

export const ORG_STATUS_CONFIG: StatusConfig = {
  PUBLISHED: {
    label: 'Publicada',
    dotColor: 'bg-[#1E8E68]',
    textColor: 'text-[#1E8E68]',
  },
  DRAFT: {
    label: 'Borrador',
    dotColor: 'bg-[#16587B]',
    textColor: 'text-[#16587B]',
  },
  ARCHIVED: {
    label: 'Archivada',
    dotColor: 'bg-[#C84B31]',
    textColor: 'text-[#C84B31]',
  },
}

export const SUGG_STATUS_CONFIG: StatusConfig = {
  PENDING: {
    label: 'Pendiente',
    dotColor: 'bg-[#16587B]',
    textColor: 'text-[#16587B]',
  },
  APPROVED: {
    label: 'Aprobada',
    dotColor: 'bg-[#1E8E68]',
    textColor: 'text-[#1E8E68]',
  },
  REJECTED: {
    label: 'Rechazada',
    dotColor: 'bg-[#C84B31]',
    textColor: 'text-[#C84B31]',
  },
}

export const CATEGORY_LABELS: Record<string, string> = {
  'medio-ambiente': 'Medio Ambiente',
  'Medio Ambiente': 'Medio Ambiente',
  salud: 'Salud',
  Salud: 'Salud',
  educacion: 'Educación',
  Educación: 'Educación',
  vivienda: 'Vivienda',
  Vivienda: 'Vivienda',
  'derechos-humanos': 'Derechos Humanos',
  'Derechos Humanos': 'Derechos Humanos',
  infancia: 'Infancia',
  Infancia: 'Infancia',
  animales: 'Bienestar Animal',
  'Bienestar Animal': 'Bienestar Animal',
  social: 'Acción Social',
  'Acción Social': 'Acción Social',
}

export const TAB_FIELD_MAP: Record<string, string> = {
  name: 'proposito',
  slug: 'proposito',
  shortDescription: 'proposito',
  fullDescription: 'proposito',
  logoUrl: 'proposito',
  coverImageUrl: 'proposito',
  foundedYear: 'proposito',
  status: 'proposito',
  featured: 'proposito',
  verified: 'proposito',
  causeType: 'proposito',
  isTemporary: 'proposito',
  temporaryNote: 'proposito',
  isDonatariaAutorizada: 'proposito',
  categoryIds: 'proposito',
  galleryImages: 'proposito',
  impactTestimony: 'proposito',
  donationLink: 'apoyar',
  needs: 'apoyar',
  howToDonate: 'apoyar',
  volunteering: 'apoyar',
  email: 'contacto',
  phone: 'contacto',
  whatsapp: 'contacto',
  address: 'contacto',
  website: 'contacto',
  location: 'contacto',
  locations: 'contacto',
  socialLinks: 'contacto',
  officeHours: 'contacto',
  events: 'contacto',
}

export const TAB_LABELS: Record<string, string> = {
  proposito: 'Propósito y General',
  apoyar: 'Cómo apoyar',
  contacto: 'Eventos, Ubicación y Contacto',
}

export const ORG_FIELD_LABELS: Record<string, string> = {
  name: 'Nombre',
  slug: 'Slug',
  shortDescription: 'Descripción corta',
  fullDescription: 'Historia completa',
  logoUrl: 'URL del logo',
  coverImageUrl: 'Imagen de portada',
  foundedYear: 'Año de fundación',
  causeType: 'Tipo de causa',
  isTemporary: 'Causa temporal',
  temporaryNote: 'Vigencia de temporada',
  status: 'Estado',
  featured: 'Destacada',
  verified: 'Verificada',
  isDonatariaAutorizada: 'Donataria ISR',
  categoryIds: 'Categorías',
  galleryImages: 'Galería de imágenes',
  impactTestimony: 'Testimonio',
  donationLink: 'Link de donación',
  howToDonate: 'Cómo donar',
  needs: 'Necesidades',
  volunteering: 'Voluntariado',
  email: 'Email principal',
  phone: 'Teléfono',
  whatsapp: 'WhatsApp',
  website: 'Sitio web',
  socialLinks: 'Redes sociales',
  address: 'Dirección',
  location: 'Ubicación',
  locations: 'Ubicaciones',
  officeHours: 'Horarios',
  events: 'Eventos',
}

export const DAYS = [
  { key: 'monday', label: 'Lunes' },
  { key: 'tuesday', label: 'Martes' },
  { key: 'wednesday', label: 'Miércoles' },
  { key: 'thursday', label: 'Jueves' },
  { key: 'friday', label: 'Viernes' },
  { key: 'saturday', label: 'Sábado' },
  { key: 'sunday', label: 'Domingo' },
]

export const DEFAULT_OFFICE_HOURS = {
  monday: { open: '09:00', close: '18:00' },
  tuesday: { open: '09:00', close: '18:00' },
  wednesday: { open: '09:00', close: '18:00' },
  thursday: { open: '09:00', close: '18:00' },
  friday: { open: '09:00', close: '17:00' },
  saturday: null,
  sunday: null,
}
