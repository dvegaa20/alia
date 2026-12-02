import * as z from 'zod'
import { OrganizationStatus, SocialPlatform } from '@/prisma/generated/enums'
import type {
  NeedItem,
  VolunteeringInfo,
  OrgEventItem,
  ImpactTestimony,
  OfficeHours,
} from '@/types'

export const httpUrlSchema = z.url({
  protocol: /^https?$/,
  hostname: z.regexes.domain,
  error: 'Debe ser una URL válida (http:// o https://)',
})

export const optionalHttpUrlSchema = httpUrlSchema.optional().or(z.literal(''))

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
  city: z.string().trim().min(2, 'La ciudad es obligatoria'),
  state: z.string().trim().min(2, 'El estado es obligatorio'),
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
  title: z.string().trim().min(1, 'El título es obligatorio'),
  description: z.string().trim().default(''),
  quantity: z.string().trim().optional().default(''),
})

export const volunteeringSchema = z.object({
  description: z.string().optional().default(''),
  activities: z.array(z.string()).default([]),
  ageRequirement: z.string().optional().default(''),
})

export const orgEventSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1, 'El título del evento es obligatorio'),
  description: z.string().default(''),
  date: z.string().min(1, 'La fecha del evento es obligatoria'),
  isPast: z.boolean().default(false),
  imageUrl: optionalHttpUrlSchema,
})

export const impactTestimonySchema = z.object({
  quote: z.string().trim(),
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

export const orgFormSchema = z
  .object({
    slug: z
      .string()
      .min(2, 'El slug debe tener al menos 2 caracteres')
      .regex(/^[a-z0-9-]+$/, 'El slug solo puede contener letras minúsculas, números y guiones'),
    name: z.string().min(2, 'El nombre es obligatorio'),
    shortDescription: z
      .string()
      .min(10, 'La descripción corta debe tener al menos 10 caracteres')
      .max(160, 'La descripción corta no puede exceder 160 caracteres'),
    fullDescription: z.string().optional(),
    logoUrl: optionalHttpUrlSchema,
    coverImageUrl: optionalHttpUrlSchema,
    status: (
      z.enum(
        Object.values(OrganizationStatus) as [string, ...string[]]
      ) as z.ZodType<OrganizationStatus>
    ).default('DRAFT'),
    featured: z.boolean().default(false),
    verified: z.boolean().default(false),
    website: optionalHttpUrlSchema,
    email: z.email('Ingresa un email válido').optional().or(z.literal('')),
    phone: z.string().optional(),
    donationLink: optionalHttpUrlSchema,

    // Classification & donation details
    causeType: z.enum(['ONG', 'YOUTH_INITIATIVE']).default('ONG'),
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
        .int('Debe ser un año válido')
        .min(1800, 'El año debe ser mayor a 1800')
        .max(new Date().getFullYear(), `El año no puede ser mayor a ${new Date().getFullYear()}`)
        .optional()
    ),

    // Gallery
    galleryImages: z
      .array(optionalHttpUrlSchema)
      .transform((arr) => arr.filter((url): url is string => Boolean(url)))
      .default([]),

    // Needs tab (JSON)
    needs: z.array(needItemSchema).default([]),

    // Impact testimony (JSON, optional)
    impactTestimony: z.preprocess((val) => {
      if (!val || typeof val !== 'object' || Array.isArray(val)) return null
      const obj = val as { quote?: unknown; author?: unknown; role?: unknown }
      if (typeof obj.quote !== 'string' || !obj.quote.trim()) return null
      return {
        quote: obj.quote.trim(),
        author: typeof obj.author === 'string' ? obj.author.trim() : '',
        role: typeof obj.role === 'string' ? obj.role.trim() : '',
      }
    }, impactTestimonySchema.nullable().optional()),

    // Contact tab
    officeHours: officeHoursSchema.nullable().optional(),

    // Volunteering tab (JSON)
    volunteering: volunteeringSchema.optional(),

    // Events tab (JSON)
    events: z.array(orgEventSchema).optional(),

    // Relations
    location: z.preprocess((val) => {
      if (!val || typeof val !== 'object' || Array.isArray(val)) return undefined
      const obj = val as { city?: unknown; state?: unknown }
      const city = typeof obj.city === 'string' ? obj.city.trim() : ''
      const state = typeof obj.state === 'string' ? obj.state.trim() : ''
      if (!city && !state) return undefined
      return val
    }, locationSchema.optional()),
    socialLinks: z.array(socialLinkSchema).default([]),
    categoryIds: z.array(z.string()).default([]),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'PUBLISHED' && (!data.email || !data.email.trim())) {
      ctx.addIssue({
        code: 'custom',
        path: ['email'],
        message: 'El email es obligatorio para publicar una organización',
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
  volunteering: VolunteeringInfo | null
  events: OrgEventItem[]
  impactTestimony: ImpactTestimony | null
  officeHours: OfficeHours | null
} {
  const needsParsed = z.array(needItemSchema).safeParse(org.needs)
  const volunteeringParsed = volunteeringSchema.safeParse(org.volunteering)
  const eventsParsed = z.array(orgEventSchema).safeParse(org.events)
  const testimonyParsed = impactTestimonySchema.safeParse(org.impactTestimony)
  const hoursParsed = officeHoursSchema.safeParse(org.officeHours)

  return {
    needs: needsParsed.success ? needsParsed.data : [],
    volunteering: volunteeringParsed.success ? volunteeringParsed.data : null,
    events: eventsParsed.success ? eventsParsed.data : [],
    impactTestimony:
      testimonyParsed.success && testimonyParsed.data.quote ? testimonyParsed.data : null,
    officeHours: hoursParsed.success ? hoursParsed.data : null,
  }
}
