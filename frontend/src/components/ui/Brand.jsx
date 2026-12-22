import { Link } from 'react-router-dom'

export default function Brand({ to = '/', compact, dark, onClick }) {
  return (
    <Link to={to} onClick={onClick} aria-label="StudentPulse AI" className="inline-flex shrink-0 items-center gap-2.5 rounded-lg">
      <img src="/favicon.svg" width="40" height="40" alt="" className={dark ? 'rounded-xl ring-1 ring-white/20' : ''} />
      {!compact && <span className={`text-[1.25rem] font-extrabold tracking-[-.045em] ${dark ? 'text-white' : 'text-kiet-navy'}`}>
        StudentPulse <span className={dark ? 'text-teal-200' : 'text-kiet-teal'}>AI</span>
      </span>}
    </Link>
  )
}
