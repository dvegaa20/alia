import { revalidatePath, updateTag } from 'next/cache'
import prisma from '@/lib/prisma'
import { verifyAdminSession } from '@/server/auth/require-admin'

/**
 * Reusable type for Prisma transactions, useful for passing the transactional client to helper functions.
 */
export type TxClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

/**
 * A wrapper for admin server actions that require authentication and email allowlist membership.
 *
 * @param action The server action to execute if authorized.
 * @returns The result of the action, or an error object if unauthenticated or forbidden.
 */
export async function withAuth<T>(
  action: (userId: string) => Promise<T>
): Promise<T | { success: false; error: string; data?: never; meta?: never }> {
  const session = await verifyAdminSession()

  if (!session.ok) {
    return {
      success: false,
      error:
        session.reason === 'forbidden'
          ? 'No tienes permisos para realizar esta acción.'
          : 'Tu sesión expiró. Inicia sesión de nuevo.',
    }
  }

  return action(session.userId)
}

/**
 * Revalidates all public & admin caches affected by organization or category mutations.
 */
export function revalidateOrganizationPaths(slug?: string | null, previousSlug?: string | null) {
  updateTag('public-impact-stats')
  revalidatePath('/')
  revalidatePath('/impact')
  revalidatePath('/directory')
  revalidatePath('/admin')
  revalidatePath('/admin/categories')
  if (slug) {
    revalidatePath(`/directory/${slug}`)
  }
  if (previousSlug && previousSlug !== slug) {
    revalidatePath(`/directory/${previousSlug}`)
  }
}

/**
 * Revalidates admin suggestion routes and the layout badge count.
 */
export function revalidateSuggestionPaths() {
  revalidatePath('/admin', 'layout')
  revalidatePath('/admin')
  revalidatePath('/admin/suggestions')
}
