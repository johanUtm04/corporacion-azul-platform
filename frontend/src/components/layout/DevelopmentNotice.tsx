import { useCallback, useEffect, useRef, useState } from 'react'
import {
  isDevelopmentNoticeEnabled,
  markDevelopmentNoticeDismissed,
  shouldShowDevelopmentNotice,
} from '../../features/corporate/developmentNotice'
import './DevelopmentNotice.css'

function getSessionStore(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export default function DevelopmentNotice() {
  const enabled = isDevelopmentNoticeEnabled(
    import.meta.env.VITE_SHOW_DEV_NOTICE,
  )
  const [open, setOpen] = useState(() =>
    shouldShowDevelopmentNotice(getSessionStore(), enabled),
  )
  const buttonRef = useRef<HTMLButtonElement>(null)

  const closeNotice = useCallback(() => {
    markDevelopmentNoticeDismissed(getSessionStore())
    setOpen(false)
  }, [])

  useEffect(() => {
    if (!open) return

    const previousActive = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    buttonRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeNotice()
      } else if (event.key === 'Tab') {
        event.preventDefault()
        buttonRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previousActive?.focus?.()
    }
  }, [open, closeNotice])

  if (!enabled) return null

  return (
    <>
      {!open && (
        <button
          type="button"
          className="dev-notice-badge"
          onClick={() => setOpen(true)}
          aria-label="Sitio en desarrollo. Mostrar información"
        >
          <span className="dev-notice-dot" aria-hidden="true" />
          <span>En desarrollo</span>
        </button>
      )}

      {open && (
        <div className="dev-notice-overlay">
          <div
            className="dev-notice-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dev-notice-title"
            aria-describedby="dev-notice-desc"
          >
            <h2 id="dev-notice-title">Sitio en desarrollo</h2>

            <p id="dev-notice-desc">
              Estás viendo la versión de pruebas (staging) de la nueva plataforma
              de Corporación Azul. Algunos textos, enlaces y datos de contacto son
              provisionales y pueden cambiar.
            </p>

            <div className="dev-notice-actions">
              <button
                ref={buttonRef}
                type="button"
                className="btn-primary dev-notice-btn"
                onClick={closeNotice}
              >
                Entendido, continuar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
