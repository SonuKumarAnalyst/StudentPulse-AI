import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import Brand from '../components/ui/Brand'
import { navigationByPath } from './navigation'

const groups = [
  ['Workspace', ['/app', '/profile', '/academics', '/skills']],
  ['Career', ['/roadmap', '/projects', '/interviews', '/career-twin']],
  ['Manage', ['/progress', '/settings']],
]

export default function Sidebar({ mobile, onClose, collapsed, onToggleCollapsed }) {
  const { student, logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const compact = collapsed && !mobile
  const Toggle = mobile ? X : compact ? PanelLeftOpen : PanelLeftClose
  const toggleLabel = mobile ? 'Close navigation' : compact ? 'Expand sidebar' : 'Collapse sidebar'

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
    <div className={`app-sidebar flex h-full flex-col ${compact ? 'sidebar-compact' : ''}`}>
      <div className={`flex items-center gap-1 border-b border-white/10 py-4 ${compact ? 'flex-col' : 'justify-between px-3'}`}>
        <Brand dark compact={compact} to="/app" onClick={onClose} />
        <button type="button" title={toggleLabel} aria-label={toggleLabel} onClick={mobile ? onClose : onToggleCollapsed}
          className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-white/10 hover:text-white"><Toggle size={18}/></button>
      </div>
      <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-5" aria-label="Main navigation">
        {groups.map(([name, paths]) => (
          <div key={name} className="space-y-1">
            <p className={compact ? 'sr-only' : 'mb-2 px-3 text-[11px] font-bold uppercase tracking-[.14em] text-[#9eb6c9]'}>{name}</p>
            {paths.map(path => {
              const { icon: Icon, label } = navigationByPath[path]
              return (
                <NavLink key={path} to={path} onClick={onClose} aria-label={label} className="sidebar-link" title={compact ? label : undefined}>
                  <Icon size={18} strokeWidth={1.8} />
                  {!compact && label}
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        {!compact && (
          <Link className="mb-2 flex items-center gap-3 rounded-lg p-2 hover:bg-white/10" to="/profile" onClick={onClose}>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#d4f2ef] text-sm font-bold text-kiet-navy">
              {student?.full_name?.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'SP'}
            </span>
            <span className="min-w-0">
              <strong className="block truncate text-sm text-white">{student?.full_name || 'Student'}</strong>
              <span className="block truncate text-xs">{student?.degree || 'Student'}{student?.semester ? ` · Semester ${student.semester}` : ''}</span>
            </span>
          </Link>
        )}
        <button className="sidebar-link w-full hover:text-rose-200" title="Sign out" aria-label="Sign out" disabled={loggingOut} onClick={handleLogout}>
          <LogOut size={18}/>{!compact && (loggingOut ? 'Signing out…' : 'Sign out')}
        </button>
        {!compact && <div className="mt-2 hidden items-center gap-3 px-2 text-[11px] leading-4 text-slate-300 [@media(min-height:860px)]:flex">
          <img src="/images/kiet-logo.jpg" className="w-[84px] rounded bg-white p-1" alt="KIET University" />
          Independent student project
        </div>}
      </div>
    </div>
  )
}
