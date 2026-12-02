import { auth, clerkClient } from '@clerk/nextjs/server'

/**
 * Normalizes and returns the set of allowed admin email addresses from ALLOWED_EMAILS.
 */
export function getAllowedAdminEmails(): Set<string> {
  return new Set(
    (process.env.ALLOWED_EMAILS ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  )
}

export type AdminSessionResult =
  | { ok: true; userId: string; email: string }
  | { ok: false; reason: 'unauthenticated' }
  | { ok: false; reason: 'forbidden'; userId: string; sessionId: string | null }

/**
 * Verifies both Clerk authentication and membership in the ALLOWED_EMAILS allowlist.
 * Reads the email from custom session claims when available and falls back to Clerk user lookup.
 */
export async function verifyAdminSession(): Promise<AdminSessionResult> {
  const { userId, sessionId, sessionClaims } = await auth()

  if (!userId) {
    return { ok: false, reason: 'unauthenticated' }
  }

  const allowedEmails = getAllowedAdminEmails()
  let rawEmail: string | undefined

  const claimsRecord = sessionClaims as Record<string, unknown> | null
  if (claimsRecord && typeof claimsRecord.email === 'string') {
    rawEmail = claimsRecord.email
  }

  if (!rawEmail) {
    try {
      const client = await clerkClient()
      const user = await client.users.getUser(userId)
      rawEmail = user.primaryEmailAddress?.emailAddress
    } catch (error) {
      console.error('[verifyAdminSession] Failed to fetch Clerk user:', error)
      return { ok: false, reason: 'forbidden', userId, sessionId }
    }
  }

  const normalizedEmail = rawEmail?.trim().toLowerCase()
  if (!normalizedEmail || !allowedEmails.has(normalizedEmail)) {
    return { ok: false, reason: 'forbidden', userId, sessionId }
  }

  return { ok: true, userId, email: normalizedEmail }
}
