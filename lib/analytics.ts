/**
 * Client-side GA4 event tracking utilities for Alia.
 *
 * Uses the `gtag` instance loaded by `@next/third-parties/google`
 * exclusively in the public layout.
 */

export type SocialLeadAction =
  | 'click_donate'
  | 'click_whatsapp'
  | 'click_website'
  | 'click_email'
  | 'click_phone'
  | 'click_maps'
  | 'click_social'
  | 'share_org'
  | 'view_profile'
  | 'suggest_org'

declare global {
  interface Window {
    gtag?: (
      command: 'event',
      eventName: string,
      params?: Record<string, string | number | boolean>
    ) => void
  }
}

/**
 * Track a social engagement event in GA4.
 * Emits both a dedicated event name (`alia_<action>`) for out-of-the-box GA4 Data API
 * breakdown and `social_lead` for backwards compatibility with historical reports.
 */
export function trackSocialLead(action: SocialLeadAction, orgName: string): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return

  window.gtag('event', `alia_${action}`, {
    org_name: orgName,
  })
  window.gtag('event', 'social_lead', {
    action,
    org_name: orgName,
  })
}

/**
 * Track a directory search query using GA4's recommended `search` event.
 */
export function trackDirectorySearch(searchTerm: string): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return
  const trimmed = searchTerm.trim()
  if (!trimmed) return

  window.gtag('event', 'search', {
    search_term: trimmed,
  })
}
