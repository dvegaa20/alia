import type { StatusConfig } from '@/types'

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
