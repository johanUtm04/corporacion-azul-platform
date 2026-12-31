import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  catalogSnapshotProducts,
  queryCatalogSnapshot,
  getLocalProductImage,
} from '../src/features/products/catalogSnapshot.ts'

test('snapshot holds the 24 real WP products with local WebP images', () => {
  assert.equal(catalogSnapshotProducts.length, 24)
  for (const product of catalogSnapshotProducts) {
    assert.equal(getLocalProductImage(product.slug), `/images/products/${product.slug}.webp`)
  }
})

test('queryCatalogSnapshot filters by brand, category, search and paginates', () => {
  const cruzAzul = queryCatalogSnapshot({ brandId: 2, perPage: 12 })
  assert.equal(cruzAzul.total, 4)
  assert.ok(cruzAzul.products.every((p) => p.brand === 'Cruz Azul'))

  const cementos = queryCatalogSnapshot({ categoryId: 10 })
  assert.equal(cementos.total, 2)
  assert.ok(cementos.products.every((p) => p.categories.includes('Cementos y Morteros')))

  const searched = queryCatalogSnapshot({ search: 'tinaco' })
  assert.equal(searched.total, 2)
  assert.ok(searched.products.every((p) => p.name.toLowerCase().includes('tinaco')))

  const paged = queryCatalogSnapshot({ perPage: 10, page: 2 })
  assert.equal(paged.page, 2)
  assert.equal(paged.totalPages, 3)
  assert.equal(paged.products.length, 10)
})
