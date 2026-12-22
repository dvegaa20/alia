import type {
  Organization,
  Category,
  Location,
  SocialLink,
  OrganizationStatus,
  CauseType,
} from '@/prisma/generated/client'

// ============================================================================
// JSON Field Interfaces (typed replacements for `any` in Prisma JSON fields)
// ============================================================================

/** A single need item stored in Organization.needs JSON field */
export interface NeedItem {
  category: 'material' | 'voluntariado' | 'economica' | 'alimentos' | 'servicios' | 'otro'
  urgency: 'alta' | 'media' | 'baja'
  title: string
  description: string
  quantity: string
}

/** Testimony stored in Organization.impactTestimony JSON field */
export interface ImpactTestimony {
  quote: string
  author: string
  role: string
}

/** A single volunteering program stored in Organization.volunteering JSON field */
export interface VolunteeringProgram {
  id: string
  title: string
  description: string
  ageRequirement: string // ej. "Mayores de 18 años", "Cualquier edad", "15+ años"
  activities: string[]
}

/** @deprecated Use VolunteeringProgram[] */
export type VolunteeringInfo = VolunteeringProgram

/** Location item shape used across public components and forms */
export interface OrgLocationItem {
  id?: string
  label?: string | null
  address?: string | null
  city: string
  state: string
  googleMapsUrl?: string | null
  latitude?: number | null
  longitude?: number | null
}

/** A single event stored in Organization.events JSON array */
export interface OrgEventItem {
  id: string
  title: string
  description: string
  date: string
  isPast: boolean // true = Evento pasado (con reseña de lo que se hizo), false = Evento futuro
  imageUrl?: string
}

/** A single day's office hours */
export interface DayHours {
  open: string
  close: string
}

/** Office hours stored in Organization.officeHours JSON field */
export type OfficeHours = Record<string, DayHours | null>

// ============================================================================
// Organization Composite Types (from Prisma relations)
// ============================================================================

/** Organization with all relations — used in admin OrganizationSheet for full editing */
export type OrgWithAllRelations = Organization & {
  locations: Location[]
  socialLinks: SocialLink[]
  categories: Category[]
}

/** Organization with minimal relations — used in admin OrganizationsTable rows */
export type OrgWithRelations = {
  id: string
  slug: string
  name: string
  logoUrl: string | null
  website: string | null
  email: string
  phone?: string | null
  whatsapp?: string | null
  status: OrganizationStatus
  featured: boolean
  causeType: CauseType
  isTemporary: boolean
  temporaryNote: string | null
  locations: {
    id: string
    label: string | null
    address: string | null
    city: string
    state: string
  }[]
  categories: { id: string; name: string; slug: string }[]
  _count?: { socialLinks: number }
}

// ============================================================================
// Public-facing Organization Types
// ============================================================================

/** Minimal organization shape used by the global command palette search (⌘K) */
export interface SearchableOrg {
  slug: string
  name: string
  shortDescription: string
  categories: string[]
  location: string
  verified: boolean
  causeType: CauseType
  isTemporary?: boolean
  isDonatariaAutorizada: boolean
}

/** Props for the OrganizationCard component in the directory */
export interface OrganizationCardProps {
  slug: string
  name: string
  description: string
  categories: string[]
  location: string
  extraLocationsCount?: number
  coverImage: string
  logoImage?: string | null
  verified?: boolean
  causeType?: CauseType
  isTemporary?: boolean
  temporaryNote?: string | null
  isDonatariaAutorizada?: boolean
  hasUrgentNeeds?: boolean
}

/** Props for the OrgTabs component */
export interface OrgTabsProps {
  name: string
  shortDescription: string
  fullDescription: string | null
  galleryImages: string[]
  whatsapp?: string | null
  address?: string | null
  location?: string | null
  locations?: OrgLocationItem[]
  googleMapsUrl?: string | null
  coordinates?: { lat: number | null; lng: number | null } | null
  needs?: NeedItem[]
  howToDonate?: string | null
  isDonatariaAutorizada?: boolean
  volunteering?: VolunteeringProgram[]
  events?: OrgEventItem[] | null
  impactTestimony?: ImpactTestimony | null
  officeHours?: OfficeHours | null
}

/** Props for EventsLocationTab */
export interface EventsLocationTabProps {
  orgName: string
  events?: OrgEventItem[] | null
  address?: string | null
  location?: string | null
  locations?: OrgLocationItem[]
  googleMapsUrl?: string | null
  coordinates?: { lat: number | null; lng: number | null } | null
  officeHours?: OfficeHours | null
}

/** Props for NeedsTab */
export interface NeedsTabProps {
  needs?: NeedItem[]
  howToDonate?: string | null
  isDonatariaAutorizada?: boolean
  volunteering?: VolunteeringProgram[]
  whatsapp?: string | null
  orgName?: string
}
