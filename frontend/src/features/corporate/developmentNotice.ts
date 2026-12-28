export const DEV_NOTICE_STORAGE_KEY = 'caz-dev-notice-dismissed-v1'

interface SessionStoreLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

/**
 * Returns true when the development notice should be shown for the current
 * session. Safe against unavailable or throwing storage (e.g. strict privacy).
 */
export function shouldShowDevelopmentNotice(
  store: SessionStoreLike | null | undefined,
): boolean {
  if (!store) return true

  try {
    return store.getItem(DEV_NOTICE_STORAGE_KEY) !== '1'
  } catch {
    return true
  }
}

/**
 * Records that the visitor dismissed the modal within this browser session.
 * Never throws if storage is blocked; the caller still closes the modal in state.
 */
export function markDevelopmentNoticeDismissed(
  store: SessionStoreLike | null | undefined,
): void {
  if (!store) return

  try {
    store.setItem(DEV_NOTICE_STORAGE_KEY, '1')
  } catch {
    // Intentionally ignore storage write errors.
  }
}
