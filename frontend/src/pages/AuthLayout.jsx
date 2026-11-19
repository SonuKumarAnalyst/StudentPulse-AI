import { ArrowUpRight, ChartNoAxesCombined, CircleCheckBig, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function AuthLayout({ children, mode = 'login' }) {
  return (
    <div className="min-h-screen bg-kiet-surface lg:grid lg:grid-cols-[minmax(420px,0.95fr)_1.05fr]">
      <aside className="relative flex min-h-[250px] flex-col overflow-hidden bg-kiet-deep px-5 py-5 text-white sm:min-h-[290px] sm:px-8 lg:min-h-screen lg:px-12 lg:py-10 xl:px-16">
        <img src="/images/kiet-campus.jpg" alt="KIET University campus building" className="absolute inset-0 size-full object-cover object-center opacity-55" />
        <div className="absolute inset-0 bg-gradient-to-br from-kiet-deep/95 via-kiet-deep/75 to-kiet-teal/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-kiet-deep/80 via-transparent to-kiet-deep/35" />
        <Link to="/" className="relative z-10 inline-flex w-fit max-w-[280px] rounded-xl bg-white p-2 shadow-xl shadow-black/20 outline-none focus-visible:ring-2 focus-visible:ring-kiet-orange">
          <img src="/images/kiet-logo.jpg" alt="KIET University" className="h-auto max-h-[78px] w-full object-contain" />
        </Link>
        <div className="relative z-10 mt-3 hidden lg:block">
          <p className="text-lg font-bold tracking-tight">StudentPulse AI</p>
          <p className="text-xs text-white/75">AI-Powered Student Success Platform</p>
        </div>

        <div className="relative z-10 my-auto max-w-xl py-8 lg:py-16">
          <div className="hidden lg:block">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              <Sparkles size={15} aria-hidden="true" /> Student growth, with context
            </span>
            <h1 className="text-4xl font-bold leading-[1.12] tracking-tight xl:text-5xl">Make your learning progress count.</h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-white/80">Bring your academics, skills and career goals together in one student success workspace.</p>
            <div className="mt-9 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-kiet-deep/35 p-4 backdrop-blur-sm">
                <ChartNoAxesCombined className="mb-3 text-kiet-orange" size={22} aria-hidden="true" />
                <p className="text-sm font-semibold">Progress with context</p>
                <p className="mt-1 text-xs leading-5 text-white/70">See the records behind your academic and readiness snapshot.</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-kiet-deep/35 p-4 backdrop-blur-sm">
                <CircleCheckBig className="mb-3 text-teal-200" size={22} aria-hidden="true" />
                <p className="text-sm font-semibold">A plan you can act on</p>
                <p className="mt-1 text-xs leading-5 text-white/70">Connect your career direction to practical learning steps.</p>
              </div>
            </div>
            <p className="mt-7 text-xs text-white/70">Indicative prototype insights are not employability predictions.</p>
          </div>
          <div className="lg:hidden">
            <p className="text-lg font-bold leading-6">StudentPulse AI</p>
            <p className="mt-1 text-xs text-white/85">AI-Powered Student Success Platform</p>
          </div>
        </div>

        <div className="relative z-10 hidden items-center justify-between border-t border-white/20 pt-5 text-xs text-white/70 lg:flex">
          <span>Student Innovation Project · KIET University · {mode === 'login' ? 'Welcome back' : 'Create your workspace'}</span>
          <span className="inline-flex items-center gap-1">Student-first <ArrowUpRight size={13} /></span>
        </div>
        <p className="relative z-10 mt-auto pt-2 text-[10px] text-white/70 lg:hidden">Student Innovation Project · KIET University · Independent project</p>
      </aside>

      <section className="flex min-h-[calc(100vh-250px)] items-start justify-center px-4 py-7 sm:px-8 sm:py-10 lg:min-h-screen lg:items-center lg:px-12 lg:py-12">
        <div className="w-full max-w-[460px] rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_40px_rgba(16,45,70,0.08)] sm:p-8 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          {children}
        </div>
      </section>
    </div>
  )
}
