// WhatsApp floating button configuration.
// Official corporate WhatsApp number published on https://corporacionazul.com.mx/
// (Joinchat widget telephone: 5213316016092). International format (country code + number).

export const WHATSAPP_PHONE_NUMBER = '523316016092'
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
