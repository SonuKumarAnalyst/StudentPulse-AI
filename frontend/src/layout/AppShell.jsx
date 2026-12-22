import { LoadingState } from '../components/ui/Status'
import ConfirmationProvider from '../components/ui/Confirmation'
import Modal from '../components/ui/Modal'
import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import AppTopbar from '../components/navigation/AppTopbar'
import CommandPalette from '../components/navigation/CommandPalette'

export default function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('studentpulse.sidebar.collapsed') === 'true'
    } catch {
      return false
    }
  })
  const location = useLocation()

  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname, location.hash])

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const handleResize = () => { if (media.matches) setMobileMenuOpen(false) }
    media.addEventListener('change', handleResize)
    return () => media.removeEventListener('change', handleResize)
  }, [])

  useEffect(() => {
    const openCommands = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (document.querySelector('dialog[open]') && !mobileMenuOpen) return
        setCommandOpen(true)
        setMobileMenuOpen(false)
      }
    }
    document.addEventListener('keydown', openCommands)
    return () => {
      document.removeEventListener('keydown', openCommands)
    }
  }, [mobileMenuOpen])

  useEffect(() => {
    try {
      window.localStorage.setItem('studentpulse.sidebar.collapsed', String(collapsed))
    } catch {
      // The sidebar remains usable when browser storage is unavailable.
    }
  }, [collapsed])

  return (
    <div className="workspace min-h-screen bg-kiet-surface text-kiet-ink">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <aside className={`fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 lg:block ${collapsed ? 'w-[84px]' : 'w-[252px]'}`}>
        <Sidebar collapsed={collapsed} onToggleCollapsed={() => setCollapsed((value) => !value)} />
      </aside>

      {mobileMenuOpen && (
        <Modal aria-label="Mobile navigation" onClose={() => setMobileMenuOpen(false)} className="drawer">
          <Sidebar mobile onClose={() => setMobileMenuOpen(false)} />
        </Modal>
      )}

      <div className={`min-h-screen transition-[padding] duration-200 ${collapsed ? 'lg:pl-[84px]' : 'lg:pl-[252px]'}`}>
        <AppTopbar onMenuClick={() => setMobileMenuOpen(true)} onOpenCommand={() => setCommandOpen(true)} />
        <main id="workspace-content" tabIndex={-1} className="mx-auto w-full max-w-[1430px] px-4 pb-12 pt-6 outline-none sm:px-6 lg:px-8 lg:pt-8 2xl:px-10">
          <div key={location.pathname} className="page-motion-enter" data-page={location.pathname.slice(1)}>
            <ConfirmationProvider>
              <Suspense fallback={<LoadingState label="Loading workspace…" />}>
                <Outlet />
              </Suspense>
            </ConfirmationProvider>
          </div>
        </main>
      </div>
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  )
}
