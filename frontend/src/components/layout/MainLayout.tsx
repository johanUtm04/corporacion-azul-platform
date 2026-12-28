import { Outlet } from 'react-router'
import Header from './Header'
import Footer from './Footer'
import ScrollToTop from './ScrollToTop'
import WhatsAppFloat from './WhatsAppFloat'
import DevelopmentNotice from './DevelopmentNotice'
import DocumentTitle from './DocumentTitle'

export default function MainLayout() {
  return (
    <div className="site-layout">
      <DocumentTitle />
      <ScrollToTop />
      <Header />

      <main>
        <Outlet />
      </main>

      <Footer />
      <WhatsAppFloat />
      <DevelopmentNotice />
    </div>
  )
}