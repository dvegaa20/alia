'use server'

import prisma from '@/lib/prisma'
import { Prisma } from '@/prisma/generated/client'
import { slugify } from '@/lib/utils'
import { getPublicCategoriesQuery } from '@/server/queries/categories'
import { withAuth, revalidateOrganizationPaths } from './utils'

export async function getPublicCategories() {
  return getPublicCategoriesQuery()
}

export async function upsertAdminCategory(data: {
  name: string
  description?: string
  id?: string
}) {
  return withAuth(async () => {
    try {
      const trimmedName = data.name.trim()
      if (trimmedName.length < 2) {
        return { success: false, error: 'El nombre debe tener al menos 2 caracteres.' }
      }

      const slug = slugify(trimmedName)
      const description = data.description?.trim() || null

      let result
      if (data.id) {
        result = await prisma.category.update({
          where: { id: data.id },
          data: {
            name: trimmedName,
            slug,
            description,
          },
        })
      } else {
        result = await prisma.category.create({
          data: {
            name: trimmedName,
            slug,
            description,
          },
        })
      }

      revalidateOrganizationPaths()
      return { success: true, data: result }
    } catch (error) {
      console.error('[upsertAdminCategory] Error:', error)
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return { success: false, error: 'Ya existe una categoría con ese nombre o slug.' }
      }
      return { success: false, error: 'No se pudo guardar la categoría.' }
    }
  })
}

export async function deleteAdminCategory(id: string) {
  return withAuth(async () => {
    try {
      const result = await prisma.category.delete({
        where: { id },
      })

      revalidateOrganizationPaths()
      return { success: true, data: result }
    } catch (error) {
      console.error('[deleteAdminCategory] Error:', error)
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return { success: false, error: 'La categoría ya no existe.' }
      }
      return { success: false, error: 'No se pudo eliminar la categoría.' }
    }
  })
}
