import { ChevronRight, LogOut, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { NavLink, Link } from 'react-router-dom'
import { useState } from 'react'
import { navigationItems } from './navigation'
import { useAuth } from '../auth/useAuth'

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'SP'
}

export default function Sidebar({ mobile = false, onClose, collapsed = false, onToggleCollapsed }) {
  const { student, logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
    } catch {
      // The local session is cleared even if the API cannot be reached.
    } finally {
      setLoggingOut(false)
      onClose?.()
    }
  }

  return (
    <div className={`app-sidebar flex h-full flex-col bg-kiet-deep text-white ${collapsed && !mobile ? 'sidebar-compact' : ''}`}>
      <div className={`relative flex items-center gap-3 px-3 pb-5 pt-5 ${collapsed && !mobile ? 'flex-col' : ''}`}>
        <Link to="/app" onClick={onClose} className={`block min-w-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${collapsed && !mobile ? 'w-full' : 'flex-1'}`} title="StudentPulse AI overview">
          <span className={`flex overflow-hidden rounded-xl bg-white px-2 py-1.5 shadow-lg shadow-black/15 ${collapsed && !mobile ? 'mx-auto h-12 w-[68px] items-center' : 'items-center'}`}>
            <img src="/images/kiet-logo.jpg" alt="KIET University" className={`mx-auto h-auto max-h-[82px] w-full object-contain ${collapsed && !mobile ? 'max-h-10' : 'max-w-[236px]'}`} />
          </span>
          {(!collapsed || mobile) && <><span className="mt-3 block text-[17px] font-bold tracking-tight">StudentPulse AI</span><span className="mt-0.5 block text-[10px] leading-4 text-slate-300">AI-Powered Student Success Platform</span></>}
        </Link>
        {!mobile && onToggleCollapsed && <button type="button" onClick={onToggleCollapsed} className={`grid size-9 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-orange ${collapsed ? '' : 'absolute right-3 top-4'}`} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</button>}
        {mobile && <button onClick={onClose} className="absolute right-3 top-3 z-10 rounded-lg bg-kiet-deep/85 p-2 text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-orange lg:hidden" aria-label="Close navigation"><X size={20} /></button>}
      </div>

      {(!collapsed || mobile) && <p className="px-6 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>}
      <nav aria-label="Main navigation" className={`flex-1 space-y-1 overflow-y-auto pb-4 ${collapsed && !mobile ? 'px-2' : 'px-3'}`}>
        {navigationItems.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/app'}
            onClick={onClose}
            title={collapsed && !mobile ? label : undefined}
            aria-label={collapsed && !mobile ? label : undefined}
            className={({ isActive }) => `group relative flex min-h-11 items-center rounded-xl text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${collapsed && !mobile ? 'justify-center px-0' : 'gap-3 px-3.5'} ${isActive ? 'bg-white/10 text-white shadow-inner shadow-black/10 before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full before:bg-kiet-orange' : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'}`}
          >
            <Icon size={19} strokeWidth={1.9} className={`shrink-0 ${path === '/app' ? 'text-kiet-orange' : ''}`} aria-hidden="true" />
            {(!collapsed || mobile) && <span className="min-w-0 flex-1 truncate">{label}</span>}
            {path === '/app' && (!collapsed || mobile) && <ChevronRight size={15} className="opacity-70" aria-hidden="true" />}
          </NavLink>
        ))}
      </nav>

      <div className={`border-t border-white/10 ${collapsed && !mobile ? 'p-2' : 'p-3'}`}>
        <Link to="/profile" onClick={onClose} title={collapsed && !mobile ? student?.full_name || 'My profile' : undefined} aria-label={collapsed && !mobile ? 'Open my profile' : undefined} className={`flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] transition hover:bg-white/[0.08] ${collapsed && !mobile ? 'justify-center p-2' : 'p-3'}`}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-kiet-teal text-sm font-bold text-white">{initials(student?.full_name)}</span>
          {(!collapsed || mobile) && <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{student?.full_name || 'Student'}</span>
            <span className="block truncate text-[11px] text-slate-400">{student?.degree || 'Student account'}{student?.semester ? ` · Semester ${student.semester}` : ''}</span>
          </span>}
        </Link>
        {(!collapsed || mobile) && <p className="px-3 pb-1 text-[9px] font-medium tracking-wide text-slate-500">Independent student project · KIET University context</p>}
        <button onClick={handleLogout} disabled={loggingOut} title={collapsed && !mobile ? 'Sign out' : undefined} aria-label={collapsed && !mobile ? 'Sign out' : undefined} className={`mt-1 flex min-h-11 w-full items-center rounded-xl text-xs font-semibold text-slate-300 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:opacity-60 ${collapsed && !mobile ? 'justify-center px-0' : 'gap-3 px-3 text-left'}`}>
          <LogOut size={17} aria-hidden="true" />
          {(!collapsed || mobile) && (loggingOut ? 'Signing out…' : 'Sign out')}
        </button>
      </div>
    </div>
  )
}
