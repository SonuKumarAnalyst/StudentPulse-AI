import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, ArrowDown, ArrowRight, BarChart3, BookOpenCheck, BriefcaseBusiness,
  Check, Compass, GraduationCap, Layers3, Menu, MessageSquareText,
  Radar, Route, ShieldCheck, Sparkles, X,
} from 'lucide-react'
import { InteractiveCard, MagneticLink, Reveal, ScrollTimeline } from '../components/motion/MotionSystem'
import Card from '../components/ui/Card'
import { EmptyState } from '../components/ui/Status'

const features = [
  { icon: GraduationCap, title: 'Academic Performance Intelligence', text: 'Bring your subjects and assessments together to see patterns, strengths and areas to revisit.', tag: 'Your marks, made clearer' },
  { icon: Radar, title: 'Skill Gap Analysis', text: 'Compare self-assessed skills with role benchmarks and focus your learning where it matters.', tag: 'Role-aware skill view' },
  { icon: Route, title: 'AI Career Roadmaps', text: 'Turn your current profile and career goal into a personalized, week-by-week learning plan.', tag: 'Gemini-generated plans' },
  { icon: BriefcaseBusiness, title: 'Projects & Certifications', text: 'Organize practical work and credentials in one portfolio, with clear status and links.', tag: 'Build your evidence' },
  { icon: MessageSquareText, title: 'AI Interview Preparation', text: 'Practice role-specific questions and get structured, educational feedback on your answers.', tag: 'Practice with feedback' },
  { icon: BarChart3, title: 'Progress Tracking', text: 'Follow roadmap tasks, learning goals and interview practice using your saved activity.', tag: 'Progress grounded in records' },
]

const challenges = [
  ['01', 'Marks are only part of the picture', 'A percentage alone cannot show the skills and experience you are building.'],
  ['02', 'Skill gaps can be hard to see', 'Career expectations feel vague when there is no clear role benchmark to compare against.'],
  ['03', 'Career preparation lacks direction', 'It is easier to keep learning when the next practical step is visible.'],
  ['04', 'Interview readiness takes practice', 'Structured preparation helps you understand what to strengthen before an interview.'],
]

const steps = [
  ['01', 'Create your profile', 'Set your academic context, interests and career direction.'],
  ['02', 'Add your information', 'Record marks, assess skills and capture projects or certifications.'],
  ['03', 'Understand your position', 'Review performance, role alignment and AI-powered suggestions.'],
  ['04', 'Follow a practical plan', 'Use weekly roadmap goals and interview practice to keep moving.'],
  ['05', 'Track your progress', 'See your saved activity and completed work build over time.'],
]

const tours = [
  { name: 'Overview', title: 'A clear view of your student journey', subtitle: 'Your saved records come together in one workspace.', chips: ['Academic performance', 'Skill alignment', 'Roadmap progress'], icon: BarChart3 },
  { name: 'Academic analysis', title: 'Understand subject performance', subtitle: 'Add your marks to see real percentages and subject patterns.', chips: ['Subject records', 'Assessment history', 'Strongest & weakest'], icon: BookOpenCheck },
  { name: 'Skill gaps', title: 'Compare your skills with a role', subtitle: 'Select a career benchmark and assess your proficiency from 1 to 5.', chips: ['Current levels', 'Role requirements', 'Skills to strengthen'], icon: Layers3 },
  { name: 'Career roadmap', title: 'Build a plan around your goal', subtitle: 'Request a Gemini roadmap grounded in your profile and saved records.', chips: ['Weekly goals', 'Learning tasks', 'Milestones'], icon: Route },
  { name: 'Interview practice', title: 'Practice and review your answers', subtitle: 'Generate role-specific questions and receive educational AI feedback.', chips: ['Technical or behavioral', 'Answer evaluation', 'Session review'], icon: MessageSquareText },
]
const copyrightYear = new Date().getFullYear()

