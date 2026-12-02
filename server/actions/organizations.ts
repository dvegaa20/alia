'use server'

import prisma from '@/lib/prisma'
import { orgFormSchema, type OrgFormValues } from '@/lib/schemas'
import { OrganizationStatus } from '@/prisma/generated/client'
import {
  getAvailableCitiesQuery,
  getOrganizationByIdQuery,
  getSearchableOrgsQuery,
  type SearchableOrg,
} from '@/server/queries/organizations'
import { checkRateLimit } from '@/server/security/rate-limit'
import { type TxClient, withAuth, revalidateOrganizationPaths } from './utils'

export type { SearchableOrg }

export async function trackDonationClick(organizationId: string) {
  if (!organizationId || typeof organizationId !== 'string' || organizationId.length > 64) {
    return { success: false }
  }

  try {
    const limit = await checkRateLimit('track_donation_click', 10, 60 * 1000)
    if (!limit.allowed) {
      return { success: false }
    }

    const exists = await prisma.organization.findFirst({
      where: { id: organizationId, status: OrganizationStatus.PUBLISHED },
      select: { id: true },
    })
    if (!exists) {
      return { success: false }
    }

    await prisma.auditLog.create({
      data: {
        action: 'DONATION_CLICK',
        entityId: organizationId,
        details: { timestamp: new Date().toISOString() },
      },
    })
    return { success: true }
  } catch (error) {
    console.error('[trackDonationClick] Error:', error)
    return { success: false }
  }
}

// Client-invoked read wrappers (delegate to server/queries)
export async function getSearchableOrgs() {
  return getSearchableOrgsQuery()
}

export async function getAvailableCities(state: string) {
  return getAvailableCitiesQuery(state)
}

export async function getOrganizationById(id: string) {
  return getOrganizationByIdQuery(id)
}

// ============================================================================
// PRIVATE ACTIONS (ADMIN ONLY)
// ============================================================================

export async function upsertOrganization(data: OrgFormValues, id?: string) {
  return withAuth(async () => {
    try {
      const validatedData = orgFormSchema.parse(data)
      const { location, socialLinks, categoryIds, ...orgData } = validatedData
      const normalizedOrgData = {
        ...orgData,
        email: orgData.email ?? '',
        impactTestimony: orgData.impactTestimony ?? undefined,
        officeHours: orgData.officeHours ?? undefined,
      }

      let previousSlug: string | null = null

      const result = await prisma.$transaction(async (tx: TxClient) => {
        if (id) {
          const existing = await tx.organization.findUnique({
            where: { id },
            select: { slug: true },
          })
          previousSlug = existing?.slug ?? null

          const organization = await tx.organization.update({
            where: { id },
            data: {
              ...normalizedOrgData,
              categories: {
                set: categoryIds.map((catId) => ({ id: catId })),
              },
            },
          })

          if (location) {
            await tx.location.upsert({
              where: { organizationId: id },
              create: { ...location, organizationId: id },
              update: location,
            })
          } else {
            await tx.location.deleteMany({ where: { organizationId: id } })
          }

          await tx.socialLink.deleteMany({ where: { organizationId: id } })
          if (socialLinks && socialLinks.length > 0) {
            await tx.socialLink.createMany({
              data: socialLinks.map((link) => ({
                ...link,
                organizationId: id,
              })),
            })
          }

          await tx.auditLog.create({
            data: {
              action: 'UPDATE',
              entityId: id,
              details: JSON.parse(JSON.stringify(validatedData)),
            },
          })

          return organization
        }

        const organization = await tx.organization.create({
          data: {
            ...normalizedOrgData,
            location: location ? { create: location } : undefined,
            socialLinks:
              socialLinks && socialLinks.length > 0 ? { create: socialLinks } : undefined,
            categories: {
              connect: categoryIds.map((catId) => ({ id: catId })),
            },
          },
        })

        await tx.auditLog.create({
          data: {
            action: 'CREATE',
            entityId: organization.id,
            details: JSON.parse(JSON.stringify(validatedData)),
          },
        })

        return organization
      })

      revalidateOrganizationPaths(result.slug, previousSlug)
      return { success: true, data: result }
    } catch (error) {
      console.error('[upsertOrganization] Error:', error)
      if (error instanceof Error) {
        return { success: false, error: error.message }
      }
      return { success: false, error: 'An unexpected error occurred' }
    }
  })
}

export async function toggleOrgStatus(id: string, status: OrganizationStatus) {
  return withAuth(async () => {
    try {
      const result = await prisma.$transaction(async (tx: TxClient) => {
        const org = await tx.organization.update({
          where: { id },
          data: { status },
        })

        await tx.auditLog.create({
          data: {
            action: 'UPDATE_STATUS',
            entityId: id,
            details: { newStatus: status },
          },
        })

        return org
      })

      revalidateOrganizationPaths(result.slug)
      return { success: true, data: result }
    } catch (error) {
      console.error('[toggleOrgStatus] Error:', error)
      return { success: false, error: 'Failed to toggle status' }
    }
  })
}

export async function toggleOrgFeatured(id: string) {
  return withAuth(async () => {
    try {
      const org = await prisma.organization.findUnique({
        where: { id },
        select: { featured: true },
      })
      if (!org) {
        return { success: false, error: 'Organization not found' }
      }

      const result = await prisma.$transaction(async (tx: TxClient) => {
        const updated = await tx.organization.update({
          where: { id },
          data: { featured: !org.featured },
        })

        await tx.auditLog.create({
          data: {
            action: 'TOGGLE_FEATURED',
            entityId: id,
            details: { featured: !org.featured },
          },
        })

        return updated
      })

      revalidateOrganizationPaths(result.slug)
      return { success: true, data: result }
    } catch (error) {
      console.error('[toggleOrgFeatured] Error:', error)
      return { success: false, error: 'Failed to toggle featured' }
    }
  })
}

export async function deleteOrganization(id: string) {
  return withAuth(async () => {
    try {
      const result = await prisma.$transaction(async (tx: TxClient) => {
        const existing = await tx.organization.findUnique({
          where: { id },
          select: { status: true, slug: true },
        })
        if (!existing) {
          throw new Error('Organization not found')
        }

        const org = await tx.organization.update({
          where: { id },
          data: { status: OrganizationStatus.ARCHIVED },
        })

        await tx.auditLog.create({
          data: {
            action: 'SOFT_DELETE',
            entityId: id,
            details: {
              previousStatus: existing.status,
              newStatus: OrganizationStatus.ARCHIVED,
            },
          },
        })

        return org
      })

      revalidateOrganizationPaths(result.slug)
      return { success: true, data: result }
    } catch (error) {
      console.error('[deleteOrganization] Error:', error)
      return { success: false, error: 'Failed to delete organization' }
    }
  })
}
