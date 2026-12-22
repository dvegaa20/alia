import * as z from 'zod'
import { CauseType, OrganizationStatus, SocialPlatform } from '@/prisma/generated/enums'
import { normalizeImageUrl } from '@/lib/image'
import type {
  NeedItem,
  VolunteeringProgram,
  OrgEventItem,
  ImpactTestimony,
  OfficeHours,
} from '@/types'

export const httpUrlSchema = z.url({
  protocol: /^https?$/,
  hostname: z.regexes.domain,
  error: 'Ingresa una URL válida que empiece con https:// o http:// (ej. https://ejemplo.org)',
})

export const optionalHttpUrlSchema = httpUrlSchema.optional().or(z.literal(''))

export const optionalImageUrlSchema = z.preprocess(
  (val) => (typeof val === 'string' ? normalizeImageUrl(val) : val),
  optionalHttpUrlSchema
)

const nullableCoord = (min: number, max: number, label: string) =>
  z.preprocess(
    (v) =>
      v === '' || v === undefined || v === null || Number.isNaN(Number(v)) ? null : Number(v),
    z
      .number()
      .min(min, `${label} mínima: ${min}`)
      .max(max, `${label} máxima: ${max}`)
      .nullable()
      .optional()
  )

export const locationSchema = z.object({
  id: z.string().optional(),
  label: z
    .string()
    .trim()
    .max(80, 'La etiqueta no puede exceder 80 caracteres')
    .optional()
    .default(''),
  address: z.string().trim().optional().default(''),
  city: z.string().trim().min(2, 'Ingresa la ciudad o municipio (mínimo 2 caracteres)'),
  state: z.string().trim().min(2, 'Selecciona un estado de la lista'),
  googleMapsUrl: optionalHttpUrlSchema,
  latitude: nullableCoord(-90, 90, 'Latitud'),
  longitude: nullableCoord(-180, 180, 'Longitud'),
})

export const socialLinkSchema = z.object({
  platform: z.enum(
    Object.values(SocialPlatform) as [string, ...string[]]
  ) as z.ZodType<SocialPlatform>,
  url: httpUrlSchema,
})

export const needItemSchema = z.object({
  category: z
    .enum(['material', 'voluntariado', 'economica', 'alimentos', 'servicios', 'otro'])
    .default('otro'),
  urgency: z.enum(['alta', 'media', 'baja']).default('media'),
  title: z.string().trim().min(1, 'El título de la necesidad es obligatorio'),
  description: z.string().trim().default(''),
  quantity: z.string().trim().optional().default(''),
})

export const volunteeringProgramSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().default(''),
  description: z.string().trim().default(''),
  activities: z.array(z.string()).default([]),
  ageRequirement: z.string().trim().default(''),
})

/**
 * Normalizes `Organization.volunteering` JSON into an array of VolunteeringProgram items.
 * Backward compatible with legacy single-object records: { description, activities, ageRequirement }.
 */
export function normalizeVolunteering(raw: unknown): VolunteeringProgram[] {
  if (!raw) return []

  const sanitizeActivities = (value: unknown): string[] => {
    if (!Array.isArray(value)) return []
    return value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  const normalizeItem = (item: unknown, fallbackId: string): VolunteeringProgram | null => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null
    const obj = item as {
      id?: unknown
      title?: unknown
      description?: unknown
      ageRequirement?: unknown
      activities?: unknown
    }
    const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : fallbackId
    const title = typeof obj.title === 'string' ? obj.title.trim() : ''
    const description = typeof obj.description === 'string' ? obj.description.trim() : ''
    const ageRequirement = typeof obj.ageRequirement === 'string' ? obj.ageRequirement.trim() : ''
    const activities = sanitizeActivities(obj.activities)

    if (!title && !description && !ageRequirement && activities.length === 0) {
      return null
    }

    return { id, title, description, ageRequirement, activities }
  }

  if (Array.isArray(raw)) {
    return raw
      .map((item, idx) => normalizeItem(item, `vol-${idx + 1}`))
      .filter((program): program is VolunteeringProgram => program !== null)
  }

  // Legacy single-object format
  const legacy = normalizeItem(raw, 'vol-legacy-1')
  return legacy ? [legacy] : []
}

