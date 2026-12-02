import { clerkMiddleware, createRouteMatcher, clerkClient } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { getAllowedAdminEmails } from '@/server/auth/require-admin'

const isProtectedRoute = createRouteMatcher(['/admin(.*)'])
const isSignInRoute = createRouteMatcher(['/admin/sign-in(.*)'])

export default clerkMiddleware(async (auth, req) => {
  // Allow sign-in page navigation (GET/HEAD) without redirecting,
  // but never skip auth checks if a Next.js Server Action POST targets /admin/sign-in.
  if (isSignInRoute(req) && !req.headers.has('next-action')) {
    return NextResponse.next()
  }

  // Only enforce admin access on /admin routes (or next-action calls hitting /admin/sign-in)
  if (isProtectedRoute(req)) {
    const { userId, sessionId, sessionClaims } = await auth()

    if (!userId) {
      if (req.headers.has('next-action')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      return NextResponse.redirect(new URL('/admin/sign-in', req.url))
    }

    const allowedEmails = getAllowedAdminEmails()
    const claimsRecord = sessionClaims as Record<string, unknown> | null
    let email =
      claimsRecord && typeof claimsRecord.email === 'string' ? claimsRecord.email : undefined

    const client = await clerkClient()
    if (!email) {
      const user = await client.users.getUser(userId)
      email = user.primaryEmailAddress?.emailAddress
    }

    const normalizedEmail = email?.trim().toLowerCase()
    if (!normalizedEmail || !allowedEmails.has(normalizedEmail)) {
      if (sessionId) {
        try {
          await client.sessions.revokeSession(sessionId)
        } catch (error) {
          console.error('Failed to revoke session:', error)
        }
      }

      if (req.headers.has('next-action')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }

      const response = NextResponse.redirect(new URL('/unauthorized', req.url))
      response.cookies.delete('__session')
      response.cookies.delete('__client_uat')
      return response
    }
  }

  // Public routes pass through without Clerk user lookups
  return NextResponse.next()
})

export const config = {
  matcher: [
    // Skip Next.js internals and static assets, run on app pages & API/action endpoints
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|mp4|webm)).*)',
    '/(api|trpc)(.*)',
  ],
}
