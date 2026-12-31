import { test } from 'node:test'
import assert from 'node:assert/strict'
import { z } from 'zod'
import { fetchApiJson } from '../src/services/api/fetchApiJson.ts'

const url = new URL('https://api.test/products')

const schema = z.object({
  success: z.boolean(),
})

function successfulResponse() {
  return Response.json({ success: true })
}

// 1. Successful request
test('returns valid data without retrying', async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => successfulResponse()
  )

  const result = await fetchApiJson(url, schema)

  assert.deepEqual(result, { success: true })
  assert.equal(fetchMock.mock.callCount(), 1)
})

// 2. Temporary server failures
test('recovers from temporary server failures', async (t) => {
  let attempts = 0

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => {
      attempts++

      if (attempts === 1) {
        return new Response(null, { status: 502 })
      }

      if (attempts === 2) {
        return new Response(null, { status: 504 })
      }

      return successfulResponse()
    }
  )

  const result = await fetchApiJson(url, schema)

  assert.deepEqual(result, { success: true })
  assert.equal(fetchMock.mock.callCount(), 3)
})

// 3. Network failure
test('recovers from a temporary network failure', async (t) => {
  let attempts = 0

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => {
      attempts++

      if (attempts === 1) {
        throw new TypeError('Simulated network failure')
      }

      return successfulResponse()
    }
  )

  const result = await fetchApiJson(url, schema)

  assert.deepEqual(result, { success: true })
  assert.equal(fetchMock.mock.callCount(), 2)
})

// 4. Maximum retry limit
test('stops after three failed requests', async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: 503 })
  )

  await assert.rejects(
    fetchApiJson(url, schema),
    /El servicio no está disponible temporalmente/
  )

  assert.equal(fetchMock.mock.callCount(), 3)
})

// 5. Non-retryable HTTP errors
for (const status of [400, 404, 422, 429, 500]) {
  test(`does not retry HTTP ${status}`, async (t) => {
    const fetchMock = t.mock.method(
      globalThis,
      'fetch',
      async () => new Response(null, { status })
    )

    await assert.rejects(fetchApiJson(url, schema))

    assert.equal(fetchMock.mock.callCount(), 1)
  })
}

// 6. Invalid JSON
test('does not retry invalid JSON', async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('Invalid JSON')
  )

  await assert.rejects(
    fetchApiJson(url, schema),
    /respuesta no válida/
  )

  assert.equal(fetchMock.mock.callCount(), 1)
})

// 7. Invalid response structure
test('does not retry invalid response data', async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => Response.json({ success: 'invalid' })
  )

  await assert.rejects(
    fetchApiJson(url, schema),
    /respuesta no válida/
  )

  assert.equal(fetchMock.mock.callCount(), 1)
})

// 8. Cancellation before requesting
test('does not start an aborted request', async (t) => {
  const controller = new AbortController()
  controller.abort()

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => successfulResponse()
  )

  await assert.rejects(
    fetchApiJson(url, schema, controller.signal),
    { name: 'AbortError' }
  )

  assert.equal(fetchMock.mock.callCount(), 0)
})

// 9. Cancellation during retry delay
test('cancels a pending retry', async (t) => {
  const controller = new AbortController()

  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: 503 })
  )

  const request = fetchApiJson(
    url,
    schema,
    controller.signal
  )

  const rejection = assert.rejects(request, {
    name: 'AbortError',
  })

  await new Promise((resolve) => {
    setTimeout(resolve, 20)
  })

  controller.abort()

  await rejection

  assert.equal(fetchMock.mock.callCount(), 1)
})