export const orgEventSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1, 'El título del evento es obligatorio'),
  description: z.string().default(''),
  date: z.string().min(1, 'La fecha o periodo del evento es obligatorio'),
  isPast: z.boolean().default(false),
  imageUrl: optionalImageUrlSchema,
})

export const impactTestimonySchema = z.object({
  quote: z.string().trim().min(1, 'Si agregas autor o rol, la cita del testimonio es obligatoria'),
  author: z.string().trim(),
  role: z.string().trim(),
})

export const dayHoursSchema = z
  .object({
    open: z.string(),
    close: z.string(),
  })
  .nullable()

export const officeHoursSchema = z.record(z.string(), dayHoursSchema)

export function hasOrganizationContact(org: {
  email?: string | null
  phone?: string | null
  whatsapp?: string | null
  website?: string | null
  socialLinks?: { url?: string | null }[] | null
  _count?: { socialLinks?: number } | null
}): boolean {
  return Boolean(
    org.email?.trim() ||
    org.phone?.trim() ||
    org.whatsapp?.trim() ||
    org.website?.trim() ||
    (org.socialLinks && org.socialLinks.some((link) => Boolean(link.url?.trim()))) ||
    (org._count?.socialLinks ?? 0) > 0
  )
}

export const orgFormSchema = z
  .object({
    slug: z
      .string()
      .min(2, 'El slug debe tener al menos 2 caracteres')
      .regex(
        /^[a-z0-9-]+$/,
        'Usa solo letras minúsculas, números y guiones (sin espacios ni acentos)'
      ),
    name: z.string().min(2, 'El nombre es obligatorio (mínimo 2 caracteres)'),
    shortDescription: z
      .string()
      .min(10, 'La descripción corta debe tener al menos 10 caracteres')
      .max(160, 'La descripción corta no puede exceder 160 caracteres'),
    fullDescription: z.string().optional(),
    logoUrl: optionalImageUrlSchema,
    coverImageUrl: optionalImageUrlSchema,
    status: (
      z.enum(
        Object.values(OrganizationStatus) as [string, ...string[]]
      ) as z.ZodType<OrganizationStatus>
    ).default('DRAFT'),
    featured: z.boolean().default(false),
    verified: z.boolean().default(false),
    website: optionalHttpUrlSchema,
    email: z
      .email('Ingresa un correo electrónico válido (ej. contacto@org.mx)')
      .optional()
      .or(z.literal('')),
    phone: z.string().optional(),
    donationLink: optionalHttpUrlSchema,

    // Classification & donation details
    causeType: (
      z.enum(Object.values(CauseType) as [string, ...string[]]) as z.ZodType<CauseType>
    ).default('ONG'),
    isTemporary: z.boolean().default(false),
    temporaryNote: z.preprocess((val) => {
      if (val === null || val === undefined) return ''
      return typeof val === 'string' ? val.trim() : val
    }, z.string().max(120, 'La vigencia o nota de temporada no puede exceder 120 caracteres').optional().default('')),
    address: z.string().optional(),
    whatsapp: z.string().optional(),
    isDonatariaAutorizada: z.boolean().default(false),
    howToDonate: z.string().optional(),

    foundedYear: z.preprocess(
      (val) =>
        val === '' || val === undefined || val === null || Number.isNaN(Number(val))
          ? undefined
          : Number(val),
      z
        .number()
        .int('Debe ser un año entero (ej. 2016)')
        .min(1800, 'El año debe ser igual o posterior a 1800')
        .max(new Date().getFullYear(), `El año no puede ser mayor a ${new Date().getFullYear()}`)
        .optional()
    ),

    // Gallery
    galleryImages: z
      .array(optionalImageUrlSchema)
      .transform((arr) => arr.filter((url): url is string => Boolean(url)))
      .default([]),

    // Needs tab (JSON)
    needs: z
      .array(needItemSchema)
      .max(50, 'Puedes agregar hasta 50 necesidades por organización')
      .default([]),

    // Impact testimony (JSON, optional)
    impactTestimony: z.preprocess((val) => {
      if (!val || typeof val !== 'object' || Array.isArray(val)) return null
      const obj = val as { quote?: unknown; author?: unknown; role?: unknown }
      const quote = typeof obj.quote === 'string' ? obj.quote.trim() : ''
      const author = typeof obj.author === 'string' ? obj.author.trim() : ''
      const role = typeof obj.role === 'string' ? obj.role.trim() : ''
      if (!quote && !author && !role) return null
      return {
        quote,
        author,
        role,
      }
    }, impactTestimonySchema.nullable().optional()),

    // Contact tab
    officeHours: officeHoursSchema.nullable().optional(),

    // Volunteering tab (JSON — array of programs, backward compatible with legacy single object)
    volunteering: z.preprocess(
      (val) => normalizeVolunteering(val),
      z.array(volunteeringProgramSchema)
    ),

    // Events tab (JSON)
    events: z.array(orgEventSchema).optional(),

    // Relations
    locations: z.preprocess((val) => {
      if (!Array.isArray(val)) return []
      return val.filter((item) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return false
        const obj = item as {
          label?: unknown
          address?: unknown
          city?: unknown
          state?: unknown
          googleMapsUrl?: unknown
          latitude?: unknown
          longitude?: unknown
        }
        const label = typeof obj.label === 'string' ? obj.label.trim() : ''
        const address = typeof obj.address === 'string' ? obj.address.trim() : ''
        const city = typeof obj.city === 'string' ? obj.city.trim() : ''
        const state = typeof obj.state === 'string' ? obj.state.trim() : ''
        const googleMapsUrl = typeof obj.googleMapsUrl === 'string' ? obj.googleMapsUrl.trim() : ''
        const hasLat =
          obj.latitude !== undefined &&
          obj.latitude !== null &&
          obj.latitude !== '' &&
          !Number.isNaN(Number(obj.latitude))
        const hasLng =
          obj.longitude !== undefined &&
          obj.longitude !== null &&
          obj.longitude !== '' &&
          !Number.isNaN(Number(obj.longitude))
        return Boolean(label || address || city || state || googleMapsUrl || hasLat || hasLng)
      })
    }, z.array(locationSchema).default([])),
    socialLinks: z.array(socialLinkSchema).default([]),
    categoryIds: z.array(z.string()).default([]),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'PUBLISHED' && !hasOrganizationContact(data)) {
      ctx.addIssue({
        code: 'custom',
        path: ['email'],
        message:
          'Agrega al menos un medio de contacto (email, teléfono, WhatsApp, sitio web o red social) para publicar',
      })
    }
  })

