import { useEffect, useState } from 'react'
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
    const closeOnEscape = (event) => { if (event.key === 'Escape') { setMobileMenuOpen(false); setCommandOpen(false) } }
    const openCommands = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen(true)
        setMobileMenuOpen(false)
      }
    }
    document.addEventListener('keydown', closeOnEscape)
    document.addEventListener('keydown', openCommands)
    if (mobileMenuOpen || commandOpen) document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      document.removeEventListener('keydown', openCommands)
      document.body.style.overflow = ''
    }
  }, [mobileMenuOpen, commandOpen])

  useEffect(() => {
    try {
      window.localStorage.setItem('studentpulse.sidebar.collapsed', String(collapsed))
    } catch {
      // The sidebar remains usable when browser storage is unavailable.
    }
  }, [collapsed])

  return (
    <div className="min-h-screen bg-kiet-surface text-kiet-ink">
      <aside className={`fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 lg:block ${collapsed ? 'w-[84px]' : 'w-[264px]'}`}>
        <Sidebar collapsed={collapsed} onToggleCollapsed={() => setCollapsed((value) => !value)} />
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-kiet-deep/70 backdrop-blur-[2px]" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation overlay" />
          <aside role="dialog" aria-modal="true" aria-label="Mobile navigation" className="relative h-full w-[min(84vw,304px)] shadow-2xl motion-reveal is-visible">
            <Sidebar mobile onClose={() => setMobileMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className={`min-h-screen transition-[padding] duration-200 ${collapsed ? 'lg:pl-[84px]' : 'lg:pl-[264px]'}`}>
        <AppTopbar onMenuClick={() => setMobileMenuOpen(true)} onOpenCommand={() => setCommandOpen(true)} />
        <main className="mx-auto w-full max-w-[1560px] px-4 pb-10 pt-5 sm:px-6 lg:px-8 lg:pt-6 2xl:px-10">
          <div key={location.pathname} className="page-motion-enter"><Outlet /></div>
        </main>
      </div>
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  )
}
