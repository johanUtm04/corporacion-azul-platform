// WhatsApp floating button configuration.
// TODO: Replace the test phone number with the official corporate WhatsApp number
// before enabling in production. Use international format (country code + number).

export const WHATSAPP_PHONE_NUMBER = '525500000000'
export const WHATSAPP_MESSAGE =
  'Hola, me gustaría recibir información sobre sus productos.'

/**
 * Builds a wa.me click-to-chat URL from a phone number and pre-filled message.
 * Strips non-digit characters (spaces, +, parentheses, dashes) from the phone.
 */
export function buildWhatsAppUrl(
  phoneNumber: string,
  message: string = WHATSAPP_MESSAGE,
): string {
  const digits = phoneNumber.replace(/\D/g, '')

  if (digits.length < 7) {
    throw new Error('WhatsApp phone number must include country code and local digits')
  }

  const baseUrl = `https://wa.me/${digits}`

  if (!message.trim()) {
    return baseUrl
  }

  return `${baseUrl}?text=${encodeURIComponent(message)}`
}
