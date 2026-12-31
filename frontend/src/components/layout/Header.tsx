import { useEffect, useState } from 'react'
import { NavLink } from 'react-router'
import MobileMenu from './MobileMenu'
import TopContactBar from './TopContactBar'
import BrandArrow from '../ui/BrandArrow/BrandArrow'
import { shouldElevateHeader } from '../../lib/visualPolish'

const navigation = [
  { label: 'Inicio', path: '/' },
  { label: 'Productos', path: '/productos' },
  { label: 'Marcas', path: '/marcas' },
  { label: 'Sucursales', path: '/sucursales' },
  { label: 'Casos de éxito', path: '/casos-de-exito' },
  { label: 'Nosotros', path: '/nosotros' },
  { label: 'Contacto', path: '/contacto' },
]

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function handleScroll() {
      setScrolled(shouldElevateHeader(window.scrollY))
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <>
      <div className={`site-header-sticky${scrolled ? ' site-header-sticky--scrolled' : ''}`}>
        <TopContactBar />

        <header className="site-header">
        <NavLink to="/" className="site-logo" aria-label="Corporación Azul - Inicio">
        <img
            src="/images/corporacion-azul-logo.png"
            alt="Corporación Azul"
        />
        </NavLink>
        <nav className="desktop-nav" aria-label="Navegación principal">
          <ul className="nav-links">
            {navigation.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    isActive ? 'nav-link active' : 'nav-link'
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <NavLink
          to="/contacto"
          className={({ isActive }) =>
            `header-cta brand-arrow-host${
              isActive ? ' header-cta--active' : ''
            }`
          }
        >
          Contacto
          <BrandArrow direction="up-right" />
        </NavLink>

        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label="Abrir menú"
          aria-controls="mobile-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        </header>
      </div>

      <MobileMenu
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        items={navigation}
      />
    </>
  )
}