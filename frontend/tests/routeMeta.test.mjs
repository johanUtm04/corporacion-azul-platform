import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LEGACY_ROUTE_REDIRECTS,
  buildRedirectTarget,
  getLegacyRedirectTarget,
  getPageTitle,
  normalizeRoutePath,
} from '../src/lib/routeMeta.ts'

test('home page keeps plain Corporación Azul title', () => {
  assert.equal(getPageTitle('/'), 'Corporación Azul')
  assert.equal(getPageTitle('/').includes('|'), false)
})

test('inner pages get descriptive page title with brand suffix', () => {
  assert.equal(getPageTitle('/productos'), 'Productos | Corporación Azul')
  assert.equal(getPageTitle('/sucursales'), 'Sucursales | Corporación Azul')
  assert.equal(getPageTitle('/casos-de-exito'), 'Casos de éxito | Corporación Azul')
  assert.equal(getPageTitle('/nosotros'), 'Nosotros | Corporación Azul')
  assert.equal(getPageTitle('/contacto'), 'Contacto | Corporación Azul')
  assert.equal(getPageTitle('/marcas'), 'Marcas | Corporación Azul')
})

test('unknown routes get 404 document title', () => {
  assert.equal(getPageTitle('/ruta-inexistente'), 'Página no encontrada | Corporación Azul')
})

test('trailing slashes and uppercase normalize cleanly for titles', () => {
  assert.equal(getPageTitle('/productos/'), 'Productos | Corporación Azul')
  assert.equal(getPageTitle('/CONTACTO/'), 'Contacto | Corporación Azul')
})

test('legacy WordPress URLs redirect to new internal routes', () => {
  assert.equal(getLegacyRedirectTarget('/contacto-page'), '/contacto')
  assert.equal(getLegacyRedirectTarget('/contacto-page/'), '/contacto')
  assert.equal(getLegacyRedirectTarget('/nosotros-page/'), '/nosotros')
  assert.equal(getLegacyRedirectTarget('/productos-page'), '/productos')
  assert.equal(getLegacyRedirectTarget('/obra-negra-page/'), '/productos')
  assert.equal(getLegacyRedirectTarget('/productos_ferreteria-page'), '/productos')
  assert.equal(getLegacyRedirectTarget('/productos_instalaciones-page/'), '/productos')
})

test('modern routes do not trigger legacy redirects', () => {
  assert.equal(getLegacyRedirectTarget('/contacto'), null)
  assert.equal(getLegacyRedirectTarget('/productos'), null)
  assert.equal(getLegacyRedirectTarget('/'), null)
  assert.ok(Object.keys(LEGACY_ROUTE_REDIRECTS).length >= 6)
})

test('legacy redirect targets preserve query string when present', () => {
  assert.equal(buildRedirectTarget('/contacto', '?origen=qr'), '/contacto?origen=qr')
  assert.equal(buildRedirectTarget('/contacto', ''), '/contacto')
  assert.equal(normalizeRoutePath(''), '/')
})
