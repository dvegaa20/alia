const OPTIMIZABLE_HOST_SUFFIXES = [
  'images.unsplash.com',
  'plus.unsplash.com',
  '.supabase.co',
  'res.cloudinary.com',
  'i.imgur.com',
  'lh3.googleusercontent.com',
  'img.clerk.com',
]

const DRIVE_FILE_PATH_RE = /\/file\/d\/([a-zA-Z0-9_-]+)/
const DRIVE_ID_QUERY_RE = /[?&]id=([a-zA-Z0-9_-]+)/

/**
 * Extracts a Google Drive file ID from common share/view/uc/open/thumbnail URLs.
 */
export function extractGoogleDriveFileId(url: string): string | null {
  try {
    const parsed = new URL(url)
    const hostname = parsed.hostname.toLowerCase()
    if (hostname !== 'drive.google.com' && hostname !== 'docs.google.com') {
      return null
    }

    const pathMatch = parsed.pathname.match(DRIVE_FILE_PATH_RE)
    if (pathMatch?.[1]) return pathMatch[1]

    const idParam = parsed.searchParams.get('id')
    if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) return idParam

    const queryMatch = parsed.search.match(DRIVE_ID_QUERY_RE)
    if (queryMatch?.[1]) return queryMatch[1]

    return null
  } catch {
    return null
  }
}

/**
 * Converts Google Drive sharing URLs into direct embeddable image URLs
 * served by `lh3.googleusercontent.com` (public files with "Anyone with the link").
 * Leaves all other URLs untouched.
 */
export function normalizeImageUrl(src: string): string {
  const trimmed = src.trim()
  if (!trimmed) return ''

  const driveId = extractGoogleDriveFileId(trimmed)
  if (driveId) {
    return `https://lh3.googleusercontent.com/d/${driveId}`
  }

  return trimmed
}

/**
 * Returns true if Next.js Image Optimization can safely handle the source URL
 * (local assets or explicitly allowlisted CDN hosts). Arbitrary external NGO URLs
 * return false so components can pass `unoptimized` without triggering SSRF or runtime errors.
 */
export function isOptimizableImageSrc(src: string | null | undefined): boolean {
  if (!src) return false
  const normalized = normalizeImageUrl(src)
  if (normalized.startsWith('/')) return true

  try {
    const parsed = new URL(normalized)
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
