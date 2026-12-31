import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { CORPORATE_EMAIL } from '../../lib/contactInfo'
import { PrivacyNoticeContext } from './privacyNotice'
import './PrivacyNoticeModal.css'

export default function PrivacyNoticeProvider({
  children,
}: {
  children: ReactNode
}) {
  const [isOpen, setIsOpen] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const lastActiveElement = useRef<HTMLElement | null>(null)

  const openPrivacyNotice = useCallback(() => {
    lastActiveElement.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    setIsOpen(true)
  }, [])

  const closePrivacyNotice = useCallback(() => {
    setIsOpen(false)
  }, [])

  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closePrivacyNotice()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      lastActiveElement.current?.focus()
    }
  }, [isOpen, closePrivacyNotice])

  return (
    <PrivacyNoticeContext.Provider value={{ openPrivacyNotice }}>
      {children}

      {isOpen && (
        <div
          className="privacy-modal-backdrop"
          onClick={closePrivacyNotice}
        >
          <div
            className="privacy-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="privacy-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="privacy-modal-header">
              <h2 id="privacy-modal-title">
                Aviso de Privacidad
              </h2>
              <button
                ref={closeButtonRef}
                type="button"
                className="privacy-modal-close"
                aria-label="Cerrar aviso de privacidad"
                onClick={closePrivacyNotice}
              >
                ×
              </button>
            </div>

            <div className="privacy-modal-body">
              {/* TODO: Validate final legal text with the corporate legal team before production. */}
              <p>
                <strong>Corporación Azul</strong>, con domicilio en
                México, es responsable del tratamiento de los datos
                personales que nos proporciones, conforme a la Ley
                Federal de Protección de Datos Personales en Posesión
                de los Particulares.
              </p>

              <h3>Finalidades del tratamiento</h3>
              <p>
                Los datos que compartes a través de nuestro formulario
                de contacto (nombre, correo electrónico, teléfono,
                estado y mensaje) se utilizan para atender tus
                solicitudes de información, cotización de materiales,
                ubicación de sucursales y seguimiento comercial.
              </p>

              <h3>Derechos ARCO</h3>
              <p>
                Puedes solicitar el acceso, rectificación, cancelación
                u oposición al tratamiento de tus datos personales, así
                como revocar tu consentimiento, escribiendo a{' '}
                <a href={`mailto:${CORPORATE_EMAIL}`}>
                  {CORPORATE_EMAIL}
                </a>
                .
              </p>

              <h3>Transferencias</h3>
              <p>
                No transferimos tus datos personales a terceros
                ajenos a la operación de nuestros servicios, salvo
                cuando exista una obligación legal o sea necesario
                para atender tu solicitud con nuestras marcas o
                sucursales.
              </p>
            </div>
          </div>
        </div>
      )}
    </PrivacyNoticeContext.Provider>
  )
}
