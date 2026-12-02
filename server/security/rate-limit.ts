import { headers } from 'next/headers'

interface RateLimitEntry {
  count: number
  resetAt: number
}

const store = new Map<string, RateLimitEntry>()

function pruneExpired(now: number) {
  if (store.size < 500) return
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) {
      store.delete(key)
    }
  }
}

export async function getClientIp(): Promise<string> {
  const headerList = await headers()
  const forwarded = headerList.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  const realIp = headerList.get('x-real-ip')?.trim()
  return realIp || 'unknown'
}

/**
 * Checks an in-memory sliding-window rate limit keyed by action and client IP.
 */
export async function checkRateLimit(
  action: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: true } | { allowed: false; retryAfterSeconds: number }> {
  const ip = await getClientIp()
  const key = `${action}:${ip}`
  const now = Date.now()

  pruneExpired(now)

  const existing = store.get(key)
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true }
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }

  existing.count += 1
  return { allowed: true }
}
