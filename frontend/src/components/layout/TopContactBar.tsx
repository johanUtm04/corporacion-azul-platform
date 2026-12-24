import type { ReactNode } from 'react'
import { Link } from 'react-router'
import './TopContactBar.css'

// Test contact data for staging review (replace with official phone/email before production).
const CONTACT_PHONE = '443322110101'
const CONTACT_EMAIL = 'staging@corporacionazul.com'

type ItemKind = 'route' | 'tel' | 'mailto'

interface ContactItem {
  key: string
  kind: ItemKind
  href: string
  fullText: string
  shortText: string
  ariaLabel: string
  icon: 'pin' | 'phone' | 'mail'
}

const contactItems: ContactItem[] = [
  {
    key: 'branches',
    kind: 'route',
    href: '/sucursales',
    fullText: 'Nuestras sucursales',
    shortText: 'Sucursales',
    ariaLabel: 'Ver nuestras sucursales',
    icon: 'pin',
  },
  {
    key: 'phone',
    kind: 'tel',
    href: `tel:${CONTACT_PHONE}`,
    fullText: CONTACT_PHONE,
    shortText: 'Llamar',
    ariaLabel: `Llamar al ${CONTACT_PHONE}`,
    icon: 'phone',
  },
  {
    key: 'email',
    kind: 'mailto',
    href: `mailto:${CONTACT_EMAIL}`,
    fullText: CONTACT_EMAIL,
    shortText: 'Correo',
    ariaLabel: `Enviar correo a ${CONTACT_EMAIL}`,
    icon: 'mail',
  },
]

// Number of 3-item repetitions per half of the marquee track.
// Each half is wide enough to avoid gaps on ultra-wide screens (~4,000px).
const COPIES_PER_HALF = 6

function ItemIcon({ name }: { name: ContactItem['icon'] }) {
  if (name === 'pin') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    )
  }

  if (name === 'phone') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.79.62 2.66a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.87.29 1.76.5 2.66.62A2 2 0 0 1 22 16.92Z" />
      </svg>
    )
  }

  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  )
}

function renderContent(item: ContactItem): ReactNode {
  return (
    <>
      <span className="top-contact-icon">
        <ItemIcon name={item.icon} />
      </span>
      <span className="top-contact-label">
        <span className="top-contact-full">{item.fullText}</span>
        <span className="top-contact-short">{item.shortText}</span>
      </span>
    </>
  )
}

function InteractiveItem({ item }: { item: ContactItem }) {
  if (item.kind === 'route') {
    return (
      <Link to={item.href} className="top-contact-item" aria-label={item.ariaLabel}>
        <span aria-hidden="true" className="top-contact-inner">
          {renderContent(item)}
        </span>
      </Link>
    )
  }

  return (
    <a href={item.href} className="top-contact-item" aria-label={item.ariaLabel}>
      <span aria-hidden="true" className="top-contact-inner">
        {renderContent(item)}
      </span>
    </a>
  )
}

export default function TopContactBar() {
  return (
    <div className="top-contact-bar" role="region" aria-label="Información rápida de contacto">
      <div className="top-contact-bar-track">
        {/* First half: only the first set of items is focusable by keyboard and read by screen readers */}
        <div className="top-contact-group">
          {Array.from({ length: COPIES_PER_HALF }, (_, copyIndex) =>
            contactItems.map((item) => (
              <span className="top-contact-segment" key={`${copyIndex}-${item.key}`} aria-hidden={copyIndex > 0 ? 'true' : undefined}>
                {copyIndex === 0 ? <InteractiveItem item={item} /> : <span className="top-contact-item" aria-hidden="true">{renderContent(item)}</span>}
                <span className="top-contact-sep" aria-hidden="true" />
              </span>
            )),
          )}
        </div>

        {/* Second half: exact visual duplicate for seamless -50% looping, fully hidden from assistive tech */}
        <div className="top-contact-group" aria-hidden="true">
          {Array.from({ length: COPIES_PER_HALF }, (_, copyIndex) =>
            contactItems.map((item) => (
              <span className="top-contact-segment" key={`clone-${copyIndex}-${item.key}`}>
                <span className="top-contact-item">
                  {renderContent(item)}
                </span>
                <span className="top-contact-sep" aria-hidden="true" />
              </span>
            )),
          )}
        </div>
      </div>
    </div>
  )
}
