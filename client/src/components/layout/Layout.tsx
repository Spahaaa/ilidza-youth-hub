import { Outlet } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { useI18n } from '@/i18n'
import { Backdrop } from './Backdrop'
import { Footer } from './Footer'
import { GoToTop } from './GoToTop'
import { Navbar } from './Navbar'
import { TopBanner } from './TopBanner'

// The frame around every page. <Outlet /> is where the current page appears.
export function Layout() {
  const { t } = useI18n()
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#content"
        className="sr-only z-50 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t('nav.skipToContent')}
      </a>
      <Backdrop />
      <TopBanner />
      <Navbar />
      <main id="content" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <Footer />
      <GoToTop />
      <Toaster position="top-center" offset={{ top: 24 }} mobileOffset={{ top: 84 }} />
    </div>
  )
}
