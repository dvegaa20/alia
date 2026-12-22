import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import dotenv from 'dotenv'
import { PrismaPg } from '@prisma/adapter-pg'
import {
  CauseType,
  OrganizationStatus,
  PrismaClient,
  SocialPlatform,
} from '../prisma/generated/client'
import {
  hasOrganizationContact,
  httpUrlSchema,
  orgFormSchema,
  type OrgFormValues,
} from '../lib/schemas'
import { CATEGORY_LABELS } from '../lib/constants'
import { MEXICO_STATES } from '../lib/mexico-states'

// .env.local tiene prioridad sobre .env (dotenv no sobrescribe variables ya cargadas)
dotenv.config({ path: path.resolve(process.cwd(), '.env.local'), quiet: true })
dotenv.config({ path: path.resolve(process.cwd(), '.env'), quiet: true })

type RawRecord = Record<string, unknown>

interface ValidationFailure {
  index: number
  identifier: string
  errors: string[]
}

interface NormalizedRecord {
  index: number
  raw: RawRecord
  validated: OrgFormValues
  categorySlugs: string[]
  sourceUrl?: string
}

const VALID_SOCIAL_PLATFORMS = new Set<string>(Object.values(SocialPlatform))
const VALID_CAUSE_TYPES = new Set<string>(Object.values(CauseType))

const CAUSE_TYPE_ALIASES: Record<string, CauseType> = {
  ong: CauseType.ONG,
  organizacion: CauseType.ONG,
  youth_initiative: CauseType.YOUTH_INITIATIVE,
  'iniciativa-joven': CauseType.YOUTH_INITIATIVE,
  'iniciativa-joven-escolar': CauseType.YOUTH_INITIATIVE,
  'iniciativa-escolar': CauseType.YOUTH_INITIATIVE,
  initiative: CauseType.INITIATIVE,
  iniciativa: CauseType.INITIATIVE,
  cause: CauseType.CAUSE,
  causa: CauseType.CAUSE,
  campaign: CauseType.CAMPAIGN,
  campana: CauseType.CAMPAIGN,
  collection: CauseType.COLLECTION,
  colecta: CauseType.COLLECTION,
  foundation: CauseType.FOUNDATION,
  fundacion: CauseType.FOUNDATION,
}

const SOCIAL_PLATFORM_ALIASES: Record<string, SocialPlatform> = {
  facebook: SocialPlatform.FACEBOOK,
  fb: SocialPlatform.FACEBOOK,
  instagram: SocialPlatform.INSTAGRAM,
  ig: SocialPlatform.INSTAGRAM,
  tiktok: SocialPlatform.TIKTOK,
  x: SocialPlatform.X,
  twitter: SocialPlatform.X,
  linkedin: SocialPlatform.LINKEDIN,
  youtube: SocialPlatform.YOUTUBE,
  yt: SocialPlatform.YOUTUBE,
  other: SocialPlatform.OTHER,
  otro: SocialPlatform.OTHER,
}

const MEXICO_STATE_MAP = new Map<string, string>(MEXICO_STATES.map((s) => [s.slug, s.name]))

const MEXICO_STATE_ALIASES: Record<string, string> = {
  qro: 'Querétaro',
  'queretaro-de-arteaga': 'Querétaro',
  cdmx: 'Ciudad de México',
  df: 'Ciudad de México',
  'distrito-federal': 'Ciudad de México',
  edomex: 'Estado de México',
  'edo-mex': 'Estado de México',
  mexico: 'Estado de México',
  nl: 'Nuevo León',
  slp: 'San Luis Potosí',
  bc: 'Baja California',
  bcs: 'Baja California Sur',
  qroo: 'Quintana Roo',
  gto: 'Guanajuato',
  jal: 'Jalisco',
}

const LOWERCASE_WORDS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'en', 'para', 'por'])
const TWO_DIGIT_AREA_CODES = new Set(['55', '33', '81'])
const SEEDED_CATEGORY_SLUGS = [
  'derechos-humanos',
  'educacion',
  'infancia',
  'medio-ambiente',
  'salud',
  'vivienda',
]