function Brand({ compact = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-3 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/20">
      <span className="grid size-10 place-items-center rounded-xl bg-kiet-navy text-white shadow-sm"><Activity size={21} strokeWidth={2.4} /></span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-tight text-kiet-navy">StudentPulse <span className="text-kiet-teal">AI</span></span>
        {!compact && <span className="mt-1 block text-[10px] font-medium tracking-wide text-slate-500">AI-POWERED STUDENT SUCCESS</span>}
      </span>
    </Link>
  )
}

function SectionHeading({ eyebrow, title, text, light = false }) {
  return (
    <Reveal className={`mx-auto max-w-2xl text-center ${light ? 'text-white' : ''}`}>
      <p className={`text-xs font-bold uppercase tracking-[0.18em] ${light ? 'text-teal-200' : 'text-kiet-teal'}`}>{eyebrow}</p>
      <h2 className={`mt-3 text-3xl font-bold leading-tight tracking-[-0.035em] sm:text-4xl ${light ? 'text-white' : 'text-kiet-navy'}`}>{title}</h2>
      <p className={`mt-4 text-sm leading-7 sm:text-base ${light ? 'text-white/70' : 'text-slate-600'}`}>{text}</p>
    </Reveal>
  )
}

function ProductWindow({ tour, large = false }) {
  const Icon = tour.icon
  return (
    <div className={`product-preview-change overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_80px_rgba(11,32,53,0.15)] ${large ? '' : 'rotate-[1deg]'}`}>
      <div className="flex h-11 items-center gap-2 border-b border-slate-100 bg-white px-4">
        <span className="size-2.5 rounded-full bg-[#f2a18e]" /><span className="size-2.5 rounded-full bg-[#f5cd76]" /><span className="size-2.5 rounded-full bg-[#77c2a4]" />
        <div className="ml-3 flex h-6 min-w-0 flex-1 items-center rounded-md bg-slate-50 px-2.5 text-[9px] text-slate-400">studentpulse.ai / {tour.name.toLowerCase().replaceAll(' ', '-')}</div>
      </div>
      <div className="grid min-h-[260px] grid-cols-[92px_1fr] sm:min-h-[315px] sm:grid-cols-[150px_1fr]">
        <aside className="space-y-3 bg-kiet-deep p-3 sm:p-4">
          <div className="mb-5 flex items-center gap-1.5 text-[8px] font-bold text-white sm:text-[10px]"><span className="grid size-5 place-items-center rounded-md bg-kiet-teal"><Activity size={11} /></span><span className="leading-tight">StudentPulse<br />AI</span></div>
          {['Overview', 'Academics', 'Skills', 'Roadmap', 'Projects'].map((item, index) => <div key={item} className={`rounded-lg px-2 py-1.5 text-[8px] sm:text-[10px] ${index === 0 ? 'bg-white/12 text-white' : 'text-slate-400'}`}>{item}</div>)}
        </aside>
        <div className="min-w-0 bg-[#F7F9FB] p-3 sm:p-5">
          <p className="text-[8px] font-medium text-kiet-teal sm:text-[10px]">STUDENT WORKSPACE / {tour.name.toUpperCase()}</p>
          <h3 className="mt-2 text-sm font-bold leading-snug text-kiet-navy sm:text-lg">{tour.title}</h3>
          <p className="mt-1 max-w-md text-[9px] leading-4 text-slate-500 sm:text-[11px] sm:leading-5">{tour.subtitle}</p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:gap-3">
            {tour.chips.map((item, i) => <Card key={item} className="min-h-[74px] rounded-xl p-2.5 shadow-none sm:min-h-[91px] sm:p-3"><span className={`grid size-6 place-items-center rounded-lg ${i === 1 ? 'bg-orange-50 text-kiet-orange-strong' : 'bg-[#eaf4f4] text-kiet-teal'}`}><Icon size={13} /></span><p className="mt-2 text-[8px] font-semibold leading-3 text-slate-700 sm:text-[10px]">{item}</p></Card>)}
            <div className="col-span-2"><EmptyState title="No student records yet" detail="Add your own information to populate this view." /></div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeTour, setActiveTour] = useState(0)
  const closeMenu = () => setMenuOpen(false)
  const tour = tours[activeTour]

  function handleHeroPointerMove(event) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const bounds = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--pointer-x', `${((event.clientX - bounds.left) / bounds.width - 0.5) * 15}px`)
    event.currentTarget.style.setProperty('--pointer-y', `${((event.clientY - bounds.top) / bounds.height - 0.5) * 12}px`)
  }

  function resetHeroPointer(event) {
    event.currentTarget.style.setProperty('--pointer-x', '0px')
    event.currentTarget.style.setProperty('--pointer-y', '0px')
  }

  return (
    <div className="min-h-screen overflow-hidden bg-white text-kiet-ink">
      <header className="site-navbar sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
        <nav className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <Brand />
          <div className="hidden items-center gap-7 lg:flex">
            <a className="marketing-link" href="#product">Product</a><a className="marketing-link" href="#features">Features</a><a className="marketing-link" href="#how-it-works">How it works</a><a className="marketing-link" href="#about">About</a>
          </div>
          <div className="hidden items-center gap-3 sm:flex">
            <Link to="/login" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-kiet-navy transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/20">Sign in</Link>
            <Link to="/register" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-kiet-navy px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-kiet-deep focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/30">Get started <ArrowRight size={16} /></Link>
          </div>
          <button type="button" className="grid size-11 place-items-center rounded-xl text-kiet-navy hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/20 sm:hidden" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>{menuOpen ? <X /> : <Menu />}</button>
        </nav>
        {menuOpen && <div className="border-t border-slate-100 bg-white px-4 py-4 shadow-lg sm:hidden"><div className="grid gap-1"><a onClick={closeMenu} className="mobile-marketing-link" href="#product">Product</a><a onClick={closeMenu} className="mobile-marketing-link" href="#features">Features</a><a onClick={closeMenu} className="mobile-marketing-link" href="#how-it-works">How it works</a><a onClick={closeMenu} className="mobile-marketing-link" href="#about">About</a><div className="mt-2 grid grid-cols-2 gap-2"><Link onClick={closeMenu} to="/login" className="mobile-cta-secondary">Sign in</Link><Link onClick={closeMenu} to="/register" className="mobile-cta-primary">Get started</Link></div></div></div>}
      </header>

      <main>
        <section className="relative isolate overflow-hidden bg-[#F5F8FA]" onPointerMove={handleHeroPointerMove} onPointerLeave={resetHeroPointer}>
          <div className="hero-motion-bg" aria-hidden="true"><span className="hero-orb hero-orb-one" /><span className="hero-orb hero-orb-two" /><span className="hero-orb hero-orb-three" /></div>
          <div className="pointer-events-none absolute -right-24 -top-36 size-[520px] rounded-full border border-kiet-teal/10" /><div className="pointer-events-none absolute -right-12 -top-24 size-[380px] rounded-full border border-kiet-orange/10" />
          <div className="mx-auto grid min-h-[650px] max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[0.93fr_1.07fr] lg:gap-10 lg:px-8 lg:py-24">
            <div className="relative z-10 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-kiet-teal/15 bg-white/80 px-3.5 py-2 text-[11px] font-semibold text-kiet-teal shadow-sm"><Sparkles size={14} /> A more complete view of your potential</div>
              <h1 aria-label="Your potential is greater than your marks." className="mt-7 text-[clamp(2.8rem,6vw,5.25rem)] font-bold leading-[0.99] tracking-[-0.065em] text-kiet-navy"><span aria-hidden="true">{['Your', 'potential', 'is', 'greater', 'than', 'your', 'marks'].map((word, index) => <span key={word} className={`hero-word mr-[0.22em] ${word === 'marks' ? 'relative' : ''}`} style={{ '--word-delay': `${index * 75}ms` }}>{word}{word === 'marks' && <span className="absolute -bottom-1 left-0 -z-10 h-3 w-full rounded-full bg-kiet-orange/25" />}</span>)}<span className="hero-word text-kiet-teal" style={{ '--word-delay': '570ms' }}>.</span></span></h1>
              <p className="mt-5 text-xl font-semibold tracking-tight text-kiet-teal sm:text-2xl">Discover it. Develop it. Prove it.</p>
              <p className="mt-5 max-w-xl text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">Your personal AI-powered platform to understand academic performance, identify skill gaps and build a career-ready future.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row"><MagneticLink to="/register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-kiet-orange-strong px-5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(181,71,14,0.18)] hover:-translate-y-0.5 hover:bg-kiet-orange-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200">Get started free <ArrowRight size={17} /></MagneticLink><MagneticLink href="#product" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-kiet-navy hover:border-kiet-teal/40 hover:bg-[#f7fbfb] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/15">Explore the platform <ArrowDown size={16} /></MagneticLink></div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-medium text-slate-500"><span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} className="text-kiet-teal" /> Your records stay yours</span><span className="inline-flex items-center gap-1.5"><Check size={14} className="text-kiet-teal" /> Start with your own data</span></div>
            </div>
            <div className="relative min-w-0 lg:pl-4">
              <div className="absolute -right-10 -top-10 z-0 hidden h-[430px] w-[290px] overflow-hidden rounded-[34px] lg:block"><img src="/images/kiet-campus.jpg" alt="KIET campus architecture" className="h-full w-full object-cover object-center opacity-30" /><div className="absolute inset-0 bg-gradient-to-br from-[#F5F8FA]/5 via-[#F5F8FA]/35 to-[#F5F8FA]" /></div>
              <div className="relative z-10 mx-auto max-w-[620px]"><div className="hero-info-float-a absolute -left-4 top-14 z-20 hidden rounded-2xl border border-white/70 bg-white/90 px-4 py-3 shadow-xl backdrop-blur sm:block"><div className="flex items-center gap-2 text-xs font-bold text-kiet-navy"><span className="grid size-7 place-items-center rounded-lg bg-[#eaf4f4] text-kiet-teal"><Compass size={15} /></span>A clearer next step</div><p className="mt-1.5 pl-9 text-[10px] text-slate-500">Based on your saved records</p></div>
                <div className="hero-info-float-b absolute -bottom-5 -right-2 z-20 rounded-2xl border border-white/70 bg-white/95 px-4 py-3 shadow-xl sm:-right-4"><p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Your workspace</p><p className="mt-1 text-sm font-bold text-kiet-navy">Personal. Connected. Yours.</p></div>
                <InteractiveCard as="div" className="hero-preview-float max-w-[620px] overflow-visible border-0 bg-transparent shadow-none hover:border-0 hover:shadow-none"><ProductWindow tour={tours[0]} /></InteractiveCard>
              </div>
              <div className="relative z-10 mx-auto mt-7 flex w-fit items-center gap-3 rounded-xl border border-slate-200/80 bg-white/80 px-3 py-2 shadow-sm backdrop-blur"><span className="flex h-9 w-[86px] items-center justify-center overflow-hidden rounded-md border border-slate-100 bg-white p-1"><img src="/images/kiet-logo.jpg" alt="KIET University" className="h-full w-full object-contain" /></span><span className="text-[10px] leading-4 text-slate-500">Student Innovation Project<br /><strong className="font-semibold text-slate-700">KIET University context</strong></span></div>
            </div>
          </div>
        </section>

        <section id="about" className="scroll-mt-20 border-y border-slate-100 bg-white py-8">
          <Reveal className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-4 px-4 text-center sm:flex-row sm:px-6"><img src="/images/kiet-logo.jpg" alt="KIET University" className="h-12 w-auto max-w-[190px] object-contain" /><span className="hidden h-9 w-px bg-slate-200 sm:block" /><p className="max-w-xl text-xs leading-5 text-slate-500">StudentPulse AI is an independent student innovation project with KIET University visual context. It is not an official university-owned or endorsed service.</p></Reveal>
        </section>

        <section className="bg-white px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-7xl"><SectionHeading eyebrow="The student experience" title="A lot goes into building a future." text="Your grades matter. So do the skills, practice and projects that connect what you learn to where you want to go." />
            <div className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{challenges.map(([number, title, text], index) => <Reveal key={number} delay={index * 75}><InteractiveCard className="group rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><span className={`font-mono text-xs font-semibold ${index % 2 ? 'text-kiet-orange-strong' : 'text-kiet-teal'}`}>{number} / 04</span><h3 className="mt-8 text-lg font-bold leading-snug text-kiet-navy">{title}</h3><p className="mt-3 text-sm leading-6 text-slate-600">{text}</p><span className="mt-6 block h-1 w-10 rounded-full bg-gradient-to-r from-kiet-teal to-kiet-orange transition-all group-hover:w-16" /></InteractiveCard></Reveal>)}</div>
          </div>
        </section>

        <section id="features" className="scroll-mt-20 bg-[#F4F7FA] px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-7xl"><SectionHeading eyebrow="One connected platform" title="Turn scattered effort into forward motion." text="A practical toolkit for understanding where you are, choosing what to work on and seeing the effort you have already put in." />
            <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{features.map(({ icon: Icon, title, text, tag }, index) => <Reveal key={title} delay={(index % 3) * 70}><InteractiveCard className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_4px_18px_rgba(16,45,70,0.035)] sm:p-7"><span className={`motion-feature-icon grid size-12 place-items-center rounded-2xl ${index % 3 === 1 ? 'bg-orange-50 text-kiet-orange-strong' : 'bg-[#eaf4f4] text-kiet-teal'}`}><Icon size={22} strokeWidth={1.8} /></span><p className="mt-6 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">{tag}</p><h3 className="mt-2 text-lg font-bold text-kiet-navy">{title}</h3><p className="mt-3 text-sm leading-6 text-slate-600">{text}</p><Link to="/register" className="mt-5 inline-flex min-h-9 items-center gap-1.5 text-xs font-bold text-kiet-teal transition-colors hover:text-kiet-orange-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal"><span>Explore this feature</span><ArrowRight className="transition-transform group-hover:translate-x-1" size={14} /></Link><div className="pointer-events-none absolute -bottom-10 -right-10 size-28 rounded-full border border-slate-100 transition-transform duration-300 group-hover:scale-125" /></InteractiveCard></Reveal>)}</div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-20 bg-kiet-deep px-4 py-20 text-white sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-7xl"><SectionHeading light eyebrow="A clear path forward" title="Start where you are. Build from there." text="StudentPulse AI connects the information you choose to add with a practical next step you can take." />
            <ScrollTimeline steps={steps} />
          </div>
        </section>

        <section id="product" className="scroll-mt-20 bg-white px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-7xl"><SectionHeading eyebrow="Inside StudentPulse AI" title="A closer look at your workspace." text="Explore the real product areas. Every metric and chart in your account is based on your own saved records; this tour intentionally contains no sample statistics." />
            <div className="mt-10 flex flex-wrap justify-center gap-2">{tours.map((item, index) => <button key={item.name} type="button" onClick={() => setActiveTour(index)} className={`min-h-10 rounded-xl px-4 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/20 ${activeTour === index ? 'bg-kiet-navy text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:border-kiet-teal/30 hover:text-kiet-navy'}`} aria-pressed={activeTour === index}>{item.name}</button>)}</div>
            <Reveal className="mx-auto mt-7 max-w-5xl"><InteractiveCard as="div" className="overflow-visible border-0 bg-transparent shadow-none hover:border-0 hover:shadow-none"><ProductWindow key={tour.name} tour={tour} large /></InteractiveCard></Reveal>
            <p className="mt-4 text-center text-[11px] text-slate-500">Interactive product tour · uses shared application card and empty-state components; no sample metrics or student records</p>
          </div>
        </section>

        <section className="relative isolate overflow-hidden bg-[#F4F7FA] px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <img src="/images/kiet-campus.jpg" alt="KIET University campus building" className="absolute inset-y-0 right-0 -z-10 hidden h-full w-[45%] object-cover object-center opacity-[0.13] lg:block" /><div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#F4F7FA] via-[#F4F7FA]/95 to-[#F4F7FA]/50" />
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1fr_0.85fr]"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-kiet-teal">AI, used with context</p><h2 className="mt-3 max-w-xl text-3xl font-bold leading-tight tracking-[-0.04em] text-kiet-navy sm:text-4xl">Guidance that starts with your information.</h2><p className="mt-4 max-w-xl text-sm leading-7 text-slate-600">Gemini helps interpret the profile and records you provide. StudentPulse AI keeps straightforward calculations—like marks percentages and task completion—grounded in application data.</p><p className="mt-3 max-w-xl text-xs leading-6 text-slate-500">AI-generated analysis, recommendations, roadmaps, interview questions and answer feedback are suggestions for learning. They can be incomplete and are not an official hiring assessment or a guarantee of employability.</p></div>
            <div className="grid gap-3 sm:grid-cols-2">{[['Gemini AI', 'Student analysis'], ['Gemini AI', 'Career roadmaps'], ['Gemini AI', 'Interview practice'], ['Application data', 'Academic & progress calculations']].map(([label, title], index) => <Reveal key={title} delay={index * 60}><InteractiveCard className="flex items-start gap-3 rounded-2xl border border-white bg-white/90 p-4 shadow-sm"><span className="motion-feature-icon grid size-9 shrink-0 place-items-center rounded-xl bg-[#eaf4f4] text-kiet-teal"><Sparkles size={17} /></span><span><span className="block text-[9px] font-bold uppercase tracking-wider text-kiet-teal">{label}</span><strong className="mt-1 block text-xs text-kiet-navy">{title}</strong></span></InteractiveCard></Reveal>)}</div>
          </div>
        </section>

        <section className="bg-white px-4 py-20 sm:px-6 sm:py-24 lg:px-8"><div className="mx-auto max-w-7xl"><SectionHeading eyebrow="Make your next move" title="Your next chapter starts here." text="Understand your strengths, close your skill gaps and build a clearer path toward your career." /><div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"><MagneticLink to="/register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-kiet-orange-strong px-5 text-sm font-bold text-white hover:bg-kiet-orange-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200">Create your account <ArrowRight size={16} /></MagneticLink><MagneticLink to="/login" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-kiet-navy hover:border-kiet-teal/35 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/15">Sign in</MagneticLink></div></div></section>
      </main>

      <footer className="border-t border-white/10 bg-kiet-deep px-4 py-10 text-white sm:px-6 lg:px-8"><div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-kiet-teal text-white"><Activity size={19} /></span><p className="font-bold">StudentPulse <span className="text-teal-300">AI</span></p></div><p className="mt-3 max-w-sm text-xs leading-5 text-slate-400">AI-Powered Student Success Platform. An independent student innovation project with KIET University visual context.</p></div>
        <div><p className="text-xs font-bold uppercase tracking-wider text-white/80">Explore</p><div className="mt-3 grid gap-2 text-xs text-slate-400"><a className="footer-link" href="#product">Product tour</a><a className="footer-link" href="#features">Features</a><a className="footer-link" href="#how-it-works">How it works</a></div></div>
        <div><p className="text-xs font-bold uppercase tracking-wider text-white/80">Your workspace</p><div className="mt-3 grid gap-2 text-xs text-slate-400"><Link className="footer-link" to="/register">Create an account</Link><Link className="footer-link" to="/login">Sign in</Link><a className="footer-link" href="#about">Project context</a></div></div>
        </div><div className="mx-auto mt-8 flex max-w-7xl flex-col gap-2 border-t border-white/10 pt-5 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>© {copyrightYear} StudentPulse AI · Independent student innovation project</span><span>University context does not imply endorsement or partnership.</span></div></footer>
    </div>
  )
}
