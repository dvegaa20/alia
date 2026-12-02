import { clerkClient, WebhookEvent } from '@clerk/nextjs/server'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { Webhook } from 'svix'
import { getAllowedAdminEmails } from '@/server/auth/require-admin'

const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET

export async function POST(req: Request) {
  if (!WEBHOOK_SECRET) {
    console.error('CLERK_WEBHOOK_SECRET is not set')
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 })
  }

  const headerPayload = await headers()
  const svix_id = headerPayload.get('svix-id')
  const svix_timestamp = headerPayload.get('svix-timestamp')
  const svix_signature = headerPayload.get('svix-signature')

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return NextResponse.json({ error: 'Missing svix headers' }, { status: 400 })
  }

  // Read raw request text so Svix signature verification matches exact payload bytes
  const body = await req.text()

  const wh = new Webhook(WEBHOOK_SECRET)
  let evt: WebhookEvent

  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as WebhookEvent
  } catch (err) {
    console.error('Error verifying webhook:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  if (evt.type === 'user.created' || evt.type === 'user.updated') {
    const { id, email_addresses, primary_email_address_id } = evt.data
    const primaryEmail = email_addresses.find((e) => e.id === primary_email_address_id)
    const normalizedEmail = primaryEmail?.email_address?.trim().toLowerCase()
    const allowedEmails = getAllowedAdminEmails()

    if (!normalizedEmail || !allowedEmails.has(normalizedEmail)) {
      console.log(`Email ${normalizedEmail ?? 'missing'} not in allowlist, deleting user ${id}...`)

      try {
        const client = await clerkClient()
        await client.users.deleteUser(id)
        console.log(`User ${id} deleted successfully`)
      } catch (error) {
        console.error('Error deleting unauthorized user:', error)
        return NextResponse.json({ error: 'Failed to delete unauthorized user' }, { status: 500 })
      }

      return NextResponse.json({ message: 'User not allowed, deleted' })
    }
  }

  return NextResponse.json({ message: 'Webhook processed' })
}