// ============================================================================
// NORMALIZERS
// ============================================================================

function cleanText(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined
  const trimmed = String(value).trim()
  return trimmed === '' || trimmed.toLowerCase() === 'null' ? undefined : trimmed
}

function toSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function cleanUrl(value: unknown): string | undefined {
  let candidate = cleanText(value)
  if (!candidate) return undefined

  const mdMatch = candidate.match(/^\[[^\]]*\]\(([^)]+)\)$/)
  if (mdMatch?.[1]) candidate = mdMatch[1].trim()

  if (candidate.startsWith('<') && candidate.endsWith('>')) {
    candidate = candidate.slice(1, -1).trim()
  }

  if (!/^https?:\/\//i.test(candidate) && !/\s/.test(candidate) && candidate.includes('.')) {
    candidate = `https://${candidate.replace(/^\/+/, '')}`
  }

  return candidate
}

function formatMxTenDigits(tenDigits: string): string {
  if (TWO_DIGIT_AREA_CODES.has(tenDigits.slice(0, 2))) {
    return `+52 ${tenDigits.slice(0, 2)} ${tenDigits.slice(2, 6)} ${tenDigits.slice(6)}`
  }
  return `+52 ${tenDigits.slice(0, 3)} ${tenDigits.slice(3, 6)} ${tenDigits.slice(6)}`
}

function cleanPhone(value: unknown, label: string): { value?: string; error?: string } {
  const raw = cleanText(value)
  if (!raw) return {}

  const hasPlus = raw.startsWith('+')
  const digits = raw.replace(/\D/g, '')

  if (digits.length < 7 || digits.length > 15) {
    return { error: `${label}: número inválido ("${raw}"). Debe tener entre 7 y 15 dígitos.` }
  }

  if (!hasPlus && digits.length === 10) {
    return { value: formatMxTenDigits(digits) }
  }
  if (digits.length === 12 && digits.startsWith('52')) {
    return { value: formatMxTenDigits(digits.slice(2)) }
  }
  if (digits.length === 13 && digits.startsWith('521')) {
    return { value: formatMxTenDigits(digits.slice(3)) }
  }

  return { value: raw.replace(/\s+/g, ' ') }
}

function cleanBoolean(value: unknown, label: string): { value: boolean; error?: string } {
  if (value === undefined || value === null || value === '') return { value: false }
  if (typeof value === 'boolean') return { value }
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['true', '1', 'si', 'sí'].includes(lower)) return { value: true }
    if (['false', '0', 'no'].includes(lower)) return { value: false }
  }
  return { value: false, error: `${label}: valor booleano inválido ("${String(value)}").` }
}

function cleanMexicoState(value: unknown): { value?: string; error?: string } {
  const raw = cleanText(value)
  if (!raw) return {}

  const key = toSlug(raw)
  const canonical = MEXICO_STATE_MAP.get(key) ?? MEXICO_STATE_ALIASES[key]
  if (canonical) return { value: canonical }

  return {
    value: raw,
    error: `location.state: estado no reconocido ("${raw}"). Usa un estado válido de México.`,
  }
}

function cleanSocialPlatform(value: unknown): SocialPlatform | null {
  const raw = cleanText(value)
  if (!raw) return null
  const upper = raw.toUpperCase()
  if (VALID_SOCIAL_PLATFORMS.has(upper)) return upper as SocialPlatform
  return SOCIAL_PLATFORM_ALIASES[raw.toLowerCase()] ?? null
}

function cleanCauseType(value: unknown): string {
  const raw = cleanText(value)
  if (!raw) return CauseType.ONG
  const upper = raw.toUpperCase()
  if (VALID_CAUSE_TYPES.has(upper)) return upper
  const alias = CAUSE_TYPE_ALIASES[toSlug(raw)]
  return alias ?? upper
}

