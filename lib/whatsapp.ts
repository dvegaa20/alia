/**
 * Centralized WhatsApp link utilities for Alia.
 * Normalizes Mexican 10-digit numbers (prepending country code 52) and
 * appends URL-encoded default messages in warm, natural Spanish.
 */

export function normalizeWhatsAppNumber(phone?: string | null): string | null {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')
  if (!digits) return null
  if (digits.length === 10) {
    return `52${digits}`
  }
  return digits
}

export function buildWhatsAppUrl(phone?: string | null, message?: string): string | null {
  const normalized = normalizeWhatsAppNumber(phone)
  if (!normalized) return null

  const trimmed = message?.trim()
  if (!trimmed) {
    return `https://wa.me/${normalized}`
  }

  return `https://wa.me/${normalized}?text=${encodeURIComponent(trimmed)}`
}

export function getGeneralWhatsAppMessage(orgName: string): string {
  const cleanName = orgName.trim() || 'su organización'
  return `Hola, vi a "${cleanName}" en Alia y me gustaría pedir más información sobre cómo puedo apoyar.`
}

export function getDonationWhatsAppMessage(orgName: string): string {
  const cleanName = orgName.trim() || 'su organización'
  return `Hola, vi a "${cleanName}" en Alia y me gustaría pedir más información sobre cómo realizar una donación.`
}

export function getVolunteeringWhatsAppMessage(
  orgName: string,
  programTitle?: string | null
): string {
  const cleanName = orgName.trim() || 'su organización'
  const cleanTitle = programTitle?.trim()
  return `Hola, vi a "${cleanName}" en Alia y me gustaría pedir más información sobre su voluntariado${cleanTitle ? ` (${cleanTitle})` : ''}.`
}
