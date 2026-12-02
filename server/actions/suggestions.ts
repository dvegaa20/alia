'use server'

import prisma from '@/lib/prisma'
import { suggestionSchema, type SuggestionValues } from '@/lib/schemas'
import { OrganizationStatus, SuggestionStatus } from '@/prisma/generated/client'
import { slugify } from '@/lib/utils'
import { checkRateLimit } from '@/server/security/rate-limit'
import {
  type TxClient,
  withAuth,
  revalidateOrganizationPaths,
  revalidateSuggestionPaths,
} from './utils'

/**
 * PUBLIC: Submit a suggestion from an anonymous user.
 * No auth required; protected by Zod validation, honeypot, rate-limit, and 24h duplicate check.
 */
export async function submitSuggestion(data: SuggestionValues) {
  try {
    const validated = suggestionSchema.parse(data)

    if (validated.website_hp && validated.website_hp.length > 0) {
      return { success: true }
    }

    const limit = await checkRateLimit('submit_suggestion', 5, 10 * 60 * 1000)
    if (!limit.allowed) {
      return {
        success: false,
        error: `Has enviado demasiadas sugerencias. Intenta de nuevo en ${limit.retryAfterSeconds}s.`,
      }
    }

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const duplicate = await prisma.suggestion.findFirst({
      where: {
        url: validated.url,
        status: SuggestionStatus.PENDING,
        createdAt: { gte: twentyFourHoursAgo },
      },
      select: { id: true },
    })

    if (duplicate) {
      return {
        success: false,
        error: 'Esta organización ya fue sugerida recientemente y está pendiente de revisión.',
      }
    }

    const { website_hp, ...suggestionData } = validated
    void website_hp

    const suggestion = await prisma.suggestion.create({
      data: suggestionData,
    })

    revalidateSuggestionPaths()
    return { success: true, data: suggestion }
  } catch (error) {
    console.error('[submitSuggestion] Error:', error)
    if (error instanceof Error) {
      return { success: false, error: error.message }
    }
    return { success: false, error: 'No se pudo enviar la sugerencia.' }
  }
}

/**
 * ADMIN: Approve a suggestion.
 * Creates a new Organization in DRAFT status with the suggestion data,
 * creates the category if it doesn't exist, and marks the suggestion as APPROVED.
 */
export async function approveSuggestion(id: string, adminNotes?: string) {
  return withAuth(async () => {
    try {
      const suggestion = await prisma.suggestion.findUnique({ where: { id } })
      if (!suggestion) {
        return { success: false, error: 'Suggestion not found' }
      }

      if (suggestion.status !== SuggestionStatus.PENDING) {
        return { success: false, error: 'Suggestion already reviewed' }
      }

      const result = await prisma.$transaction(async (tx: TxClient) => {
        const categorySlug = slugify(suggestion.category)
        let category = await tx.category.findUnique({ where: { slug: categorySlug } })
        if (!category) {
          category = await tx.category.create({
            data: {
              name: suggestion.category,
              slug: categorySlug,
            },
          })
        }

        const orgSlug = slugify(suggestion.orgName)
        let finalSlug = orgSlug
        const existingOrg = await tx.organization.findUnique({ where: { slug: orgSlug } })
        if (existingOrg) {
          finalSlug = `${orgSlug}-${Date.now().toString(36)}`
        }

        const organization = await tx.organization.create({
          data: {
            name: suggestion.orgName,
            slug: finalSlug,
            shortDescription: suggestion.description.substring(0, 160),
            fullDescription: suggestion.description,
            status: OrganizationStatus.DRAFT,
            email: '',
            website: suggestion.url,
            location: suggestion.location
              ? {
                  create: {
                    state: suggestion.location,
                    city: 'Por definir',
                  },
                }
              : undefined,
            categories: {
              connect: [{ id: category.id }],
            },
          },
        })

        await tx.suggestion.update({
          where: { id },
          data: {
            status: SuggestionStatus.APPROVED,
            adminNotes: adminNotes || null,
            reviewedAt: new Date(),
          },
        })

        await tx.auditLog.create({
          data: {
            action: 'SUGGESTION_APPROVED',
            entityId: organization.id,
            details: {
              suggestionId: id,
              organizationId: organization.id,
              categoryId: category.id,
            },
          },
        })

        return organization
      })

      revalidateSuggestionPaths()
      revalidateOrganizationPaths(result.slug)
      return { success: true, data: result }
    } catch (error) {
      console.error('[approveSuggestion] Error:', error)
      if (error instanceof Error) {
        return { success: false, error: error.message }
      }
      return { success: false, error: 'Failed to approve suggestion' }
    }
  })
}

/**
 * ADMIN: Reject a suggestion.
 */
export async function rejectSuggestion(id: string, adminNotes?: string) {
  return withAuth(async () => {
    try {
      const suggestion = await prisma.suggestion.findUnique({ where: { id } })
      if (!suggestion) {
        return { success: false, error: 'Suggestion not found' }
      }

      if (suggestion.status !== SuggestionStatus.PENDING) {
        return { success: false, error: 'Suggestion already reviewed' }
      }

      await prisma.$transaction(async (tx: TxClient) => {
        await tx.suggestion.update({
          where: { id },
          data: {
            status: SuggestionStatus.REJECTED,
            adminNotes: adminNotes || null,
            reviewedAt: new Date(),
          },
        })

        await tx.auditLog.create({
          data: {
            action: 'SUGGESTION_REJECTED',
            entityId: id,
            details: { suggestionId: id, reason: adminNotes },
          },
        })
      })

      revalidateSuggestionPaths()
      return { success: true }
    } catch (error) {
      console.error('[rejectSuggestion] Error:', error)
      return { success: false, error: 'Failed to reject suggestion' }
    }
  })
}
