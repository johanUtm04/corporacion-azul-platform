// Safe placeholder contact details for staging / portfolio review (same placeholders as Figma).
// Intentionally non-routable so calls, emails or WhatsApp messages never reach the real team
// before the project is approved for production launch.
// TODO: Replace with official corporate phone/email/WhatsApp when production launch is approved.

export const CORPORATE_PHONE = '0000000000'
export const CORPORATE_PHONE_E164 = '+520000000000'
export const CORPORATE_PHONE_DISPLAY = '+52 000 000 0000'

export const CORPORATE_EMAIL = 'correo@ejemplo.com'
export const CORPORATE_WHATSAPP_PHONE = '525500000000'
export const CORPORATE_WHATSAPP_DISPLAY = '+52 000 000 0000'

// TODO: Confirm official customer service hours with marketing before production launch.
export const CORPORATE_HOURS = '9:00 am - 6:00 pm'

export const CORPORATE_SOCIALS = [
  {
    name: 'Facebook',
    href: 'https://www.facebook.com/CorporacionAzul/',
    icon: 'facebook',
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/corporacion_azul_/',
    icon: 'instagram',
  },
  {
    name: 'YouTube',
    href: 'https://www.youtube.com/@corporacionazul_',
    icon: 'youtube',
  },
] as const
