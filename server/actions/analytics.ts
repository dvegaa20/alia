'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { withAuth } from '@/server/actions/utils'

/**
 * Forces a refresh of the cached GA4 Analytics report and admin analytics view.
 */
export async function refreshAdminAnalytics() {
  return withAuth(async () => {
    updateTag('admin-ga4-report')
    revalidatePath('/admin/analytics')
    return { success: true as const }
  })
}
