import { BetaAnalyticsDataClient } from '@google-analytics/data'
import { unstable_cache } from 'next/cache'
import type { Prisma } from '@/prisma/generated/client'
import prisma from '@/lib/prisma'
import { verifyAdminSession } from '@/server/auth/require-admin'

const MEXICO_TZ = 'America/Mexico_City'
const MEXICO_OFFSET = '-06:00'
const MONTH_KEY_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/
const ANALYTICS_RESET_ACTION = 'ANALYTICS_RESET'
const DEFAULT_HISTORY_MONTHS = 12

export interface AnalyticsMonthOption {
  value: string // YYYY-MM
  label: string // e.g. "Diciembre 2026"
  isCurrent: boolean
  hasSnapshot: boolean
}

export interface Ga4TopOrg {
  path: string
  title: string
  views: number
  slug: string
}

export interface Ga4EventBreakdown {
  whatsapp: number
  donate: number
  website: number
  emailPhone: number
  maps: number
  social: number
  share: number
  suggest: number
  search: number
  profileViews: number
  legacySocialLead: number
}

export interface Ga4Report {
  month: string
  activeUsers: number
  pageViews: number
  sessions: number
  socialLeads: number
  breakdown: Ga4EventBreakdown
  topOrgs: Ga4TopOrg[]
  fetchedAt: string
}

export interface DbDonationOrg {
  id: string
  name: string
  slug: string | null
  clicks: number
}

export interface DbRecentAuditEntry {
  id: string
  action: string
  entityId: string
  entityLabel: string
  entitySlug: string | null
  createdAt: string
}

export interface DbTelemetry {
  donationClicksInRange: number
  topDonationOrgs: DbDonationOrg[]
  recentLogs: DbRecentAuditEntry[]
}

export interface AnalyticsMeta {
  month: string
  monthLabel: string
  currentMonth: string
  isCurrentMonth: boolean
  availableMonths: AnalyticsMonthOption[]
  baselineAt: string | null
  effectiveStart: string
  periodEnd: string
  source: 'live' | 'snapshot'
  snapshotCapturedAt: string | null
}

export type AdminAnalyticsResult =
  | { status: 'ok'; meta: AnalyticsMeta; report: Ga4Report; db: DbTelemetry }
  | { status: 'empty'; meta: AnalyticsMeta; report: Ga4Report; db: DbTelemetry; message: string }
  | {
      status: 'not_configured'
      meta: AnalyticsMeta
      message: string
      missing: string[]
      db: DbTelemetry
    }
  | { status: 'error'; meta: AnalyticsMeta; message: string; db: DbTelemetry }
  | { status: 'unauthorized'; message: string }

function getMexicoDateParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: MEXICO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const year = Number(parts.find((p) => p.type === 'year')?.value ?? date.getUTCFullYear())
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? date.getUTCMonth() + 1)
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? date.getUTCDate())
  return { year, month, day }
}

export function getMonthKeyFromDate(date: Date): string {
  const { year, month } = getMexicoDateParts(date)
  return `${year}-${String(month).padStart(2, '0')}`
}

export function getCurrentMonthKey(now = new Date()): string {
  return getMonthKeyFromDate(now)
}

function formatGaDate(date: Date): string {
  const { year, month, day } = getMexicoDateParts(date)
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  if (!year || !month) return monthKey

  const formatted = new Intl.DateTimeFormat('es-MX', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, 15)))

  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

export function normalizeAnalyticsMonth(
  value?: string | null,
  currentMonth = getCurrentMonthKey()
): string {
  if (!value || !MONTH_KEY_REGEX.test(value)) return currentMonth
  if (value > currentMonth) return currentMonth
  return value
}

function getMonthBounds(monthKey: string): {
  monthStart: Date
  monthEnd: Date
  gaMonthStart: string
  gaMonthEnd: string
} {
  const [yearStr, monthStr] = monthKey.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()

  const paddedMonth = String(month).padStart(2, '0')
  const paddedLastDay = String(lastDay).padStart(2, '0')

  const gaMonthStart = `${year}-${paddedMonth}-01`
  const gaMonthEnd = `${year}-${paddedMonth}-${paddedLastDay}`

  const monthStart = new Date(`${gaMonthStart}T00:00:00.000${MEXICO_OFFSET}`)
  const monthEnd = new Date(`${gaMonthEnd}T23:59:59.999${MEXICO_OFFSET}`)

  return { monthStart, monthEnd, gaMonthStart, gaMonthEnd }
}