export type OrgFormValues = z.infer<typeof orgFormSchema>

export const suggestionSchema = z.object({
  orgName: z
    .string()
    .trim()
    .min(2, 'El nombre es obligatorio.')
    .max(120, 'El nombre no puede exceder 120 caracteres.'),
  category: z.string().trim().min(1, 'Selecciona una categoría.').max(80, 'Categoría inválida.'),
  location: z
    .string()
    .trim()
    .min(2, 'La ubicación es obligatoria.')
    .max(100, 'La ubicación no puede exceder 100 caracteres.'),
  description: z
    .string()
    .trim()
    .min(10, 'Escribe al menos 10 caracteres.')
    .max(1200, 'La descripción no puede exceder 1,200 caracteres.'),
  url: httpUrlSchema.max(500, 'La URL es demasiado larga.'),
  website_hp: z.string().max(0).optional(),
})

export type SuggestionValues = z.infer<typeof suggestionSchema>

/**
 * Safely parses Prisma JSON fields on an Organization record into typed structures.
 */
export function parseOrganizationJson(org: {
  needs?: unknown
  volunteering?: unknown
  events?: unknown
  impactTestimony?: unknown
  officeHours?: unknown
}): {
  needs: NeedItem[]
  volunteering: VolunteeringProgram[]
  events: OrgEventItem[]
  impactTestimony: ImpactTestimony | null
  officeHours: OfficeHours | null
} {
  const needsParsed = z.array(needItemSchema).safeParse(org.needs)
  const volunteering = normalizeVolunteering(org.volunteering)
  const eventsParsed = z.array(orgEventSchema).safeParse(org.events)
  const testimonyParsed = impactTestimonySchema.safeParse(org.impactTestimony)
  const hoursParsed = officeHoursSchema.safeParse(org.officeHours)

  return {
    needs: needsParsed.success ? needsParsed.data : [],
    volunteering,
    events: eventsParsed.success ? eventsParsed.data : [],
    impactTestimony:
      testimonyParsed.success && testimonyParsed.data.quote ? testimonyParsed.data : null,
    officeHours: hoursParsed.success ? hoursParsed.data : null,
  }
}
