import { ChevronRight, Command, Menu, Search } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { navigationByPath } from '../../layout/navigation'
import { useAuth } from '../../auth/useAuth'

function initials(value = '') {
  return value.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'SP'
}

export default function AppTopbar({ onMenuClick, onOpenCommand }) {
  const { pathname } = useLocation()
  const { student } = useAuth()
  const page = navigationByPath[pathname]

  return (
    <header className="app-topbar sticky top-0 z-30 flex h-[66px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-3 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-2.5">
        <button onClick={onMenuClick} className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/15 lg:hidden" aria-label="Open workspace navigation"><Menu size={20} /></button>
        <div className="hidden items-center gap-2 text-[11px] text-slate-400 sm:flex">
          <Link to="/app" className="font-semibold text-slate-500 hover:text-kiet-teal">Workspace</Link>
          {page && <><ChevronRight size={13} /><span className="truncate font-bold text-kiet-navy">{page.label}</span></>}
        </div>
        <div className="min-w-0 sm:hidden"><p className="truncate text-xs font-bold text-kiet-navy">{page?.label || 'StudentPulse AI'}</p><p className="text-[9px] font-medium tracking-wide text-slate-400">STUDENT WORKSPACE</p></div>
      </div>
      <div className="flex items-center gap-2.5">
        <button type="button" onClick={onOpenCommand} className="flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/85 px-3 text-left text-[11px] text-slate-500 transition hover:border-kiet-teal/25 hover:bg-white hover:text-kiet-navy focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/15" aria-label="Open command palette" aria-keyshortcuts="Control+K Meta+K"><Search size={15} /><span className="hidden md:inline">Search pages</span><kbd className="hidden items-center gap-0.5 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[9px] font-medium text-slate-500 lg:inline-flex"><Command size={10} /> K</kbd></button>
        <Link to="/profile" className="flex size-10 items-center justify-center rounded-full border-2 border-white bg-kiet-navy text-[11px] font-bold text-white shadow-[0_0_0_1px_rgba(8,126,131,.22)] transition hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/20" aria-label={`Open profile for ${student?.full_name || 'student'}`} title={student?.full_name || 'My profile'}>{initials(student?.full_name)}</Link>
      </div>
    </header>
  )
}
