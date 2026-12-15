'use server'

import { revalidatePath, updateTag } from 'next/cache'
import prisma from '@/lib/prisma'
import { withAuth } from '@/server/actions/utils'
import {
  captureMonthlySnapshot,
  getCurrentMonthKey,
  normalizeAnalyticsMonth,
} from '@/server/admin/ga4'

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

/**
 * Sets a clean production tracking baseline from "now", hiding prior months
 * and clearing pre-launch snapshots so metrics start fresh from production launch.
 */
export async function resetAdminAnalyticsBaseline() {
  return withAuth(async () => {
    const now = new Date()
    const currentMonth = getCurrentMonthKey(now)

    await prisma.auditLog.create({
      data: {
        action: 'ANALYTICS_RESET',
        entityId: 'ANALYTICS_CONFIG',
        details: {
          resetAt: now.toISOString(),
          month: currentMonth,
        },
      },
    })

    try {
      await prisma.monthlyAnalyticsSnapshot.deleteMany({
        where: { month: { lte: currentMonth } },
      })
    } catch {
      // Table may not exist yet if prisma db push hasn't been run
    }

    updateTag('admin-ga4-report')
    revalidatePath('/admin/analytics')

    return {
      success: true as const,
      data: { resetAt: now.toISOString(), month: currentMonth },
    }
  })
}

/**
 * Re-fetches GA4 + Prisma telemetry for a closed month and overwrites its saved DB snapshot.
 */
export async function recalculateMonthlyAnalytics(rawMonth: string) {
  return withAuth(async () => {
    const currentMonth = getCurrentMonthKey()
    const month = normalizeAnalyticsMonth(rawMonth, currentMonth)

    if (month >= currentMonth) {
      return {
        success: false as const,
        error: 'El mes actual se actualiza en vivo; solo se recalculan meses cerrados.',
      }
    }

    await captureMonthlySnapshot(month)
    updateTag('admin-ga4-report')
    revalidatePath('/admin/analytics')

    return { success: true as const, data: { month } }
  })
}