function formatCategoryName(slug: string): string {
  if (CATEGORY_LABELS[slug]) return CATEGORY_LABELS[slug]
  return slug
    .split('-')
    .filter(Boolean)
    .map((word, idx) =>
      idx > 0 && LOWERCASE_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ')
}

// ============================================================================
// CLI & JSON PARSING
// ============================================================================

const USAGE = 'Uso: pnpm import:orgs <ruta-al-archivo.json> [--dry-run] [--create-categories]'

function parseCli() {
  try {
    const { values, positionals } = parseArgs({
      args: process.argv.slice(2),
      options: {
        'dry-run': { type: 'boolean', default: false },
        'create-categories': { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
      allowPositionals: true,
    })

    if (values.help) {
      console.log(USAGE)
      process.exit(0)
    }

    if (positionals.length !== 1) {
      console.error(
        positionals.length === 0
          ? '❌ Debes indicar la ruta del archivo JSON a importar.'
          : `❌ Indica un solo archivo JSON a la vez (recibidos: ${positionals.join(', ')}).`
      )
      console.error(`   ${USAGE}`)
      process.exit(1)
    }

    return {
      filePath: positionals[0],
      dryRun: values['dry-run'],
      createCategories: values['create-categories'],
    }
  } catch (err) {
    console.error(`❌ ${err instanceof Error ? err.message : String(err)}`)
    console.error(`   ${USAGE}`)
    process.exit(1)
  }
}

function readJsonRecords(resolvedPath: string): RawRecord[] {
  const content = fs.readFileSync(resolvedPath, 'utf-8')
  const parsed: unknown = JSON.parse(content)

  if (Array.isArray(parsed)) return parsed as RawRecord[]
  if (
    parsed &&
    typeof parsed === 'object' &&
    'organizations' in parsed &&
    Array.isArray((parsed as { organizations: unknown }).organizations)
  ) {
    return (parsed as { organizations: RawRecord[] }).organizations
  }

  throw new Error('El JSON debe tener la estructura { "organizations": [...] } o ser un arreglo.')
}

// ============================================================================
// RECORD VALIDATION
// ============================================================================

function validateRecord(
  raw: RawRecord,
  index: number,
  knownCategories: Map<string, string>,
  createCategories: boolean
):
  | { ok: true; data: NormalizedRecord; missingCategories: string[] }
  | { ok: false; failure: ValidationFailure } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      failure: {
        index,
        identifier: '(objeto inválido)',
        errors: ['El registro debe ser un objeto JSON válido.'],
      },
    }
  }

  const errors: string[] = []
  const name = cleanText(raw.name) ?? ''
  const rawSlug = cleanText(raw.slug)
  const slug = rawSlug ? toSlug(rawSlug) : toSlug(name)

  const phone = cleanPhone(raw.phone, 'phone')
  if (phone.error) errors.push(phone.error)

  const whatsapp = cleanPhone(raw.whatsapp, 'whatsapp')
  if (whatsapp.error) errors.push(whatsapp.error)

  const donataria = cleanBoolean(raw.isDonatariaAutorizada, 'isDonatariaAutorizada')
  if (donataria.error) errors.push(donataria.error)

  const temporary = cleanBoolean(raw.isTemporary, 'isTemporary')
  if (temporary.error) errors.push(temporary.error)

  const sourceUrl = cleanUrl(raw.sourceUrl)
  if (sourceUrl && !httpUrlSchema.safeParse(sourceUrl).success) {
    errors.push(`sourceUrl: URL inválida ("${sourceUrl}")`)
  }

  // Categorías (acepta categorySlugs, categories o categorySlug)
  const rawCats = raw.categorySlugs ?? raw.categories ?? raw.categorySlug
  const catInputList = Array.isArray(rawCats)
    ? rawCats.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    : typeof rawCats === 'string' && rawCats.trim()
      ? [rawCats]
      : []

  const categorySlugs: string[] = []
  const missingCategories: string[] = []
  const unknownCategories: string[] = []

  for (const rawCat of catInputList) {
    const catSlug = toSlug(rawCat)
    if (catSlug.length < 2) {
      errors.push(`categorySlugs: slug de categoría inválido ("${rawCat}").`)
      continue
    }
    if (!categorySlugs.includes(catSlug)) categorySlugs.push(catSlug)

    if (!knownCategories.has(catSlug)) {
      if (createCategories) {
        if (!missingCategories.includes(catSlug)) missingCategories.push(catSlug)
      } else {
        unknownCategories.push(catSlug)
      }
    }
  }

  if (catInputList.length === 0) {
    errors.push('categorySlugs: incluye al menos una categoría.')
  } else if (unknownCategories.length > 0) {
    const validList = [...knownCategories.keys()].sort().join(', ')
    errors.push(
      `categorySlugs: no existen en BD [${unknownCategories.join(', ')}]. Válidas: ${validList} (o usa --create-categories).`
    )
  }

  // Redes sociales
  const socialLinks: Array<{ platform: SocialPlatform; url: string }> = []
  const seenSocials = new Set<string>()
  if (Array.isArray(raw.socialLinks)) {
    raw.socialLinks.forEach((item, idx) => {
      if (!item || typeof item !== 'object') {
        errors.push(`socialLinks[${idx}]: debe ser un objeto { platform, url }.`)
        return
      }
      const link = item as RawRecord
      const platform = cleanSocialPlatform(link.platform)
      const url = cleanUrl(link.url)

      if (!platform) {
        errors.push(
          `socialLinks[${idx}].platform: plataforma no reconocida ("${String(link.platform ?? '')}").`
        )
        return
      }
      if (!url) {
        errors.push(`socialLinks[${idx}].url: la URL es obligatoria.`)
        return
      }

      const dedupeKey = `${platform}:${url}`
      if (!seenSocials.has(dedupeKey)) {
        seenSocials.add(dedupeKey)
        socialLinks.push({ platform, url })
      }
    })
  }

  // Ubicaciones (acepta locations[] o location único + address legacy)
  const locations: RawRecord[] = []
  const rawLocationList: unknown[] = Array.isArray(raw.locations)
    ? raw.locations
    : raw.location && typeof raw.location === 'object' && !Array.isArray(raw.location)
      ? [raw.location]
      : []

  rawLocationList.forEach((item, idx) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`locations[${idx}]: debe ser un objeto de ubicación válido.`)
      return
    }
    const loc = item as RawRecord
    const label = cleanText(loc.label) ?? ''
    const locAddress =
      cleanText(loc.address) ?? (idx === 0 ? cleanText(raw.address) : undefined) ?? ''
    const city = cleanText(loc.city)
    const state = cleanMexicoState(loc.state)
    if (state.error) errors.push(state.error)
    const googleMapsUrl = cleanUrl(loc.googleMapsUrl)

    if (
      label ||
      locAddress ||
      city ||
      state.value ||
      googleMapsUrl ||
      loc.latitude != null ||
      loc.longitude != null
    ) {
      locations.push({
        label,
        address: locAddress,
        city: city ?? '',
        state: state.value ?? '',
        googleMapsUrl: googleMapsUrl ?? '',
        latitude: loc.latitude ?? null,
        longitude: loc.longitude ?? null,
      })
    }
  })

  const candidate = {
    slug,
    name,
    shortDescription: cleanText(raw.shortDescription) ?? '',
    fullDescription: cleanText(raw.fullDescription),
    logoUrl: cleanUrl(raw.logoUrl),
    coverImageUrl: cleanUrl(raw.coverImageUrl),
    status: OrganizationStatus.DRAFT,
    featured: false,
    verified: false,
    website: cleanUrl(raw.website),
    email: cleanText(raw.email)?.toLowerCase() ?? '',
    phone: phone.value,
    donationLink: cleanUrl(raw.donationLink),
    causeType: cleanCauseType(raw.causeType),
    isTemporary: temporary.value,
    temporaryNote: cleanText(raw.temporaryNote) ?? '',
    address: cleanText(raw.address),
    whatsapp: whatsapp.value,
    isDonatariaAutorizada: donataria.value,
    howToDonate: cleanText(raw.howToDonate),
    foundedYear: raw.foundedYear ?? undefined,
    galleryImages: Array.isArray(raw.galleryImages)
      ? raw.galleryImages.map((u) => cleanUrl(u) ?? '').filter(Boolean)
      : [],
    needs: Array.isArray(raw.needs) ? raw.needs : [],
    impactTestimony: raw.impactTestimony ?? undefined,
    officeHours: raw.officeHours ?? undefined,
    volunteering: raw.volunteering ?? [],
    events: Array.isArray(raw.events) ? raw.events : undefined,
    locations,
    socialLinks,
    categoryIds: [],
  }

  const parsed = orgFormSchema.safeParse(candidate)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path.length > 0 ? issue.path.join('.') : 'registro'
      errors.push(`${field}: ${issue.message}`)
    }
  }

  if (errors.length > 0 || !parsed.success) {
    return {
      ok: false,
      failure: {
        index,
        identifier: slug || name || '(sin slug)',
        errors,
      },
    }
  }

  return {
    ok: true,
    missingCategories,
    data: {
      index,
      raw,
      validated: {
        ...parsed.data,
        status: OrganizationStatus.DRAFT,
        verified: false,
        featured: false,
      },
      categorySlugs,
      sourceUrl,
    },
  }
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

