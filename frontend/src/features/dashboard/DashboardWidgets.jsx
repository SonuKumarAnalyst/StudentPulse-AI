import {
  Activity,
  ArrowRight,
  Award,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CodeXml,
  GraduationCap,
  Layers3,
  Sparkles,
  Target,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import Card from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/Status'

const accents = {
  blue: 'bg-blue-50 text-blue-700 ring-blue-100',
  violet: 'bg-violet-50 text-violet-700 ring-violet-100',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
  cyan: 'bg-sky-50 text-sky-700 ring-sky-100',
}

function formatPercent(value, digits = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  return `${Number(value).toFixed(digits)}%`
}

function CardHeading({ icon: Icon, title, detail, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
          <Icon size={19} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold tracking-tight text-[#102D46]">{title}</h2>
          {detail && <p className="mt-0.5 text-xs text-slate-500">{detail}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export function ReadinessRing({ score }) {
  const hasScore = score !== null && score !== undefined && Number.isFinite(Number(score))
  const clamped = hasScore ? Math.max(0, Math.min(Number(score), 100)) : 0
  return (
    <div
      className="grid size-[88px] shrink-0 place-items-center rounded-full p-[7px]"
      style={{ background: `conic-gradient(#65DED1 ${clamped}%, #37536A ${clamped}% 100%)` }}
      role="img"
      aria-label={hasScore ? `Readiness score ${Math.round(clamped)} percent` : 'Readiness score not available'}
    >
      <div className="grid size-full place-items-center rounded-full bg-kiet-navy text-center">
        <span className="text-[24px] font-bold leading-none text-white">{hasScore ? Math.round(clamped) : '—'}<span className="text-xs">{hasScore ? '%' : ''}</span></span>
      </div>
    </div>
  )
}

export function MetricCard({ title, value, detail, icon: Icon, accent = 'blue', footer }) {
  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-600 sm:text-[13px]">{title}</p>
          <p className="mt-3 text-[28px] font-bold leading-none tracking-tight text-[#102D46] sm:text-[32px]">{value ?? '—'}</p>
          <p className="mt-2 min-h-5 text-xs text-slate-500">{detail}</p>
        </div>
        <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${accents[accent]}`}>
          <Icon size={21} strokeWidth={2.1} aria-hidden="true" />
        </span>
      </div>
      {footer && <div className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-500">{footer}</div>}
    </Card>
  )
}

export function ReadinessCard({ readiness }) {
  const score = readiness?.score ?? null
  const includedCount = Object.values(readiness?.components || {}).filter((component) => component.included).length
  const missing = readiness?.missing_components || []
  const componentRoutes = {
    academic_performance: ['/academics', 'Academic records'],
    skill_alignment: ['/skills', 'Skill assessments'],
    projects_and_experience: ['/projects', 'Projects or certifications'],
    interview_preparation: ['/interviews', 'Interview practice'],
    learning_progress: ['/roadmap', 'Roadmap tasks'],
  }
  return (
    <section className="readiness rounded-panel bg-kiet-navy p-5 text-white">
      <div className="flex items-center gap-5">
        <ReadinessRing score={score} />
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold"><Award size={18} className="text-orange-300"/>Indicative readiness</h2>
          <p className="mt-1 text-sm text-slate-200">{includedCount} of 5 components included</p>
          <p className="mt-1 text-xs text-slate-300">A learning metric, not a hiring prediction.</p>
        </div>
      </div>
      <details className="mt-4 border-t border-white/20 pt-3 text-[13px]">
        <summary className="cursor-pointer font-semibold text-teal-200">How this score works</summary>
        <p className="mt-2 leading-5 text-slate-200">{readiness?.calculation_note || 'Only available records contribute to the score.'}</p>
        {missing.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2">
          <span>Add evidence</span>
          {missing.map(component => {
            const [to, label] = componentRoutes[component] || ['/progress', component.replaceAll('_', ' ')]
            return <Link key={component} to={to} className="rounded-lg bg-white/10 px-3 py-2 font-semibold hover:bg-white/20">{label}</Link>
          })}
        </div>}
      </details>
    </section>
  )
}

function SubjectName(value) {
  const clean = String(value || '')
  if (clean.length <= 20) return clean
  return `${clean.slice(0, 18)}…`
}

export function AcademicPerformanceCard({ subjects }) {
  const allData = (subjects || []).filter((subject) => subject.percentage !== null && subject.percentage !== undefined)
  const data = [...allData].sort((left, right) => Number(left.percentage) - Number(right.percentage)).slice(0, 6)
  const hasData = allData.length > 0
  const lowest = data[0]
  return (
    <Card className="h-full min-w-0 p-4 sm:p-5">
      <CardHeading
        icon={ChartNoAxesColumnIncreasing}
        title="Academic performance"
        detail={hasData ? `Recorded average across ${allData.length} subject${allData.length === 1 ? '' : 's'}` : 'Based on saved academic records'}
        action={<Link to="/academics" className="inline-flex items-center gap-1 text-xs font-semibold text-kiet-teal hover:text-kiet-navy">View records <ArrowRight size={13} /></Link>}
      />
      {hasData ? (
        <div>
          <p className="mb-2 text-xs text-slate-500">{allData.length > data.length ? `Showing ${data.length} subjects with the lowest recorded averages.` : 'Subject averages from marks you have saved.'}</p>
          <div className={`min-w-0 ${data.length > 4 ? 'h-[260px]' : 'h-[220px]'}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ top: 4, right: 14, bottom: 4, left: 0 }} barCategoryGap={10}>
                <CartesianGrid stroke="#E4EAEE" strokeDasharray="3 5" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} axisLine={{ stroke: '#D4DEE5' }} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(value) => `${value}%`} />
                <YAxis type="category" dataKey="subject" width={94} axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12 }} tickFormatter={SubjectName} />
                <Tooltip
                  formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Average']}
                  labelFormatter={(label) => label}
                  contentStyle={{ border: '1px solid #D4DEE5', borderRadius: 12, boxShadow: '0 8px 24px rgba(16, 45, 70, .10)', fontSize: 12 }}
                />
                <Bar dataKey="percentage" name="Subject average" fill="#087E83" radius={[0, 6, 6, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {lowest && <p className="mt-2 rounded-lg bg-orange-50/70 px-3 py-2 text-xs leading-4 text-slate-600"><strong className="text-kiet-navy">Lowest recorded average:</strong> {lowest.subject} · {formatPercent(lowest.percentage, 1)}. This is a comparison of saved marks, not a judgment of ability.</p>}
        </div>
      ) : (
        <EmptyState title="No academic records yet" detail="Your subject comparison will appear after you save marks." />
      )}
    </Card>
  )
}

