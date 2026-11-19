import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, ArrowRight, Award, BookOpen, BriefcaseBusiness, ChartNoAxesCombined, Command, Goal, Search, Settings2, UserRound, X } from 'lucide-react'

const commands = [
  { label: 'Overview', hint: 'Your student success dashboard', path: '/app', icon: Activity },
  { label: 'Academic Analysis', hint: 'Subjects and assessments', path: '/academics', icon: BookOpen },
  { label: 'Skill Gap Analysis', hint: 'Skills and career benchmarks', path: '/skills', icon: ChartNoAxesCombined },
  { label: 'Career Roadmap', hint: 'AI plans and learning tasks', path: '/roadmap', icon: Goal },
  { label: 'Projects', hint: 'Manage your project portfolio', path: '/projects', icon: BriefcaseBusiness },
  { label: 'Certifications', hint: 'Manage self-reported credentials', path: '/projects#certifications', icon: Award },
  { label: 'Interview Preparation', hint: 'Practice and review sessions', path: '/interviews', icon: Activity },
  { label: 'Progress Tracking', hint: 'Goals and learning history', path: '/progress', icon: ChartNoAxesCombined },
  { label: 'My Profile', hint: 'Update your student information', path: '/profile', icon: UserRound },
  { label: 'Settings', hint: 'Account and data controls', path: '/settings', icon: Settings2 },
]

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const filtered = useMemo(() => commands.filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(query.trim().toLowerCase())), [query])

  if (!open) return null

  function choose(command) {
    navigate(command.path)
    onClose()
    setQuery('')
    setActiveIndex(0)
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
    if (event.key === 'Tab') {
      const focusable = [...event.currentTarget.querySelectorAll('input, button:not([disabled])')]
      const first = focusable[0]
      const last = focusable.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
      return
    }
    if (!filtered.length) return
    if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex((index) => (index + 1) % filtered.length) }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex((index) => (index - 1 + filtered.length) % filtered.length) }
    if (event.key === 'Enter') { event.preventDefault(); choose(filtered[activeIndex] || filtered[0]) }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-[#0B2035]/55 px-4 pt-[12vh] backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="command-palette w-full max-w-xl overflow-hidden rounded-2xl border border-white/70 bg-white shadow-[0_28px_100px_rgba(11,32,53,.32)]" role="dialog" aria-modal="true" aria-labelledby="command-title" onKeyDown={handleKeyDown}>
        <h2 id="command-title" className="sr-only">Navigate StudentPulse AI</h2>
        <div className="flex items-center gap-3 border-b border-slate-100 px-4">
          <Search size={19} className="shrink-0 text-kiet-teal" aria-hidden="true" />
          <input autoFocus value={query} onChange={(event) => { setQuery(event.target.value); setActiveIndex(0) }} placeholder="Search pages and modules…" aria-label="Search pages and modules" role="combobox" aria-expanded="true" aria-controls="command-options" aria-activedescendant={filtered[activeIndex] ? `command-${filtered[activeIndex].label.toLowerCase().replaceAll(' ', '-')}` : undefined} className="h-14 min-w-0 flex-1 bg-transparent text-sm text-kiet-navy outline-none placeholder:text-slate-400" />
          <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-[10px] text-slate-500 sm:inline">ESC</kbd>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal" aria-label="Close command palette"><X size={17} /></button>
        </div>
        <div className="flex items-center gap-2 px-4 pb-2 pt-3 text-[10px] font-bold uppercase tracking-[.14em] text-slate-400"><Command size={13} /> Navigate</div>
        <ul id="command-options" role="listbox" className="max-h-[min(56vh,420px)] overflow-y-auto px-2 pb-2">
          {filtered.length ? filtered.map((item, index) => {
            const Icon = item.icon
            return <li key={item.label} role="none"><button type="button" role="option" aria-selected={activeIndex === index} id={`command-${item.label.toLowerCase().replaceAll(' ', '-')}`} onMouseEnter={() => setActiveIndex(index)} onClick={() => choose(item)} className={`flex min-h-[54px] w-full items-center gap-3 rounded-xl px-3 text-left transition ${activeIndex === index ? 'bg-[#edf5f6] text-kiet-navy' : 'text-slate-600 hover:bg-slate-50'}`}><span className={`grid size-9 shrink-0 place-items-center rounded-xl ${activeIndex === index ? 'bg-kiet-teal text-white' : 'bg-slate-100 text-slate-500'}`}><Icon size={17} /></span><span className="min-w-0 flex-1"><strong className="block text-xs font-bold">{item.label}</strong><span className="mt-0.5 block text-[10px] text-slate-500">{item.hint}</span></span><ArrowRight size={15} className={activeIndex === index ? 'text-kiet-teal' : 'text-slate-300'} /></button></li>
          }) : <li className="px-3 py-8 text-center text-sm text-slate-500">No matching pages. Try another search.</li>}
        </ul>
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[10px] text-slate-500"><span><kbd className="rounded border border-slate-200 bg-white px-1 py-0.5">↑</kbd> <kbd className="rounded border border-slate-200 bg-white px-1 py-0.5">↓</kbd> to move</span><span><kbd className="rounded border border-slate-200 bg-white px-1 py-0.5">Enter</kbd> to open</span></div>
      </section>
    </div>
  )
}
