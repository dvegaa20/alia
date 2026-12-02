import prisma from '@/lib/prisma'
import { SuggestionStatus, Prisma } from '@/prisma/generated/client'
import { verifyAdminSession } from '@/server/auth/require-admin'

export async function getAdminSuggestions(filters?: {
  query?: string
  status?: string
  page?: number
  limit?: number
}) {
  const session = await verifyAdminSession()
  if (!session.ok) {
    return {
      success: false as const,
      error: session.reason === 'forbidden' ? 'Forbidden' : 'Unauthorized',
    }
  }

  const { query, status, page = 1, limit = 10 } = filters || {}
  const skip = (page - 1) * limit

  try {
    const whereClause: Prisma.SuggestionWhereInput = {}

    if (status && status !== 'ALL') {
      whereClause.status = status as SuggestionStatus
    }

    if (query) {
      whereClause.OR = [
        { orgName: { contains: query, mode: 'insensitive' } },
        { category: { contains: query, mode: 'insensitive' } },
        { location: { contains: query, mode: 'insensitive' } },
      ]
    }

    const [suggestions, total] = await Promise.all([
      prisma.suggestion.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.suggestion.count({ where: whereClause }),
    ])

    return {
      success: true as const,
      data: suggestions,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    }
  } catch (error) {
    console.error('[getAdminSuggestions] Error:', error)
    return { success: false as const, error: 'Failed to fetch suggestions' }
  }
}

export async function getPendingSuggestionsCount() {
  const session = await verifyAdminSession()
  if (!session.ok) {
    return {
      success: false as const,
      error: session.reason === 'forbidden' ? 'Forbidden' : 'Unauthorized',
    }
  }

  try {
    const count = await prisma.suggestion.count({
      where: { status: SuggestionStatus.PENDING },
    })

    return { success: true as const, data: count }
  } catch (error) {
    console.error('[getPendingSuggestionsCount] Error:', error)
    return { success: false as const, error: 'Failed to count suggestions' }
  }
}