async function main() {
  const { filePath, dryRun, createCategories } = parseCli()
  const resolvedPath = path.resolve(process.cwd(), filePath)

  if (!fs.existsSync(resolvedPath)) {
    console.error(`❌ Archivo no encontrado: ${resolvedPath}`)
    process.exit(1)
  }

  if (!process.env.DATABASE_URL && !dryRun) {
    console.error('❌ DATABASE_URL no está definida en .env.local ni en .env.')
    process.exit(1)
  }

  let rawRecords: RawRecord[]
  try {
    rawRecords = readJsonRecords(resolvedPath)
  } catch (error) {
    console.error(
      `❌ Error al leer el JSON: ${error instanceof Error ? error.message : String(error)}`
    )
    process.exit(1)
  }

  console.log('\n📦 Importación masiva de organizaciones')
  console.log(`   Archivo            : ${path.relative(process.cwd(), resolvedPath)}`)
  console.log(
    `   Modo               : ${dryRun ? 'DRY RUN (solo validación, sin escribir en BD)' : 'ESCRITURA EN BASE DE DATOS'}`
  )
  console.log(
    `   Categorías nuevas  : ${createCategories ? 'CREAR AUTOMÁTICAMENTE' : 'ESTRICTA (solo existentes en BD)'}`
  )
  console.log(`   Registros en lote  : ${rawRecords.length}\n`)

  const prisma = process.env.DATABASE_URL
    ? new PrismaClient({
        adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
      })
    : null

  try {
    // 1. Cargar categorías actuales en una sola consulta (en dry-run permite fallback offline)
    let categoryMap: Map<string, string>
    let dbReachable = Boolean(prisma)

    if (prisma) {
      try {
        const dbCategories = await prisma.category.findMany({
          select: { id: true, slug: true },
          orderBy: { slug: 'asc' },
        })

        if (dbCategories.length === 0 && !createCategories) {
          console.error(
            '❌ No hay categorías en la BD. Ejecuta primero el seed (npx prisma db seed) o pasa --create-categories.'
          )
          process.exit(1)
        }

        categoryMap = new Map(dbCategories.map((c) => [c.slug, c.id]))
      } catch (err) {
        if (!dryRun) throw err
        dbReachable = false
        categoryMap = new Map(SEEDED_CATEGORY_SLUGS.map((s) => [s, s]))
        console.log(
          '⚠️  Sin conexión a BD: ejecutando validación offline contra categorías base.\n'
        )
      }
    } else {
      categoryMap = new Map(SEEDED_CATEGORY_SLUGS.map((s) => [s, s]))
    }

    // 2. Validar y normalizar todos los registros en memoria
    const validRecords: NormalizedRecord[] = []
    const failures: ValidationFailure[] = []
    const missingCategorySet = new Set<string>()
    const seenSlugs = new Set<string>()

    rawRecords.forEach((raw, i) => {
      const outcome = validateRecord(raw, i + 1, categoryMap, createCategories)
      if (!outcome.ok) {
        failures.push(outcome.failure)
        return
      }

      const { slug } = outcome.data.validated
      if (seenSlugs.has(slug)) {
        failures.push({
          index: i + 1,
          identifier: slug,
          errors: [`slug: duplicado dentro del mismo archivo ("${slug}").`],
        })
        return
      }

      seenSlugs.add(slug)
      outcome.missingCategories.forEach((c) => missingCategorySet.add(c))
      validRecords.push(outcome.data)
    })

    // 3. Consultar en bloque las organizaciones que ya existen por slug (evita N+1 queries)
    const existingOrgs =
      prisma && dbReachable && validRecords.length > 0
        ? await prisma.organization.findMany({
            where: { slug: { in: validRecords.map((r) => r.validated.slug) } },
            select: {
              id: true,
              slug: true,
              status: true,
              email: true,
              phone: true,
              whatsapp: true,
              website: true,
              address: true,
              howToDonate: true,
              fullDescription: true,
              logoUrl: true,
              coverImageUrl: true,
              donationLink: true,
              foundedYear: true,
              temporaryNote: true,
              _count: { select: { socialLinks: true } },
            },
          })
        : []

    const existingBySlug = new Map(existingOrgs.map((o) => [o.slug, o]))

    const created: string[] = []
    const updated: string[] = []
    const skippedPublished: string[] = []
    const skippedArchived: string[] = []
    const missingContactSlugs: string[] = []
    const createdCategories = [...missingCategorySet]

    // 4. Crear categorías faltantes antes de importar (si aplica y no es dry-run)
    if (!dryRun && prisma && createCategories && createdCategories.length > 0) {
      for (const catSlug of createdCategories) {
        const upserted = await prisma.category.upsert({
          where: { slug: catSlug },
          update: {},
          create: { slug: catSlug, name: formatCategoryName(catSlug) },
          select: { id: true, slug: true },
        })
        categoryMap.set(upserted.slug, upserted.id)
      }
    }

    // 5. Procesar registros válidos
    for (const record of validRecords) {
      const { validated, categorySlugs, raw, sourceUrl, index } = record
      const existing = existingBySlug.get(validated.slug)

      // Regla de seguridad: jamás tocar organizaciones publicadas ni archivadas
      if (existing?.status === OrganizationStatus.PUBLISHED) {
        skippedPublished.push(validated.slug)
        continue
      }
      if (existing?.status === OrganizationStatus.ARCHIVED) {
        skippedArchived.push(validated.slug)
        continue
      }

      const effectiveEmail = validated.email || existing?.email || ''
      const hasContact = hasOrganizationContact({
        email: effectiveEmail,
        phone: validated.phone ?? existing?.phone,
        whatsapp: validated.whatsapp ?? existing?.whatsapp,
        website: validated.website || existing?.website,
        socialLinks: validated.socialLinks,
        _count: Array.isArray(raw.socialLinks) ? undefined : existing?._count,
      })
      if (!hasContact) {
        missingContactSlugs.push(validated.slug)
      }

      if (dryRun || !prisma) {
        if (existing) updated.push(validated.slug)
        else created.push(validated.slug)
        continue
      }

      const categoryIds = categorySlugs
        .map((slug) => categoryMap.get(slug))
        .filter((id): id is string => Boolean(id))

      const locationsData = (validated.locations || []).map((loc) => ({
        label: loc.label?.trim() || null,
        address: loc.address?.trim() || null,
        city: loc.city,
        state: loc.state,
        googleMapsUrl: loc.googleMapsUrl || null,
        latitude: loc.latitude ?? null,
        longitude: loc.longitude ?? null,
      }))
      const hasRawLocations = Array.isArray(raw.locations) || Boolean(raw.location)

      try {
        await prisma.$transaction(async (tx) => {
          if (existing) {
            // Al actualizar un DRAFT, preservamos campos curados en admin si el JSON trae null/vacío
            await tx.organization.update({
              where: { id: existing.id },
              data: {
                name: validated.name,
                shortDescription: validated.shortDescription,
                fullDescription: validated.fullDescription ?? existing.fullDescription,
                status: OrganizationStatus.DRAFT,
                verified: false,
                featured: false,
                causeType: validated.causeType,
                isTemporary: validated.isTemporary,
                temporaryNote: validated.isTemporary
                  ? validated.temporaryNote || existing.temporaryNote
                  : null,
                isDonatariaAutorizada: validated.isDonatariaAutorizada,
                email: effectiveEmail,
                website: validated.website || existing.website,
                phone: validated.phone ?? existing.phone,
                whatsapp: validated.whatsapp ?? existing.whatsapp,
                address: locationsData[0]?.address ?? validated.address ?? existing.address,
                howToDonate: validated.howToDonate ?? existing.howToDonate,
                logoUrl: validated.logoUrl || existing.logoUrl,
                coverImageUrl: validated.coverImageUrl || existing.coverImageUrl,
                donationLink: validated.donationLink || existing.donationLink,
                foundedYear: validated.foundedYear ?? existing.foundedYear,
                ...(Array.isArray(raw.galleryImages)
                  ? { galleryImages: validated.galleryImages }
                  : {}),
                ...(Array.isArray(raw.needs) ? { needs: validated.needs } : {}),
                ...(raw.impactTestimony !== undefined
                  ? { impactTestimony: validated.impactTestimony ?? undefined }
                  : {}),
                ...(raw.officeHours !== undefined
                  ? { officeHours: validated.officeHours ?? undefined }
                  : {}),
                ...(raw.volunteering !== undefined
                  ? { volunteering: validated.volunteering ?? undefined }
                  : {}),
                ...(Array.isArray(raw.events) ? { events: validated.events } : {}),
                categories: {
                  set: categoryIds.map((id) => ({ id })),
                },
              },
            })

            if (hasRawLocations) {
              await tx.location.deleteMany({ where: { organizationId: existing.id } })
              if (locationsData.length > 0) {
                await tx.location.createMany({
                  data: locationsData.map((loc) => ({
                    ...loc,
                    organizationId: existing.id,
                  })),
                })
              }
            }

            if (Array.isArray(raw.socialLinks)) {
              await tx.socialLink.deleteMany({ where: { organizationId: existing.id } })
              if (validated.socialLinks.length > 0) {
                await tx.socialLink.createMany({
                  data: validated.socialLinks.map((link) => ({
                    platform: link.platform,
                    url: link.url,
                    organizationId: existing.id,
                  })),
                })
              }
            }

            updated.push(validated.slug)
          } else {
            const createdOrg = await tx.organization.create({
              data: {
                slug: validated.slug,
                name: validated.name,
                shortDescription: validated.shortDescription,
                fullDescription: validated.fullDescription ?? null,
                logoUrl: validated.logoUrl || null,
                coverImageUrl: validated.coverImageUrl || null,
                status: OrganizationStatus.DRAFT,
                featured: false,
                verified: false,
                website: validated.website || null,
                email: validated.email ?? '',
                phone: validated.phone ?? null,
                donationLink: validated.donationLink || null,
                causeType: validated.causeType,
                isTemporary: validated.isTemporary,
                temporaryNote: validated.isTemporary ? validated.temporaryNote || null : null,
                address: locationsData[0]?.address ?? validated.address ?? null,
                whatsapp: validated.whatsapp ?? null,
                isDonatariaAutorizada: validated.isDonatariaAutorizada,
                howToDonate: validated.howToDonate ?? null,
                foundedYear: validated.foundedYear ?? null,
                galleryImages: validated.galleryImages,
                needs: validated.needs,
                impactTestimony: validated.impactTestimony ?? undefined,
                officeHours: validated.officeHours ?? undefined,
                volunteering: validated.volunteering ?? [],
                events: validated.events ?? undefined,
                categories: {
                  connect: categoryIds.map((id) => ({ id })),
                },
                locations: locationsData.length > 0 ? { create: locationsData } : undefined,
                socialLinks:
                  validated.socialLinks.length > 0
                    ? {
                        create: validated.socialLinks.map((link) => ({
                          platform: link.platform,
                          url: link.url,
                        })),
                      }
                    : undefined,
              },
            })

            created.push(validated.slug)
            await tx.auditLog.create({
              data: {
                action: 'BULK_IMPORT_CREATE',
                entityId: createdOrg.id,
                details: {
                  importFile: path.basename(resolvedPath),
                  sourceUrl: sourceUrl ?? null,
                  slug: validated.slug,
                },
              },
            })
            return
          }

          await tx.auditLog.create({
            data: {
              action: 'BULK_IMPORT_UPDATE',
              entityId: existing.id,
              details: {
                importFile: path.basename(resolvedPath),
                sourceUrl: sourceUrl ?? null,
                slug: validated.slug,
              },
            },
          })
        })
      } catch (dbError) {
        failures.push({
          index,
          identifier: validated.slug,
          errors: [`Error de BD: ${dbError instanceof Error ? dbError.message : String(dbError)}`],
        })
      }
    }

    // 6. Imprimir reporte final
    console.log('============================================================')
    console.log(dryRun ? '📋 REPORTE DE VALIDACIÓN (DRY RUN)' : '📋 REPORTE DE IMPORTACIÓN')
    console.log('============================================================')
    console.log(`Total en archivo         : ${rawRecords.length}`)
    console.log(
      `✅ ${dryRun ? 'Por crear (DRAFT)   ' : 'Creadas (DRAFT)     '}  : ${created.length}`
    )
    console.log(
      `🔄 ${dryRun ? 'Por actualizar      ' : 'Actualizadas (DRAFT)'}  : ${updated.length}`
    )
    console.log(`⏭️  Omitidas (PUBLISHED)  : ${skippedPublished.length}`)
    if (skippedArchived.length > 0) {
      console.log(`🗄️  Omitidas (ARCHIVED)   : ${skippedArchived.length}`)
    }
    if (createCategories && createdCategories.length > 0) {
      console.log(
        `🏷️  Categorías ${dryRun ? 'por crear' : 'creadas  '}  : ${createdCategories.length} (${createdCategories.join(', ')})`
      )
    }
    console.log(`❌ Con errores           : ${failures.length}`)
    console.log('============================================================')

    if (created.length > 0) {
      console.log(`\n✅ ${dryRun ? 'Se crearían' : 'Creadas'}: ${created.join(', ')}`)
    }
    if (updated.length > 0) {
      console.log(`\n🔄 ${dryRun ? 'Se actualizarían' : 'Actualizadas'}: ${updated.join(', ')}`)
    }
    if (skippedPublished.length > 0) {
      console.log(`\n⏭️  Omitidas (ya publicadas): ${skippedPublished.join(', ')}`)
    }
    if (skippedArchived.length > 0) {
      console.log(`\n🗄️  Omitidas (archivadas): ${skippedArchived.join(', ')}`)
    }
    if (missingContactSlugs.length > 0) {
      console.log(
        `\n⚠️  Nota: ${missingContactSlugs.length} borrador(es) no tienen ningún medio de contacto (requerido antes de publicar en Admin):`
      )
      console.log(`   ${missingContactSlugs.join(', ')}`)
    }
    if (failures.length > 0) {
      console.log('\n❌ Detalle de errores:')
      for (const failure of failures) {
        console.log(`  - Registro #${failure.index} (${failure.identifier}):`)
        for (const msg of failure.errors) {
          console.log(`      • ${msg}`)
        }
      }
      process.exitCode = 1
    }
    console.log('')
  } finally {
    if (prisma) await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error('❌ Error fatal durante la importación:', error)
  process.exit(1)
})
