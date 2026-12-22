import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, BarChart3, BookOpenCheck, BriefcaseBusiness, Check,
  CirclePlay, GraduationCap, Layers3, Menu, MessageSquareText, Radar, Route, Sparkles, X,
} from 'lucide-react'
import { Reveal, ScrollTimeline } from '../components/motion/MotionSystem'
import Brand from '../components/ui/Brand'
import './landing.css'

const navigation = [
  ['Features', '#features'], ['How it works', '#how-it-works'],
  ['Product tour', '#product'], ['About', '#about'],
]

const features = [
  { icon: GraduationCap, title: 'Academic analysis', text: 'Bring your subjects and assessments together to see patterns, strengths and areas to revisit.' },
  { icon: Radar, title: 'Skill gap analysis', text: 'Compare self-assessed skills with role benchmarks and focus your learning where it matters.' },
  { icon: Route, title: 'AI career roadmaps', text: 'Turn your current profile and career goal into a personalized, week-by-week learning plan.' },
  { icon: BriefcaseBusiness, title: 'Projects & certifications', text: 'Organize practical work and credentials in one portfolio, with clear status and links.' },
  { icon: MessageSquareText, title: 'Interview practice', text: 'Practice role-specific questions and get structured, educational feedback on your answers.' },
  { icon: BarChart3, title: 'Progress tracking', text: 'Follow roadmap tasks, learning goals and interview practice using your saved activity.' },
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


function Tour() {
  const [active, setActive] = useState(0)
  const { title, subtitle, chips, icon: Icon } = tours[active]
  return (
    <section id="product" className="site-width site-section">
      <p className="eyebrow">Product tour</p>
      <h2>Inside your workspace</h2>
      <div className="mt-9 grid gap-5 md:grid-cols-[1fr_2.3fr]">
        <div className="flex flex-wrap gap-2 md:flex-col">
          {tours.map(({ name, icon: Symbol }, index) => (
            <button key={name} type="button" aria-pressed={index === active} onClick={() => setActive(index)}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 aria-pressed:bg-kiet-navy aria-pressed:text-white md:min-h-14 md:px-5">
              <Symbol size={18} /> {name}
            </button>
          ))}
        </div>
        <div className="tour-stage grid items-center rounded-3xl bg-blue-50 p-6 sm:p-10" aria-live="polite">
          <div key={title} className="page-motion-enter">
            <Icon size={36} className="text-kiet-teal" />
            <h3 className="mt-6 text-2xl font-bold tracking-tight text-kiet-navy">{title}</h3>
            <p className="mt-2 text-slate-600">{subtitle}</p>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
              {chips.map(label => <li key={label} className="flex items-center gap-1.5"><Check size={16} className="text-kiet-teal" />{label}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)
  const links = navigation.map(([label, href]) => <a key={href} onClick={closeMenu} href={href}>{label}</a>)

  return (
    <div className="landing bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md"
        onKeyDown={event => { if (event.key === 'Escape') closeMenu() }}>
        <nav className="site-width flex h-[76px] items-center justify-between gap-4" aria-label="Main navigation">
          <Brand onClick={closeMenu} />
          <div className="site-links hidden gap-8 lg:flex">{links}</div>
          <div className="flex items-center gap-3 sm:gap-6">
            <Link to="/login" className="text-sm font-bold text-kiet-navy hover:text-kiet-teal">Sign in</Link>
            <Link to="/register" className="site-button hidden bg-kiet-navy text-white hover:bg-kiet-deep sm:inline-flex">Get started <ArrowRight size={17}/></Link>
            <button className="grid size-10 place-items-center rounded-lg text-kiet-navy hover:bg-slate-100 lg:hidden" onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>{menuOpen ? <X/> : <Menu/>}</button>
          </div>
        </nav>
        {menuOpen && <div className="site-width site-links grid max-h-[75dvh] gap-1 overflow-y-auto pb-5 lg:hidden">{links}<Link to="/register">Get started free</Link></div>}
      </header>

      <main>
        <section className="hero">
          <div className="site-width grid items-center gap-5 md:grid-cols-[1.08fr_1fr]">
            <div className="page-motion-enter relative z-10">
              <p className="inline-flex items-center gap-2 rounded-full border border-teal-700/15 bg-[#e3f4f2] px-3.5 py-2 text-[13px] font-bold text-blue-700"><Sparkles size={16}/> AI-powered student workspace</p>
              <h1>Your potential<br/>goes beyond<br/><span>your marks<svg viewBox="0 0 370 18" preserveAspectRatio="none" aria-hidden="true"><path d="M2 15Q165 -12 368 11Q176 4 5 18Z" fill="#F47735"/></svg></span>.</h1>
              <p className="max-w-lg text-[1.05rem] leading-relaxed text-slate-600 sm:text-lg">Track your academics, discover skill gaps and build a personalized career roadmap with AI.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/register" className="site-button inline-flex bg-kiet-teal text-white hover:bg-blue-700">Get started free <ArrowRight size={19}/></Link>
                <a href="#product" className="site-button inline-flex border border-slate-300 bg-white text-kiet-navy hover:border-kiet-teal"><CirclePlay size={19} /> Explore the platform</a>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="orbit" />
              <img src="/images/education.webp" width="1100" height="1100" fetchPriority="high" alt="" />
            </div>
          </div>
        </section>

        <section id="features" className="site-width site-section">
          <Reveal className="text-center">
            <p className="eyebrow">Platform features</p>
            <h2>From coursework to career</h2>
          </Reveal>
          <div className="feature-list mt-10 grid sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }, index) => (
              <Reveal key={title} delay={(index % 3) * 60}>
                <Link to="/register" className="group block h-full rounded-2xl p-6 transition hover:bg-slate-50 sm:p-8">
                  <span className="feature-icon grid size-12 place-items-center rounded-2xl bg-blue-50 text-kiet-teal"><Icon size={25} strokeWidth={1.8}/></span>
                  <h3 className="mt-5 flex items-center justify-between gap-2 text-xl font-bold tracking-tight text-kiet-navy">{title}<ArrowUpRight size={18} className="shrink-0 text-slate-400 group-hover:text-kiet-teal"/></h3>
                  <p className="mt-2 text-[15px] leading-6 text-slate-600">{text}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="bg-kiet-navy text-white">
          <div className="site-width site-section">
            <p className="eyebrow text-teal-200">How it works</p>
            <h2>Start with what you know</h2>
            <ScrollTimeline steps={steps}/>
          </div>
        </section>
        <Tour />

        <section id="about" className="bg-kiet-surface">
          <div className="site-width site-section grid items-center gap-10 md:grid-cols-2 lg:gap-20">
            <figure>
              <img src="/images/kiet-campus.jpg" alt="KIET University campus" className="aspect-[4/3] w-full rounded-3xl object-cover"/>
              <figcaption className="mt-5 flex items-center gap-5 text-xs leading-5 text-slate-600">
                <img src="/images/kiet-logo.jpg" alt="KIET University" className="w-28 rounded-md"/>
                StudentPulse AI is an independent student project. KIET University does not own or endorse this service.
              </figcaption>
            </figure>
            <div>
              <p className="eyebrow">About StudentPulse AI</p>
              <h2>Why look beyond marks?</h2>
              <div className="mt-5 divide-y divide-slate-200">
                {challenges.map(([number, title, text]) => <details key={number} className="py-4">
                  <summary className="font-bold text-kiet-navy">{title}</summary>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                </details>)}
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">StudentPulse calculates marks and task completion from your records. Gemini uses your information to suggest learning plans and offer interview feedback. AI guidance can be incomplete and cannot predict hiring outcomes.</p>
            </div>
          </div>
        </section>
        <section className="site-width site-section flex flex-wrap items-center justify-between gap-6">
          <h2>Ready to build your plan?</h2>
          <div className="flex items-center gap-6 font-bold"><Link to="/login">Sign in</Link><Link to="/register" className="site-button inline-flex bg-kiet-teal text-white hover:bg-blue-700">Create your account <ArrowRight size={18}/></Link></div>
        </section>
      </main>
      <footer className="bg-kiet-deep py-10 text-white">
        <div className="site-width flex flex-wrap items-center justify-between gap-6">
          <Brand dark />
          <div className="flex flex-wrap gap-5 text-sm text-slate-200">{links}</div>
          <p className="text-sm text-slate-300">© {copyrightYear} StudentPulse AI</p>
        </div>
      </footer>
    </div>
  )
}
