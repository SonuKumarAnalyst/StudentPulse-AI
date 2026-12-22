import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import Brand from '../components/ui/Brand'

export default function AuthLayout({ children, mode = 'login' }) {
  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-2">
      <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-kiet-navy p-12 text-white lg:flex xl:p-16">
        <img src="/images/kiet-campus.jpg" alt="KIET University campus" className="absolute inset-0 -z-20 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-kiet-deep via-kiet-deep/30 to-kiet-deep/65" />
        <Brand dark />
        <div>
          <img src="/images/kiet-logo.jpg" alt="KIET University" className="mb-7 w-36 rounded-lg bg-white p-2" />
          <p className="max-w-lg text-5xl font-bold leading-[1.08] tracking-[-.045em]">{mode === 'login' ? 'Pick up where you left off.' : 'Your next step starts here.'}</p>
          <p className="mt-5 max-w-md text-base leading-7 text-white/90">Follow your grades, build skills for a role and turn your career goals into a weekly plan.</p>
          <p className="mt-10 border-t border-white/25 pt-5 text-xs text-white/80">Independent student project · KIET University</p>
        </div>
      </aside>
      <section className="flex flex-col px-6 py-7 sm:px-10">
        <div className="flex items-center justify-between gap-3">
          <div className="lg:hidden"><Brand /></div>
          <Link to="/" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-600 hover:text-kiet-teal"><ArrowLeft size={16}/> Home</Link>
        </div>
        <div className="page-motion-enter mx-auto my-auto w-full max-w-[432px] py-8">{children}</div>
      </section>
    </main>
  )
}
