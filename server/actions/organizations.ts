'use server'

import * as z from 'zod'
import prisma from '@/lib/prisma'
import { hasOrganizationContact, orgFormSchema, type OrgFormValues } from '@/lib/schemas'
import { OrganizationStatus, Prisma } from '@/prisma/generated/client'
import {
  getAvailableCitiesQuery,
  getOrganizationByIdQuery,
  getSearchableOrgsQuery,
} from '@/server/queries/organizations'
import { checkRateLimit } from '@/server/security/rate-limit'
import { type TxClient, withAuth, revalidateOrganizationPaths } from './utils'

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
      const { locations, socialLinks, categoryIds, ...orgData } = validatedData
      const normalizedLocations = (locations || []).map((loc) => ({
        label: loc.label?.trim() || null,
        address: loc.address?.trim() || null,
        city: loc.city.trim(),
        state: loc.state.trim(),
        googleMapsUrl: loc.googleMapsUrl?.trim() || null,
        latitude: loc.latitude ?? null,
        longitude: loc.longitude ?? null,
      }))
      const normalizedOrgData = {
        ...orgData,
        address: normalizedLocations[0]?.address || orgData.address?.trim() || null,
        featured: orgData.status === OrganizationStatus.PUBLISHED ? orgData.featured : false,
        email: orgData.email ?? '',
        isTemporary: orgData.isTemporary ?? false,
        temporaryNote: orgData.isTemporary ? orgData.temporaryNote?.trim() || null : null,
        volunteering: orgData.volunteering ?? [],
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

          await tx.location.deleteMany({ where: { organizationId: id } })
          if (normalizedLocations.length > 0) {
            await tx.location.createMany({
              data: normalizedLocations.map((loc) => ({
                ...loc,
                organizationId: id,
              })),
            })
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
            locations: normalizedLocations.length > 0 ? { create: normalizedLocations } : undefined,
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
      if (error instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {}
        for (const issue of error.issues) {
          const path = issue.path.join('.')
          if (path && !fieldErrors[path]) {
            fieldErrors[path] = issue.message
          }
        }
        return {
          success: false,
          error: 'Hay campos inválidos en el formulario. Revisa los mensajes marcados.',
          fieldErrors,
        }
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return {
          success: false,
          error: 'Ya existe una organización con ese slug. Elige uno diferente.',
          fieldErrors: { slug: 'Este slug ya está en uso por otra organización' },
        }
      }
      return { success: false, error: 'No se pudo guardar la organización. Intenta de nuevo.' }
    }
  })
}

export async function toggleOrgStatus(id: string, status: OrganizationStatus) {
  return withAuth(async () => {
    try {
      const outcome = await prisma.$transaction(async (tx: TxClient) => {
        const existing = await tx.organization.findUnique({
          where: { id },
          select: {
            status: true,
            email: true,
            phone: true,
            whatsapp: true,
            website: true,
            slug: true,
            _count: { select: { socialLinks: true } },
          },
        })
        if (!existing) {
          return { ok: false as const, error: 'Organización no encontrada.' }
        }
        if (existing.status === status) {
          return { ok: false as const, error: 'La organización ya tiene ese estado.' }
        }
        if (status === OrganizationStatus.PUBLISHED && !hasOrganizationContact(existing)) {
          return {
            ok: false as const,
            error:
              'No se puede publicar sin al menos un medio de contacto (email, teléfono, WhatsApp, sitio web o red social). Edita el perfil para agregarlo.',
          }
        }

        const org = await tx.organization.update({
          where: { id },
          data: {
            status,
            ...(status !== OrganizationStatus.PUBLISHED ? { featured: false } : {}),
          },
        })

        await tx.auditLog.create({
          data: {
            action: 'UPDATE_STATUS',
            entityId: id,
            details: { previousStatus: existing.status, newStatus: status },
          },
        })

        return { ok: true as const, org }
      })

      if (!outcome.ok) {
        return { success: false, error: outcome.error }
      }

      revalidateOrganizationPaths(outcome.org.slug)
      return { success: true, data: outcome.org }
    } catch (error) {
      console.error('[toggleOrgStatus] Error:', error)
      return { success: false, error: 'No se pudo cambiar el estado de la organización.' }
    }
  })
}

export async function toggleOrgFeatured(id: string) {
  return withAuth(async () => {
    try {
      const org = await prisma.organization.findUnique({
        where: { id },
        select: { featured: true, status: true },
      })
      if (!org) {
        return { success: false, error: 'Organización no encontrada.' }
      }
      if (org.status === OrganizationStatus.ARCHIVED) {
        return { success: false, error: 'No se puede destacar una organización archivada.' }
      }
      if (org.status !== OrganizationStatus.PUBLISHED) {
        return { success: false, error: 'Solo se pueden destacar organizaciones publicadas.' }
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
      return { success: false, error: 'No se pudo actualizar el estado de destacada.' }
    }
  })
}

export async function deleteOrganization(id: string) {
  return withAuth(async () => {
    try {
      const outcome = await prisma.$transaction(async (tx: TxClient) => {
        const existing = await tx.organization.findUnique({
          where: { id },
          select: { status: true, slug: true },
        })
        if (!existing) {
          return { ok: false as const, error: 'Organización no encontrada.' }
        }
        if (existing.status === OrganizationStatus.ARCHIVED) {
          return { ok: false as const, error: 'La organización ya está archivada.' }
        }

        const org = await tx.organization.update({
          where: { id },
          data: { status: OrganizationStatus.ARCHIVED, featured: false },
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

        return { ok: true as const, org }
      })

      if (!outcome.ok) {
        return { success: false, error: outcome.error }
      }

      revalidateOrganizationPaths(outcome.org.slug)
      return { success: true, data: outcome.org }
    } catch (error) {
      console.error('[deleteOrganization] Error:', error)
      return { success: false, error: 'No se pudo archivar la organización.' }
    }
  })
}
