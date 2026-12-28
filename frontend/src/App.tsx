import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'

import MainLayout from './components/layout/MainLayout'
import LegacyRedirect from './components/layout/LegacyRedirect'
import BrandedLoader from './components/ui/BrandedLoader/BrandedLoader'
import { LEGACY_ROUTE_REDIRECTS } from './lib/routeMeta'

// Lazy-loaded pages
const HomePage = lazy(() => import('./pages/Home/HomePage'))
const ProductsPage = lazy(() => import('./pages/Products/ProductsPage'))
const BrandsPage = lazy(() => import('./pages/Brands/BrandsPage'))
const BranchesPage = lazy(() => import('./pages/Branches/BranchesPage'))
const SuccessStoriesPage = lazy(
  () => import('./pages/SuccessStories/SuccessStoriesPage')
)
const AboutUsPage = lazy(() => import('./pages/AboutUs/AboutUsPage'))
const ContactPage = lazy(() => import('./pages/Contact/ContactPage'))
const NotFoundPage = lazy(() => import('./pages/NotFound/NotFoundPage'))

function App() {
  return (
    <Suspense fallback={<BrandedLoader />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/productos" element={<ProductsPage />} />
          <Route path="/marcas" element={<BrandsPage />} />
          <Route path="/sucursales" element={<BranchesPage />} />
          <Route path="/casos-de-exito" element={<SuccessStoriesPage />} />
          <Route path="/nosotros" element={<AboutUsPage />} />
          <Route path="/contacto" element={<ContactPage />} />

          {Object.entries(LEGACY_ROUTE_REDIRECTS).map(([from, to]) => (
            <Route
              key={from}
              path={from}
              element={<LegacyRedirect to={to} />}
            />
          ))}

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

export default App