export function SkillGapCard({ overview }) {
  const gaps = overview?.gaps || []
  const prioritizedGaps = [...gaps].sort((left, right) => {
    const leftAssessed = !left.missing_assessment && left.current_proficiency !== null && left.current_proficiency !== undefined
    const rightAssessed = !right.missing_assessment && right.current_proficiency !== null && right.current_proficiency !== undefined
    if (leftAssessed !== rightAssessed) return leftAssessed ? 1 : -1
    return (left.current_proficiency ?? 0) - (right.current_proficiency ?? 0)
  })
  return (
    <Card className="h-full min-w-0 p-4 sm:p-5">
      <CardHeading
        icon={Target}
        title="Skill alignment"
        detail={overview?.target_role ? `Requirements for ${overview.target_role}` : 'Select a career goal to compare skills'}
        action={<Link to="/skills" className="inline-flex items-center gap-1 text-xs font-semibold text-kiet-teal hover:text-kiet-navy">Assess skills <ArrowRight size={13} /></Link>}
      />
      {gaps.length ? (
        <>
          <div className="mb-4 flex items-center justify-end gap-4 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-kiet-teal" /> Assessed</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-0.5 bg-kiet-orange" /> Target</span>
          </div>
          <ul className="space-y-4">
            {prioritizedGaps.slice(0, 6).map((item) => {
              const assessed = !item.missing_assessment && item.current_proficiency !== null
              const currentWidth = assessed ? Math.min(Number(item.current_proficiency) / 5 * 100, 100) : 0
              const targetWidth = Math.min(Number(item.required_proficiency) / 5 * 100, 100)
              return (
                <li key={item.skill} className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[105px_minmax(45px,1fr)_auto] sm:gap-3">
                  <span className="text-xs font-medium text-slate-700">{item.skill}</span>
                  <div className="relative col-span-2 row-start-2 h-2.5 overflow-hidden rounded-full bg-slate-100 sm:col-span-1 sm:col-start-2 sm:row-start-1" role="img" aria-label={`${item.skill}: ${assessed ? `level ${item.current_proficiency} of 5` : 'not assessed'}, target ${item.required_proficiency} of 5`}>
                    {assessed && <div className="absolute inset-y-0 left-0 rounded-full bg-kiet-teal" style={{ width: `${currentWidth}%` }} />}
                    <div className="absolute inset-y-0 w-[2px] rounded-full bg-kiet-orange" style={{ left: `calc(${targetWidth}% - 2px)` }} />
                  </div>
                  <span className="text-right text-xs tabular-nums text-slate-600">
                    {assessed ? `${item.current_proficiency}/5` : <span className="font-medium text-violet-700">Not assessed</span>}
                    <span className="text-slate-500"> · {item.required_proficiency}/5</span>
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-4 text-slate-500">Not assessed is kept separate from proficiency level 0. Benchmarks are reference values, not job guarantees.</p>
        </>
      ) : (
        <EmptyState title={overview?.target_role ? 'No role benchmarks available' : 'No career goal selected'} detail="Choose a role to compare your saved assessments with its benchmark." />
      )}
    </Card>
  )
}

export function ImprovementPlanCard({ plan }) {
  const content = plan?.content
  const sourceLabel = plan?.source === 'demo' ? 'Demo data · not generated by Gemini' : plan?.source === 'gemini' ? 'AI suggestions' : 'Saved plan'
  const goals = content?.weekly_goals || []
  const priorities = content?.priority_skills || []
  const recommendations = content?.recommendations || []
  return (
    <Card className="h-full min-w-0 p-4 sm:p-5">
      <CardHeading
        icon={Sparkles}
        title="Your improvement plan"
        detail={plan ? sourceLabel : 'Your saved learning suggestions'}
        action={<Link to="/roadmap" className="hidden items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 sm:inline-flex">View roadmap <ArrowRight size={14} /></Link>}
      />
      {plan ? (
        <>
          <h3 className="mb-3 text-sm font-bold text-[#102D46]">{plan.title}</h3>
          {priorities.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {priorities.slice(0, 4).map((skill) => <span key={skill} className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{skill}</span>)}
            </div>
          )}
          {goals.length ? (
            <ol className="divide-y divide-slate-100">
              {goals.slice(0, 3).map((goal, index) => (
                <li key={`${goal.week}-${goal.goal}`} className="flex gap-3 py-3 first:pt-0 last:pb-1">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-blue-50 text-xs font-bold text-blue-700">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold leading-5 text-slate-800">{goal.goal}</span>
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500"><CalendarDays size={12} /> Week {goal.week}</span>
                  </span>
                </li>
              ))}
            </ol>
          ) : <EmptyState title="This plan has no weekly goals yet" />}
          {recommendations.length > 0 && <div className="mt-3 rounded-xl border border-violet-100 bg-violet-50/60 p-3"><div className="flex items-center justify-between gap-2"><p className="text-xs font-bold text-violet-950">{recommendations[0].title}</p><span className="rounded-full bg-white px-2 py-1 text-xs font-bold uppercase text-violet-800">{recommendations[0].priority}</span></div><p className="mt-1 text-xs leading-5 text-slate-600">{recommendations[0].explanation}</p>{recommendations[0].evidence?.length > 0 && <p className="mt-1 text-xs text-slate-500">Evidence: {recommendations[0].evidence.slice(0, 2).join(' · ')}</p>}</div>}
          <Link to="/roadmap" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900 sm:hidden">View roadmap <ArrowRight size={14} /></Link>
        </>
      ) : (
        <EmptyState title="No improvement plan saved" detail="A plan will appear here when one is available for your account." />
      )}
    </Card>
  )
}

export function CareerGoalCard({ dashboard }) {
  const targetRole = dashboard?.career_goal || dashboard?.skill_gap_overview?.target_role
  const requirements = dashboard?.skill_gap_overview?.gaps || []
  return (
    <Card className="h-full min-w-0 bg-blue-50 p-4 sm:p-5">
      <CardHeading icon={BriefcaseBusiness} title="Career goal" detail="Your current direction" />
      {targetRole ? (
        <>
          <h3 className="text-xl font-bold leading-tight tracking-tight text-[#102D46]">{targetRole}</h3>
          <p className="mt-4 text-xs font-bold text-slate-700">Required skills</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {requirements.slice(0, 4).map((item) => (
              <span key={item.skill} className="inline-flex items-center gap-1 rounded-lg border border-white bg-white/85 px-2 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
                <CodeXml size={13} className="text-blue-600" /> {item.skill}
              </span>
            ))}
            {!requirements.length && <span className="text-xs text-slate-500">Role benchmarks are not available yet.</span>}
          </div>
          <Link to="/profile" className="mt-5 flex min-h-10 items-center justify-center gap-2 rounded-xl border border-blue-600 bg-white/80 px-3 text-xs font-bold text-blue-700 transition hover:bg-blue-50">View profile <ArrowRight size={15} /></Link>
        </>
      ) : (
        <EmptyState title="No career goal set" detail="Your profile can include a target role when you're ready." />
      )}
    </Card>
  )
}

function relativeDate(value) {
  const timestamp = new Date(value).getTime()
  if (!Number.isFinite(timestamp)) return 'Date unavailable'
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value))
}

function ActivityIcon({ type }) {
  const Icon = type === 'assessment' ? GraduationCap : type === 'project' ? BriefcaseBusiness : type === 'certification' ? Award : type === 'skill_assessment' ? Layers3 : Activity
  return <Icon size={17} aria-hidden="true" />
}

export function RecentActivityCard({ activities }) {
  return (
    <Card className="h-full min-w-0 p-4 sm:p-5">
      <CardHeading icon={Activity} title="Recent activity" detail="From your saved records" />
      {activities?.length ? (
        <ul className="divide-y divide-slate-100">
          {activities.slice(0, 4).map((item, index) => (
            <li key={`${item.type}-${item.created_at}-${index}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${index % 2 ? 'bg-violet-50 text-violet-700' : 'bg-blue-50 text-blue-700'}`}><ActivityIcon type={item.type} /></span>
              <span className="min-w-0 flex-1">
                <span className="block line-clamp-2 text-xs font-semibold leading-5 text-slate-800">{item.label}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{relativeDate(item.created_at)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No recent activity" detail="Saved assessments, projects, and learning progress will show up here." />
      )}
    </Card>
  )
}
