import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildWhatsAppUrl } from '../src/features/contact/whatsapp.ts'

test('builds wa.me URL with international digits and URL-encoded message', () => {
  const message = 'Hola, me gustaría recibir información.'
  const url = buildWhatsAppUrl('525500000000', message)
  const parsed = new URL(url)

  assert.equal(parsed.protocol, 'https:')
  assert.equal(parsed.host, 'wa.me')
  assert.equal(parsed.pathname, '/525500000000')
  assert.equal(parsed.searchParams.get('text'), message)
})

test('strips +, spaces, parentheses and dashes from phone numbers', () => {
  const url = buildWhatsAppUrl('+52 (443) 123-4567', '')
  assert.equal(url, 'https://wa.me/524431234567')
})

test('omits text parameter when message is empty', () => {
  assert.equal(buildWhatsAppUrl('52 55 1234 5678', '   '), 'https://wa.me/525512345678')
})

test('throws when phone number has too few digits', () => {
  assert.throws(() => buildWhatsAppUrl('123', 'Hola'), /country code and local digits/)
  assert.throws(() => buildWhatsAppUrl('', 'Hola'), /country code and local digits/)
})
