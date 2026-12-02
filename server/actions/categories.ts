'use server'

import prisma from '@/lib/prisma'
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
      const slug = slugify(data.name)

      let result
      if (data.id) {
        result = await prisma.category.update({
          where: { id: data.id },
          data: {
            name: data.name,
            slug,
            description: data.description,
          },
        })
      } else {
        result = await prisma.category.create({
          data: {
            name: data.name,
            slug,
            description: data.description,
          },
        })
      }

      revalidateOrganizationPaths()
      return { success: true, data: result }
    } catch (error) {
      console.error('[upsertAdminCategory] Error:', error)
      return { success: false, error: 'Failed to upsert category' }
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
      return { success: false, error: 'Failed to delete category' }
    }
  })
}
