import prisma from '@/lib/prisma'
import { CauseType, OrganizationStatus, Prisma } from '@/prisma/generated/client'
import { verifyAdminSession } from '@/server/auth/require-admin'
import type { MapPoint, SearchableOrg } from '@/types'

export interface PublicOrgFilters {
  categorySlug?: string
  query?: string
  page?: number
  limit?: number
  featured?: boolean
  state?: string
  city?: string
  verified?: boolean
  sort?: string
  causeType?: CauseType
  isDonatariaAutorizada?: boolean
  isTemporary?: boolean
  createdAfter?: Date
}

export function buildPublishedOrgsWhere(
  filters?: Omit<PublicOrgFilters, 'page' | 'limit' | 'sort'>,
  options?: { omitCategory?: boolean }
): Prisma.OrganizationWhereInput {
  const {
    categorySlug,
    query,
    featured,
    state,
    city,
    verified,
    causeType,
    isDonatariaAutorizada,
    isTemporary,
    createdAfter,
  } = filters || {}

  const whereClause: Prisma.OrganizationWhereInput = {
    status: OrganizationStatus.PUBLISHED,
  }

  if (causeType) {
    whereClause.causeType = causeType
  }

  if (isDonatariaAutorizada !== undefined) {
    whereClause.isDonatariaAutorizada = isDonatariaAutorizada
  }

  if (isTemporary !== undefined) {
    whereClause.isTemporary = isTemporary
  }

  if (!options?.omitCategory && categorySlug) {
    whereClause.categories = {
      some: { slug: categorySlug },
    }
  }

  if (featured !== undefined) {
    whereClause.featured = featured
  }

  if (verified !== undefined) {
    whereClause.verified = verified
  }

  if (createdAfter) {
    whereClause.createdAt = { gte: createdAfter }
  }

  if (state || city) {
    whereClause.location = {}
    if (state) {
      whereClause.location.state = { contains: state, mode: 'insensitive' }
    }
    if (city) {
      whereClause.location.city = { contains: city, mode: 'insensitive' }
    }
  }

  if (query) {
    whereClause.OR = [
      { name: { contains: query, mode: 'insensitive' } },
      { shortDescription: { contains: query, mode: 'insensitive' } },
    ]
  }

  return whereClause
}

export async function getPublishedOrgs(filters?: PublicOrgFilters) {
  const { page = 1, limit = 10, sort } = filters || {}
  const skip = (page - 1) * limit
  const whereClause = buildPublishedOrgsWhere(filters)

  let orderByClause: Prisma.OrganizationOrderByWithRelationInput = { createdAt: 'desc' }
  if (sort === 'name-asc') {
    orderByClause = { name: 'asc' }
  } else if (sort === 'name-desc') {
    orderByClause = { name: 'desc' }
  } else if (sort === 'oldest') {
    orderByClause = { createdAt: 'asc' }
  }

  try {
    const [orgs, total] = await Promise.all([
      prisma.organization.findMany({
        where: whereClause,
        include: {
          location: true,
          categories: true,
        },
        skip,
        take: limit,
        orderBy: orderByClause,
      }),
      prisma.organization.count({ where: whereClause }),
    ])

    return {
      success: true as const,
      data: orgs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    }
  } catch (error) {
    console.error('[getPublishedOrgs] Error:', error)
    return { success: false as const, error: 'Failed to fetch organizations' }
  }
}

