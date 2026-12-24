const RETRY_DELAYS = [1000, 2000] as const

const RETRYABLE_STATUS_CODES = new Set([
  502,
  503,
  504,
])

function delay(
  milliseconds: number,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason)
      return
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, milliseconds)

    function onAbort() {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      reject(signal?.reason)
    }

    signal?.addEventListener('abort', onAbort, {
      once: true,
    })
  })
}

export async function fetchApiJson<T>(
  url: URL,
  schema: { parse: (data: unknown) => T },
  signal?: AbortSignal
): Promise<T> {
  let attempt = 0

  while (true) {
    signal?.throwIfAborted()

    let response: Response

    try {
      response = await fetch(url, {
        headers: {
          Accept: 'application/json',
        },
        signal: signal ?? null,
      })
    } catch {
      signal?.throwIfAborted()

      if (attempt < RETRY_DELAYS.length) {
        await delay(RETRY_DELAYS[attempt], signal)
        attempt++
        continue
      }

      throw new Error(
        'No pudimos conectar con el servidor. Inténtalo nuevamente.'
      )
    }

    signal?.throwIfAborted()

    if (
      RETRYABLE_STATUS_CODES.has(response.status) &&
      attempt < RETRY_DELAYS.length
    ) {
      void response.body?.cancel().catch(() => undefined)

      await delay(RETRY_DELAYS[attempt], signal)
      attempt++
      continue
    }

    if (response.status === 429) {
      throw new Error(
        'Demasiadas solicitudes. Inténtalo más tarde.'
      )
    }

    if (response.status >= 500) {
      throw new Error(
        'El servicio no está disponible temporalmente.'
      )
    }

    if (!response.ok) {
      throw new Error(
        'No pudimos cargar la información. Inténtalo nuevamente.'
      )
    }

    try {
      const data = await response.json()

      signal?.throwIfAborted()

      return schema.parse(data)
    } catch {
      signal?.throwIfAborted()

      throw new Error(
        'El servidor devolvió una respuesta no válida.'
      )
    }
  }
}