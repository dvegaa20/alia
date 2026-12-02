const OPTIMIZABLE_HOST_SUFFIXES = [
  'images.unsplash.com',
  'plus.unsplash.com',
  '.supabase.co',
  'res.cloudinary.com',
  'i.imgur.com',
  'lh3.googleusercontent.com',
  'img.clerk.com',
]

/**
 * Returns true if Next.js Image Optimization can safely handle the source URL
 * (local assets or explicitly allowlisted CDN hosts). Arbitrary external NGO URLs
 * return false so components can pass `unoptimized` without triggering SSRF or runtime errors.
 */
export function isOptimizableImageSrc(src: string | null | undefined): boolean {
  if (!src) return false
  if (src.startsWith('/')) return true

  try {
    const parsed = new URL(src)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false
    }
    const hostname = parsed.hostname.toLowerCase()
    return OPTIMIZABLE_HOST_SUFFIXES.some((allowed) =>
      allowed.startsWith('.') ? hostname.endsWith(allowed) : hostname === allowed
    )
  } catch {
    return false
  }
}