function addMonths(monthKey: string, delta: number): string {
  const [yearStr, monthStr] = monthKey.split('-')
  const total = Number(yearStr) * 12 + (Number(monthStr) - 1) + delta
  const nextYear = Math.floor(total / 12)
  const nextMonth = (total % 12) + 1
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`
}

function enumerateMonthsDesc(startMonth: string, endMonth: string): string[] {
  const months: string[] = []
  let cursor = endMonth
  let guard = 0
  while (cursor >= startMonth && guard < 120) {
    months.push(cursor)
    cursor = addMonths(cursor, -1)
    guard += 1
  }
  return months
}

function createAnalyticsClient(): BetaAnalyticsDataClient {
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n')

  return new BetaAnalyticsDataClient({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: privateKey,
    },
  })
}

const TRACKED_EVENTS = [
  'social_lead',
  'alia_click_donate',
  'alia_click_whatsapp',
  'alia_click_website',
  'alia_click_email',
  'alia_click_phone',
  'alia_click_maps',
  'alia_click_social',
  'alia_share_org',
  'alia_view_profile',
  'alia_suggest_org',
  'search',
]

const EMPTY_BREAKDOWN: Ga4EventBreakdown = {
  whatsapp: 0,
  donate: 0,
  website: 0,
  emailPhone: 0,
  maps: 0,
  social: 0,
  share: 0,
  suggest: 0,
  search: 0,
  profileViews: 0,
  legacySocialLead: 0,
}

function isMissingSnapshotTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const code = (error as { code?: string }).code
  const message = error instanceof Error ? error.message : String(error)
  return code === 'P2021' || code === '42P01' || message.includes('MonthlyAnalyticsSnapshot')
}

function parseBreakdown(raw: unknown): Ga4EventBreakdown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...EMPTY_BREAKDOWN }
  const obj = raw as Record<string, unknown>
  const num = (key: keyof Ga4EventBreakdown) =>
    typeof obj[key] === 'number' && Number.isFinite(obj[key]) ? obj[key] : 0

  return {
    whatsapp: num('whatsapp'),
    donate: num('donate'),
    website: num('website'),
    emailPhone: num('emailPhone'),
    maps: num('maps'),
    social: num('social'),
    share: num('share'),
    suggest: num('suggest'),
    search: num('search'),
    profileViews: num('profileViews'),
    legacySocialLead: num('legacySocialLead'),
  }
}

function parseTopOrgs(raw: unknown): Ga4TopOrg[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      path: typeof item.path === 'string' ? item.path : '',
      title: typeof item.title === 'string' ? item.title : '',
      views: typeof item.views === 'number' && Number.isFinite(item.views) ? item.views : 0,
      slug: typeof item.slug === 'string' ? item.slug : '',
    }))
    .filter((item) => Boolean(item.slug))
}

function parseTopDonationOrgs(raw: unknown): DbDonationOrg[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : '',
      name: typeof item.name === 'string' ? item.name : 'Organización',
      slug: typeof item.slug === 'string' ? item.slug : null,
      clicks: typeof item.clicks === 'number' && Number.isFinite(item.clicks) ? item.clicks : 0,
    }))
    .filter((item) => Boolean(item.id))
}

interface RawGa4Report extends Ga4Report {
  rawTopOrgs: Ga4TopOrg[]
}

async function fetchGa4ReportRaw(
  propertyId: string,
  month: string,
  startDate: string,
  endDate: string
): Promise<RawGa4Report> {
  const client = createAnalyticsClient()
  const property = `properties/${propertyId}`
  const dateRange = { startDate, endDate }

  const [overviewRes, eventsRes, topOrgsRes] = await Promise.all([
    client.runReport({
      property,
      dateRanges: [dateRange],
      metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }, { name: 'sessions' }],
      dimensionFilter: {
        notExpression: {
          filter: {
            fieldName: 'pagePath',
            stringFilter: {
              matchType: 'BEGINS_WITH',
              value: '/admin',
            },
          },
        },
      },
    }),
    client.runReport({
      property,
      dateRanges: [dateRange],
      dimensions: [{ name: 'eventName' }],
      metrics: [{ name: 'eventCount' }],
      dimensionFilter: {
        filter: {
          fieldName: 'eventName',
          inListFilter: {
            values: TRACKED_EVENTS,
          },
        },
      },
    }),
    client.runReport({
      property,
      dateRanges: [dateRange],
      dimensions: [{ name: 'pagePath' }, { name: 'pageTitle' }],
      metrics: [{ name: 'screenPageViews' }],
      dimensionFilter: {
        filter: {
          fieldName: 'pagePath',
          stringFilter: {
            matchType: 'BEGINS_WITH',
            value: '/directory/',
          },
        },
      },
      orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
      limit: '50',
    }),
  ])

  const overviewRow = overviewRes[0]?.rows?.[0]
  const activeUsers = parseInt(overviewRow?.metricValues?.[0]?.value ?? '0', 10)
  const pageViews = parseInt(overviewRow?.metricValues?.[1]?.value ?? '0', 10)
  const sessions = parseInt(overviewRow?.metricValues?.[2]?.value ?? '0', 10)

  const counts = new Map<string, number>()
  for (const row of eventsRes[0]?.rows ?? []) {
    const eventName = row.dimensionValues?.[0]?.value
    const count = parseInt(row.metricValues?.[0]?.value ?? '0', 10)
    if (eventName) {
      counts.set(eventName, (counts.get(eventName) ?? 0) + count)
    }
  }

  const breakdown: Ga4EventBreakdown = {
    whatsapp: counts.get('alia_click_whatsapp') ?? 0,
    donate: counts.get('alia_click_donate') ?? 0,
    website: counts.get('alia_click_website') ?? 0,
    emailPhone: (counts.get('alia_click_email') ?? 0) + (counts.get('alia_click_phone') ?? 0),
    maps: counts.get('alia_click_maps') ?? 0,
    social: counts.get('alia_click_social') ?? 0,
    share: counts.get('alia_share_org') ?? 0,
    suggest: counts.get('alia_suggest_org') ?? 0,
    search: counts.get('search') ?? 0,
    profileViews: counts.get('alia_view_profile') ?? 0,
    legacySocialLead: counts.get('social_lead') ?? 0,
  }

  const directConversions =
    breakdown.whatsapp +
    breakdown.donate +
    breakdown.website +
    breakdown.emailPhone +
    breakdown.maps +
    breakdown.social

  const socialLeads = directConversions > 0 ? directConversions : breakdown.legacySocialLead

  const topOrgMap = new Map<string, Ga4TopOrg>()
  for (const row of topOrgsRes[0]?.rows ?? []) {
    const rawPath = row.dimensionValues?.[0]?.value ?? ''
    const rawTitle = row.dimensionValues?.[1]?.value ?? ''
    const views = parseInt(row.metricValues?.[0]?.value ?? '0', 10)
    if (!rawPath || rawPath.includes('?')) continue

    const slug = rawPath.replace(/^\/directory\//, '').replace(/\/$/, '')
    if (!slug || slug.includes('/')) continue

    const cleanTitle = rawTitle.split(' | ')[0].trim() || slug
    const existing = topOrgMap.get(slug)
    if (existing) {
      existing.views += views
    } else {
      topOrgMap.set(slug, {
        path: `/directory/${slug}`,
        title: cleanTitle,
        views,
        slug,
      })
    }
  }

  const rawTopOrgs = Array.from(topOrgMap.values()).sort((a, b) => b.views - a.views)

  return {
    month,
    activeUsers,
    pageViews,
    sessions,
    socialLeads,
    breakdown,
    topOrgs: rawTopOrgs.slice(0, 10),
    rawTopOrgs,
    fetchedAt: new Date().toISOString(),
  }
}

const getCachedGa4Report = unstable_cache(fetchGa4ReportRaw, ['admin-ga4-report'], {
  revalidate: 3600,
  tags: ['admin-ga4-report'],
})

async function reconcileTopOrgsWithPrisma(candidates: Ga4TopOrg[]): Promise<Ga4TopOrg[]> {
  if (candidates.length === 0) return []

  const slugs = Array.from(new Set(candidates.map((item) => item.slug)))
  const validOrgs = await prisma.organization.findMany({
    where: {
      slug: { in: slugs },
      status: 'PUBLISHED',
    },
    select: { slug: true, name: true },
  })

  const orgNameBySlug = new Map(validOrgs.map((org) => [org.slug, org.name]))

  return candidates
    .filter((item) => orgNameBySlug.has(item.slug))
    .map((item) => ({
      ...item,
      path: `/directory/${item.slug}`,
      title: orgNameBySlug.get(item.slug) ?? item.title,
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10)
}

async function fetchDbTelemetry(periodStart: Date, periodEnd: Date): Promise<DbTelemetry> {
  const dateFilter = { gte: periodStart, lte: periodEnd }

  const [donationClicksInRange, groupedDonations, recentRows] = await Promise.all([
    prisma.auditLog.count({
      where: { action: 'DONATION_CLICK', createdAt: dateFilter },
    }),
    prisma.auditLog.groupBy({
      by: ['entityId'],
      where: { action: 'DONATION_CLICK', createdAt: dateFilter },
      _count: { entityId: true },
      orderBy: { _count: { entityId: 'desc' } },
      take: 10,
    }),
    prisma.auditLog.findMany({
      where: {
        createdAt: dateFilter,
        action: { not: ANALYTICS_RESET_ACTION },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: {
        id: true,
        action: true,
        entityId: true,
        details: true,
        createdAt: true,
      },
    }),
  ])

  const orgIds = Array.from(
    new Set([
      ...groupedDonations.map((row) => row.entityId),
      ...recentRows.map((row) => row.entityId),
    ])
  ).filter(Boolean)

  const orgs = orgIds.length
    ? await prisma.organization.findMany({
        where: { id: { in: orgIds } },
        select: { id: true, name: true, slug: true },
      })
    : []

  const orgMap = new Map(orgs.map((org) => [org.id, org]))

  const topDonationOrgs: DbDonationOrg[] = groupedDonations.map((row) => {
    const org = orgMap.get(row.entityId)
    return {
      id: row.entityId,
      name: org?.name ?? 'Organización eliminada',
      slug: org?.slug ?? null,
      clicks: row._count.entityId,
    }
  })

  const recentLogs: DbRecentAuditEntry[] = recentRows.map((row) => {
    const org = orgMap.get(row.entityId)
    const detailsObj =
      row.details && typeof row.details === 'object' && !Array.isArray(row.details)
        ? (row.details as Record<string, unknown>)
        : null
    const detailName = typeof detailsObj?.name === 'string' ? detailsObj.name : null

    return {
      id: row.id,
      action: row.action,
      entityId: row.entityId,
      entityLabel: org?.name ?? detailName ?? row.entityId,
      entitySlug: org?.slug ?? null,
      createdAt: row.createdAt.toISOString(),
    }
  })

  return {
    donationClicksInRange,
    topDonationOrgs,
    recentLogs,
  }
}

async function fetchRecentLogsOnly(
  periodStart: Date,
  periodEnd: Date
): Promise<DbRecentAuditEntry[]> {
  const recentRows = await prisma.auditLog.findMany({
    where: {
      createdAt: { gte: periodStart, lte: periodEnd },
      action: { not: ANALYTICS_RESET_ACTION },
    },
    orderBy: { createdAt: 'desc' },
    take: 8,
    select: {
      id: true,
      action: true,
      entityId: true,
      details: true,
      createdAt: true,
    },
  })

  const orgIds = Array.from(new Set(recentRows.map((row) => row.entityId))).filter(Boolean)
  const orgs = orgIds.length
    ? await prisma.organization.findMany({
        where: { id: { in: orgIds } },
        select: { id: true, name: true, slug: true },
      })
    : []
  const orgMap = new Map(orgs.map((org) => [org.id, org]))

  return recentRows.map((row) => {
    const org = orgMap.get(row.entityId)
    const detailsObj =
      row.details && typeof row.details === 'object' && !Array.isArray(row.details)
        ? (row.details as Record<string, unknown>)
        : null
    const detailName = typeof detailsObj?.name === 'string' ? detailsObj.name : null

    return {
      id: row.id,
      action: row.action,
      entityId: row.entityId,
      entityLabel: org?.name ?? detailName ?? row.entityId,
      entitySlug: org?.slug ?? null,
      createdAt: row.createdAt.toISOString(),
    }
  })
}

export async function getLatestAnalyticsBaseline(): Promise<Date | null> {
  const latestReset = await prisma.auditLog.findFirst({
    where: { action: ANALYTICS_RESET_ACTION },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  })
  return latestReset?.createdAt ?? null
}

function getMissingGa4Vars(): string[] {
  const missing: string[] = []
  if (!process.env.GA4_PROPERTY_ID) missing.push('GA4_PROPERTY_ID')
  if (!process.env.GOOGLE_CLIENT_EMAIL) missing.push('GOOGLE_CLIENT_EMAIL')
  if (!process.env.GOOGLE_PRIVATE_KEY) missing.push('GOOGLE_PRIVATE_KEY')
  return missing
}

async function listSavedSnapshotMonths(): Promise<Set<string>> {
  try {
    const rows = await prisma.monthlyAnalyticsSnapshot.findMany({
      select: { month: true },
    })
    return new Set(rows.map((row) => row.month))
  } catch (error) {
    if (isMissingSnapshotTableError(error)) return new Set()
    throw error
  }
}

export async function captureMonthlySnapshot(monthKey: string): Promise<{
  capturedAt: string
  report: Ga4Report
  db: DbTelemetry
  ga4Configured: boolean
}> {
  const currentMonth = getCurrentMonthKey()
  const normalizedMonth = normalizeAnalyticsMonth(monthKey, currentMonth)
  if (normalizedMonth >= currentMonth) {
    throw new Error('Solo se pueden guardar cierres de meses ya finalizados.')
  }

  const baselineAt = await getLatestAnalyticsBaseline()
  const { monthStart, monthEnd, gaMonthEnd } = getMonthBounds(normalizedMonth)
  const effectiveStart = baselineAt && baselineAt > monthStart ? baselineAt : monthStart
  const gaStartDate = formatGaDate(effectiveStart)

  const db = await fetchDbTelemetry(effectiveStart, monthEnd)
  const missing = getMissingGa4Vars()
  const ga4Configured = missing.length === 0

  let report: Ga4Report = {
    month: normalizedMonth,
    activeUsers: 0,
    pageViews: 0,
    sessions: 0,
    socialLeads: 0,
    breakdown: { ...EMPTY_BREAKDOWN },
    topOrgs: [],
    fetchedAt: new Date().toISOString(),
  }

  if (ga4Configured) {
    const rawReport = await fetchGa4ReportRaw(
      process.env.GA4_PROPERTY_ID!,
      normalizedMonth,
      gaStartDate,
      gaMonthEnd
    )
    const topOrgs = await reconcileTopOrgsWithPrisma(rawReport.rawTopOrgs)
    report = {
      month: normalizedMonth,
      activeUsers: rawReport.activeUsers,
      pageViews: rawReport.pageViews,
      sessions: rawReport.sessions,
      socialLeads: rawReport.socialLeads,
      breakdown: rawReport.breakdown,
      topOrgs,
      fetchedAt: rawReport.fetchedAt,
    }
  }

  const now = new Date()
  try {
    const saved = await prisma.monthlyAnalyticsSnapshot.upsert({
      where: { month: normalizedMonth },
      create: {
        month: normalizedMonth,
        periodStart: effectiveStart,
        periodEnd: monthEnd,
        activeUsers: report.activeUsers,
        pageViews: report.pageViews,
        sessions: report.sessions,
        socialLeads: report.socialLeads,
        breakdown: report.breakdown as unknown as Prisma.InputJsonValue,
        topOrgs: report.topOrgs as unknown as Prisma.InputJsonValue,
        donationClicks: db.donationClicksInRange,
        topDonationOrgs: db.topDonationOrgs as unknown as Prisma.InputJsonValue,
        ga4Configured,
        capturedAt: now,
      },
      update: {
        periodStart: effectiveStart,
        periodEnd: monthEnd,
        activeUsers: report.activeUsers,
        pageViews: report.pageViews,
        sessions: report.sessions,
        socialLeads: report.socialLeads,
        breakdown: report.breakdown as unknown as Prisma.InputJsonValue,
        topOrgs: report.topOrgs as unknown as Prisma.InputJsonValue,
        donationClicks: db.donationClicksInRange,
        topDonationOrgs: db.topDonationOrgs as unknown as Prisma.InputJsonValue,
        ga4Configured,
        capturedAt: now,
      },
    })
    return {
      capturedAt: saved.capturedAt.toISOString(),
      report,
      db,
      ga4Configured,
    }
  } catch (error) {
    if (isMissingSnapshotTableError(error)) {
      console.warn('[captureMonthlySnapshot] MonthlyAnalyticsSnapshot table is not pushed yet.')
      return {
        capturedAt: now.toISOString(),
        report,
        db,
        ga4Configured,
      }
    }
    throw error
  }
}

export async function getAdminAnalytics(rawMonth?: string | null): Promise<AdminAnalyticsResult> {
  const session = await verifyAdminSession()
  if (!session.ok) {
    return {
      status: 'unauthorized',
      message: 'Debes iniciar sesión con una cuenta de administrador autorizada.',
    }
  }

  const now = new Date()
  const currentMonth = getCurrentMonthKey(now)
  const [baselineAt, savedMonths] = await Promise.all([
    getLatestAnalyticsBaseline(),
    listSavedSnapshotMonths(),
  ])

  const minMonth = baselineAt
    ? getMonthKeyFromDate(baselineAt)
    : addMonths(currentMonth, -(DEFAULT_HISTORY_MONTHS - 1))

  let selectedMonth = normalizeAnalyticsMonth(rawMonth, currentMonth)
  if (selectedMonth < minMonth) {
    selectedMonth = currentMonth
  }

  const isCurrentMonth = selectedMonth === currentMonth
  const { monthStart, monthEnd, gaMonthEnd } = getMonthBounds(selectedMonth)
  const effectiveStart = baselineAt && baselineAt > monthStart ? baselineAt : monthStart
  const effectiveEnd = isCurrentMonth ? now : monthEnd

  const buildMeta = (
    source: 'live' | 'snapshot',
    snapshotCapturedAt: string | null,
    snapshotSet: Set<string> = savedMonths
  ): AnalyticsMeta => ({
    month: selectedMonth,
    monthLabel: formatMonthLabel(selectedMonth),
    currentMonth,
    isCurrentMonth,
    availableMonths: enumerateMonthsDesc(minMonth, currentMonth).map((m) => ({
      value: m,
      label: formatMonthLabel(m),
      isCurrent: m === currentMonth,
      hasSnapshot: snapshotSet.has(m),
    })),
    baselineAt: baselineAt ? baselineAt.toISOString() : null,
    effectiveStart: effectiveStart.toISOString(),
    periodEnd: effectiveEnd.toISOString(),
    source,
    snapshotCapturedAt,
  })

  // Closed month: serve from MonthlyAnalyticsSnapshot if present, otherwise lazily capture and persist
  if (!isCurrentMonth) {
    try {
      const existing = await prisma.monthlyAnalyticsSnapshot.findUnique({
        where: { month: selectedMonth },
      })

      if (existing && existing.periodStart.getTime() >= effectiveStart.getTime() - 1000) {
        const recentLogs = await fetchRecentLogsOnly(effectiveStart, effectiveEnd)
        const report: Ga4Report = {
          month: existing.month,
          activeUsers: existing.activeUsers,
          pageViews: existing.pageViews,
          sessions: existing.sessions,
          socialLeads: existing.socialLeads,
          breakdown: parseBreakdown(existing.breakdown),
          topOrgs: parseTopOrgs(existing.topOrgs),
          fetchedAt: existing.capturedAt.toISOString(),
        }
        const db: DbTelemetry = {
          donationClicksInRange: existing.donationClicks,
          topDonationOrgs: parseTopDonationOrgs(existing.topDonationOrgs),
          recentLogs,
        }
        const meta = buildMeta('snapshot', existing.capturedAt.toISOString())

        if (!existing.ga4Configured) {
          return {
            status: 'not_configured',
            meta,
            missing: getMissingGa4Vars(),
            message:
              'Este cierre se guardó sin conexión a GA4. Puedes recalcularlo cuando GA4 esté configurado.',
            db,
          }
        }

        if (
          report.activeUsers === 0 &&
          report.pageViews === 0 &&
          report.sessions === 0 &&
          report.socialLeads === 0 &&
          report.topOrgs.length === 0
        ) {
          return {
            status: 'empty',
            meta,
            report,
            db,
            message: `Cierre de ${meta.monthLabel} guardado sin actividad registrada en GA4.`,
          }
        }

        return { status: 'ok', meta, report, db }
      }
    } catch (error) {
      if (!isMissingSnapshotTableError(error)) {
        console.error('[getAdminAnalytics] Snapshot lookup failed:', error)
      }
    }

    // Lazily capture closed month snapshot
    const missing = getMissingGa4Vars()
    if (missing.length > 0) {
      const db = await fetchDbTelemetry(effectiveStart, effectiveEnd)
      return {
        status: 'not_configured',
        meta: buildMeta('live', null),
        missing,
        message: `Faltan variables de entorno: ${missing.join(', ')}`,
        db,
      }
    }

    try {
      const captured = await captureMonthlySnapshot(selectedMonth)
      const updatedSet = new Set(savedMonths)
      updatedSet.add(selectedMonth)
      const meta = buildMeta('snapshot', captured.capturedAt, updatedSet)

      if (
        captured.report.activeUsers === 0 &&
        captured.report.pageViews === 0 &&
        captured.report.sessions === 0 &&
        captured.report.socialLeads === 0 &&
        captured.report.topOrgs.length === 0
      ) {
        return {
          status: 'empty',
          meta,
          report: captured.report,
          db: captured.db,
          message: `GA4 respondió sin datos para ${meta.monthLabel}. El cierre quedó guardado en la base de datos.`,
        }
      }

      return { status: 'ok', meta, report: captured.report, db: captured.db }
    } catch (error) {
      console.error('[getAdminAnalytics] Failed capturing closed month snapshot:', error)
      const db = await fetchDbTelemetry(effectiveStart, effectiveEnd)
      const message = (error instanceof Error ? error.message : String(error)).slice(0, 300)
      return { status: 'error', meta: buildMeta('live', null), message, db }
    }
  }

  // Current month: live query (cached GA4 + live Prisma DB)
  const db = await fetchDbTelemetry(effectiveStart, effectiveEnd)
  const meta = buildMeta('live', null)
  const missing = getMissingGa4Vars()

  if (missing.length > 0) {
    return {
      status: 'not_configured',
      meta,
      missing,
      message: `Faltan variables de entorno: ${missing.join(', ')}`,
      db,
    }
  }

  const gaStartDate = formatGaDate(effectiveStart)
  const gaEndDate = isCurrentMonth ? 'today' : gaMonthEnd

  try {
    const rawReport = await getCachedGa4Report(
      process.env.GA4_PROPERTY_ID!,
      selectedMonth,
      gaStartDate,
      gaEndDate
    )
    const topOrgs = await reconcileTopOrgsWithPrisma(rawReport.rawTopOrgs)
    const report: Ga4Report = {
      month: rawReport.month,
      activeUsers: rawReport.activeUsers,
      pageViews: rawReport.pageViews,
      sessions: rawReport.sessions,
      socialLeads: rawReport.socialLeads,
      breakdown: rawReport.breakdown,
      topOrgs,
      fetchedAt: rawReport.fetchedAt,
    }

    if (
      report.activeUsers === 0 &&
      report.pageViews === 0 &&
      report.sessions === 0 &&
      report.socialLeads === 0 &&
      report.topOrgs.length === 0
    ) {
      return {
        status: 'empty',
        meta,
        report,
        db,
        message: `GA4 aún no reporta visitas públicas en ${meta.monthLabel}. Verifica NEXT_PUBLIC_GA_ID en producción (GA4 puede tardar algunas horas en reflejar nuevos eventos).`,
      }
    }

    return { status: 'ok', meta, report, db }
  } catch (error) {
    console.error('[getAdminAnalytics] GA4 API error:', error)
    const message = (error instanceof Error ? error.message : String(error)).slice(0, 300)
    return { status: 'error', meta, message, db }
  }
}
