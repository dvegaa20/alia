import prisma from '@/lib/prisma'
import { OrganizationStatus } from '@/prisma/generated/client'
import { verifyAdminSession } from '@/server/auth/require-admin'
import { buildPublishedOrgsWhere, type PublicOrgFilters } from './organizations'

export async function getAllCategoriesWithCount(
  filters?: Omit<PublicOrgFilters, 'page' | 'limit' | 'sort' | 'categorySlug'>
) {
  const filteredWhere = buildPublishedOrgsWhere(filters, { omitCategory: true })

  try {
    const [categories, globalCounts] = await Promise.all([
      prisma.category.findMany({
        include: {
          _count: {
            select: {
              organizations: {
                where: filteredWhere,
              },
            },
          },
        },
      }),
      prisma.category.findMany({
        select: {
          id: true,
          _count: {
            select: {
              organizations: {
                where: { status: OrganizationStatus.PUBLISHED },
              },
            },
          },
        },
      }),
    ])

    const publishedIds = new Set(
      globalCounts.filter((c) => c._count.organizations > 0).map((c) => c.id)
    )

    const sortedCategories = categories
      .filter((cat) => publishedIds.has(cat.id))
      .sort((a, b) => b._count.organizations - a._count.organizations)

    return { success: true as const, data: sortedCategories }
  } catch (error) {
    console.error('[getAllCategoriesWithCount] Error:', error)
    return { success: false as const, error: 'Failed to fetch all categories' }
  }
}

export async function getPublicCategoriesQuery() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
    })
    return { success: true as const, data: categories }
  } catch (error) {
    console.error('[getPublicCategoriesQuery] Error:', error)
    return { success: false as const, error: 'Failed to fetch categories' }
  }
}

export async function getAdminCategories() {
  const session = await verifyAdminSession()
  if (!session.ok) {
    return {
      success: false as const,
      error: session.reason === 'forbidden' ? 'Forbidden' : 'Unauthorized',
    }
  }

  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { organizations: true },
        },
      },
      orderBy: { name: 'asc' },
    })

    return { success: true as const, data: categories }
  } catch (error) {
    console.error('[getAdminCategories] Error:', error)
    return { success: false as const, error: 'Failed to fetch categories' }
  }
}