export async function getPublishedMapPoints(
  filters?: Omit<PublicOrgFilters, 'page' | 'limit' | 'sort'>
): Promise<{ success: boolean; data?: MapPoint[]; error?: string }> {
  const whereClause = buildPublishedOrgsWhere(filters)
  whereClause.location = {
    ...(whereClause.location as Prisma.LocationWhereInput | undefined),
    latitude: { not: null },
    longitude: { not: null },
  }

  try {
    const orgs = await prisma.organization.findMany({
      where: whereClause,
      select: {
        slug: true,
        name: true,
        logoUrl: true,
        verified: true,
        location: {
          select: {
            city: true,
            state: true,
            latitude: true,
            longitude: true,
          },
        },
        categories: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 300,
    })

    const mapPoints: MapPoint[] = orgs
      .filter((org) => org.location?.latitude != null && org.location?.longitude != null)
      .map((org) => ({
        slug: org.slug,
        name: org.name,
        categories: org.categories.map((c) => c.name),
        location: org.location ? `${org.location.city}, ${org.location.state}` : 'México',
        coordinates: [org.location!.longitude!, org.location!.latitude!] as [number, number],
        logoImage: org.logoUrl || '',
        verified: org.verified,
      }))

    return { success: true, data: mapPoints }
  } catch (error) {
    console.error('[getPublishedMapPoints] Error:', error)
    return { success: false, error: 'Failed to fetch map points' }
  }
}

export async function getSearchableOrgsQuery(): Promise<{
  success: boolean
  data?: SearchableOrg[]
  error?: string
}> {
  try {
    const orgs = await prisma.organization.findMany({
      where: { status: OrganizationStatus.PUBLISHED },
      include: { location: true, categories: true },
      orderBy: [{ featured: 'desc' }, { name: 'asc' }],
      take: 200,
    })

    return {
      success: true,
      data: orgs.map((org) => ({
        slug: org.slug,
        name: org.name,
        shortDescription: org.shortDescription,
        categories: org.categories.map((c) => c.name),
        location: org.location ? `${org.location.city}, ${org.location.state}` : 'México',
        verified: org.verified,
        causeType: org.causeType,
        isTemporary: org.isTemporary,
        isDonatariaAutorizada: org.isDonatariaAutorizada,
      })),
    }
  } catch (error) {
    console.error('[getSearchableOrgsQuery] Error:', error)
    return { success: false, error: 'Failed to fetch searchable organizations' }
  }
}

export async function getAvailableCitiesQuery(state: string) {
  try {
    const locations = await prisma.location.findMany({
      where: {
        state: { contains: state, mode: 'insensitive' },
        organization: {
          status: OrganizationStatus.PUBLISHED,
        },
      },
      select: {
        city: true,
      },
      distinct: ['city'],
      orderBy: {
        city: 'asc',
      },
    })

    return { success: true as const, data: locations.map((l) => l.city) }
  } catch (error) {
    console.error('[getAvailableCitiesQuery] Error:', error)
    return { success: false as const, error: 'Failed to fetch cities' }
  }
}

export async function getOrgBySlug(slug: string) {
  try {
    const org = await prisma.organization.findFirst({
      where: {
        slug,
        status: OrganizationStatus.PUBLISHED,
      },
      include: {
        location: true,
        socialLinks: true,
        categories: true,
      },
    })

    if (!org) {
      return { success: false as const, error: 'Organization not found' }
    }

    return { success: true as const, data: org }
  } catch (error) {
    console.error('[getOrgBySlug] Error:', error)
    return { success: false as const, error: 'Failed to fetch organization' }
  }
}

export async function getOrganizationByIdQuery(id: string) {
  const session = await verifyAdminSession()
  if (!session.ok) {
    return {
      success: false as const,
      error: session.reason === 'forbidden' ? 'Forbidden' : 'Unauthorized',
    }
  }

  try {
    const org = await prisma.organization.findUnique({
      where: { id },
      include: {
        location: true,
        socialLinks: true,
        categories: true,
      },
    })

    if (!org) {
      return { success: false as const, error: 'Organization not found' }
    }

    return { success: true as const, data: org }
  } catch (error) {
    console.error('[getOrganizationByIdQuery] Error:', error)
    return { success: false as const, error: 'Failed to fetch organization' }
  }
}

export async function getAdminOrganizations(filters?: {
  query?: string
  status?: OrganizationStatus
  causeType?: CauseType
  page?: number
  limit?: number
  sort?: string
  order?: 'asc' | 'desc'
}) {
  const session = await verifyAdminSession()
  if (!session.ok) {
    return {
      success: false as const,
      error: session.reason === 'forbidden' ? 'Forbidden' : 'Unauthorized',
    }
  }

  const {
    query,
    status,
    causeType,
    page = 1,
    limit = 10,
    sort = 'createdAt',
    order = 'desc',
  } = filters || {}
  const skip = (page - 1) * limit

  try {
    const whereClause: Prisma.OrganizationWhereInput = {}

    if (status) {
      whereClause.status = status
    }

    if (causeType) {
      whereClause.causeType = causeType
    }

    if (query) {
      whereClause.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { slug: { contains: query, mode: 'insensitive' } },
        { email: { contains: query, mode: 'insensitive' } },
      ]
    }

    let orderByClause: Prisma.OrganizationOrderByWithRelationInput = { createdAt: 'desc' }
    if (['createdAt', 'name', 'featured', 'updatedAt'].includes(sort)) {
      orderByClause = { [sort]: order }
    }

    const [orgs, total] = await Promise.all([
      prisma.organization.findMany({
        where: whereClause,
        include: {
          location: true,
          categories: true,
          _count: {
            select: { socialLinks: true },
          },
        },
        skip,
        take: limit,
        orderBy: orderByClause,
      }),
      prisma.organization.count({ where: whereClause }),
    ])

    return {
      success: true as const,
      data: orgs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    }
  } catch (error) {
    console.error('[getAdminOrganizations] Error:', error)
    return { success: false as const, error: 'Failed to fetch organizations' }
  }
}
