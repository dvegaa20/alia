import { BetaAnalyticsDataClient } from '@google-analytics/data'
import { unstable_cache } from 'next/cache'
import prisma from '@/lib/prisma'
import { verifyAdminSession } from '@/server/auth/require-admin'

export type AnalyticsRange = '7d' | '30d' | '90d'

const RANGE_CONFIG: Record<AnalyticsRange, { gaStart: string; days: number; label: string }> = {
  '7d': { gaStart: '7daysAgo', days: 7, label: '7 días' },
  '30d': { gaStart: '30daysAgo', days: 30, label: '30 días' },
  '90d': { gaStart: '90daysAgo', days: 90, label: '90 días' },
}

export function normalizeAnalyticsRange(value?: string | null): AnalyticsRange {
  if (value === '7d' || value === '30d' || value === '90d') return value
  return '30d'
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
  range: AnalyticsRange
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

export type AdminAnalyticsResult =
  | { status: 'ok'; range: AnalyticsRange; report: Ga4Report; db: DbTelemetry }
  | { status: 'empty'; range: AnalyticsRange; report: Ga4Report; db: DbTelemetry; message: string }
  | {
      status: 'not_configured'
      range: AnalyticsRange
      message: string
      missing: string[]
      db: DbTelemetry
    }
  | { status: 'error'; range: AnalyticsRange; message: string; db: DbTelemetry }
  | { status: 'unauthorized'; message: string }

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

async function fetchGa4Report(propertyId: string, range: AnalyticsRange): Promise<Ga4Report> {
  const client = createAnalyticsClient()
  const property = `properties/${propertyId}`
  const dateRange = { startDate: RANGE_CONFIG[range].gaStart, endDate: 'today' }

  const [overviewRes, eventsRes, topOrgsRes] = await Promise.all([
    client.runReport({
      property,
      dateRanges: [dateRange],
      metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }, { name: 'sessions' }],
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
      limit: '25',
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
    const path = row.dimensionValues?.[0]?.value ?? ''
    const rawTitle = row.dimensionValues?.[1]?.value ?? ''
    const views = parseInt(row.metricValues?.[0]?.value ?? '0', 10)
    if (!path || path.includes('?')) continue

    const slug = path.replace(/^\/directory\//, '').replace(/\/$/, '')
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

  const topOrgs = Array.from(topOrgMap.values())
    .sort((a, b) => b.views - a.views)
    .slice(0, 10)

  return {
    range,
    activeUsers,
    pageViews,
    sessions,
    socialLeads,
    breakdown,
    topOrgs,
    fetchedAt: new Date().toISOString(),
  }
}

const getCachedGa4Report = unstable_cache(fetchGa4Report, ['admin-ga4-report'], {
  revalidate: 3600,
  tags: ['admin-ga4-report'],
})

async function fetchDbTelemetry(range: AnalyticsRange): Promise<DbTelemetry> {
  const since = new Date(Date.now() - RANGE_CONFIG[range].days * 24 * 60 * 60 * 1000)

  const [donationClicksInRange, groupedDonations, recentRows] = await Promise.all([
    prisma.auditLog.count({
      where: { action: 'DONATION_CLICK', createdAt: { gte: since } },
    }),
    prisma.auditLog.groupBy({
      by: ['entityId'],
      where: { action: 'DONATION_CLICK', createdAt: { gte: since } },
      _count: { entityId: true },
      orderBy: { _count: { entityId: 'desc' } },
      take: 10,
    }),
    prisma.auditLog.findMany({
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

export async function getAdminAnalytics(rawRange?: string | null): Promise<AdminAnalyticsResult> {
  const session = await verifyAdminSession()
  if (!session.ok) {
    return {
      status: 'unauthorized',
      message: 'Debes iniciar sesión con una cuenta de administrador autorizada.',
    }
  }

  const range = normalizeAnalyticsRange(rawRange)
  const db = await fetchDbTelemetry(range)

  const missing: string[] = []
  if (!process.env.GA4_PROPERTY_ID) missing.push('GA4_PROPERTY_ID')
  if (!process.env.GOOGLE_CLIENT_EMAIL) missing.push('GOOGLE_CLIENT_EMAIL')
  if (!process.env.GOOGLE_PRIVATE_KEY) missing.push('GOOGLE_PRIVATE_KEY')

  if (missing.length > 0) {
    return {
      status: 'not_configured',
      range,
      missing,
      message: `Faltan variables de entorno: ${missing.join(', ')}`,
      db,
    }
  }

  try {
    const report = await getCachedGa4Report(process.env.GA4_PROPERTY_ID!, range)

    if (
      report.activeUsers === 0 &&
      report.pageViews === 0 &&
      report.sessions === 0 &&
      report.socialLeads === 0 &&
      report.topOrgs.length === 0
    ) {
      return {
        status: 'empty',
        range,
        report,
        db,
        message: `GA4 respondió sin datos en los últimos ${RANGE_CONFIG[range].label}. Verifica el ID de propiedad y que NEXT_PUBLIC_GA_ID esté registrando visitas públicas.`,
      }
    }

    return { status: 'ok', range, report, db }
  } catch (error) {
    console.error('[getAdminAnalytics] GA4 API error:', error)
    const message = (error instanceof Error ? error.message : String(error)).slice(0, 300)
    return { status: 'error', range, message, db }
  }
}
