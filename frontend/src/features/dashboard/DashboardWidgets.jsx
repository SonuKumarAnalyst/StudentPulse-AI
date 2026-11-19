import {
  Activity,
  ArrowRight,
  Award,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CircleHelp,
  CodeXml,
  GraduationCap,
  Layers3,
  Sparkles,
  Target,
} from 'lucide-react'
import {
  Area,
  AreaChart,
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
    <div className="mb-5 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
          <Icon size={19} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-[15px] font-bold tracking-tight text-[#102D46]">{title}</h2>
          {detail && <p className="mt-0.5 truncate text-[11px] text-slate-500">{detail}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export function ReadinessRing({ score }) {
  const hasScore = score !== null && score !== undefined
  const clamped = hasScore ? Math.max(0, Math.min(Number(score), 100)) : 0
  return (
    <div
      className="grid size-[82px] shrink-0 place-items-center rounded-full p-[7px]"
      style={{ background: `conic-gradient(#087E83 ${clamped}%, #DCEBED ${clamped}% 100%)` }}
      role="img"
      aria-label={hasScore ? `Readiness score ${Math.round(clamped)} percent` : 'Readiness score not available'}
    >
      <div className="grid size-full place-items-center rounded-full bg-white text-center">
        <span className="text-[18px] font-bold leading-none text-[#13204c]">{hasScore ? Math.round(clamped) : '—'}<span className="text-[10px]">{hasScore ? '%' : ''}</span></span>
      </div>
    </div>
  )
}

export function MetricCard({ title, value, detail, icon: Icon, accent = 'blue', footer }) {
  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-600 sm:text-[13px]">{title}</p>
          <p className="mt-3 text-[32px] font-bold leading-none tracking-tight text-[#102D46] sm:text-[36px]">{value ?? '—'}</p>
          <p className="mt-2 min-h-5 text-xs text-slate-500">{detail}</p>
        </div>
        <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ring-1 ${accents[accent]}`}>
          <Icon size={21} strokeWidth={2.1} aria-hidden="true" />
        </span>
      </div>
      {footer && <div className="mt-2 border-t border-slate-100 pt-2 text-[10px] text-slate-500">{footer}</div>}
    </Card>
  )
}

export function ReadinessCard({ readiness }) {
  const score = readiness?.score ?? null
  const includedCount = Object.values(readiness?.components || {}).filter((component) => component.included).length
  return (
    <Card className="relative overflow-hidden border-blue-100 bg-gradient-to-br from-white via-white to-blue-50/80 p-4 sm:p-5">
      <div className="absolute -right-9 -top-12 size-32 rounded-full bg-blue-100/50 blur-2xl" />
      <div className="relative flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 sm:text-[13px]">
            <Award size={16} className="text-blue-600" aria-hidden="true" /> Readiness Score
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-[35px] font-bold leading-none tracking-tight text-[#102D46]">{score === null ? '—' : Math.round(score)}</span>
            <span className="text-sm text-slate-500">/100</span>
          </div>
          <p className="mt-2 max-w-[180px] text-[11px] leading-4 text-slate-500">{includedCount ? `${includedCount} of 5 score components available` : 'Add records to calculate a score'}</p>
        </div>
        <ReadinessRing score={score} />
      </div>
      <div className="relative mt-3 flex items-start gap-1.5 rounded-lg bg-blue-100/65 px-2.5 py-2 text-[10px] leading-4 text-blue-900/80">
        <CircleHelp size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>Indicative prototype score, not an employability prediction.</span>
      </div>
    </Card>
  )
}

function SubjectName({ name }) {
  const clean = name || ''
  if (clean.length <= 20) return clean
  return `${clean.slice(0, 18)}…`
}

export function AcademicPerformanceCard({ subjects }) {
  const data = (subjects || []).filter((subject) => subject.percentage !== null && subject.percentage !== undefined)
  const hasData = data.length > 0
  const colors = ['#087E83', '#F47735', '#087E83', '#F47735', '#F47735']
  return (
    <Card className="h-full min-w-0 p-4 sm:p-5">
      <CardHeading icon={ChartNoAxesColumnIncreasing} title="Academic Performance" detail={hasData ? `${data.length} subjects with recorded marks` : 'Based on saved academic records'} />
      {hasData ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(180px,0.75fr)]">
          <div className="h-[220px] min-w-0 sm:h-[238px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="academicFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#087E83" stopOpacity={0.26} />
                    <stop offset="96%" stopColor="#087E83" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E4EAEE" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="subject" tickFormatter={SubjectName} axisLine={{ stroke: '#D4DEE5' }} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} interval={0} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={(value) => `${value}`} />
                <Tooltip
                  formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Average']}
                  labelFormatter={(label) => label}
                  contentStyle={{ border: '1px solid #D4DEE5', borderRadius: 12, boxShadow: '0 8px 24px rgba(15, 35, 76, .10)', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="percentage" stroke="#087E83" strokeWidth={3} fill="url(#academicFill)" activeDot={{ r: 5, fill: '#fff', stroke: '#087E83', strokeWidth: 3 }} dot={{ r: 3.5, fill: '#087E83', stroke: '#fff', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="min-w-0 border-t border-slate-100 pt-4 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
            <p className="mb-3 text-xs font-bold text-slate-800">Subject Breakdown</p>
            <ul className="space-y-3">
              {data.map((subject, index) => (
                <li className="flex items-center gap-2 text-xs" key={subject.subject_id ?? subject.subject}>
                  <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
                  <span className="min-w-0 flex-1 truncate text-slate-700">{subject.subject}</span>
                  <span className="font-bold tabular-nums text-[#102D46]">{formatPercent(subject.percentage, 0)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <EmptyState title="No academic records yet" detail="Your chart and subject breakdown will appear here after marks are saved." />
      )}
    </Card>
  )
}

export function SkillGapCard({ overview }) {
  const gaps = overview?.gaps || []
  return (
    <Card className="h-full min-w-0 p-4 sm:p-5">
      <CardHeading icon={Target} title="Skill Gap Overview" detail={overview?.target_role ? `Reference requirements for ${overview.target_role}` : 'Select a career goal to compare skills'} />
      {gaps.length ? (
        <>
          <div className="mb-4 flex items-center justify-end gap-4 text-[10px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-blue-600" /> Current</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-slate-200" /> Target</span>
          </div>
          <ul className="space-y-4">
            {gaps.slice(0, 6).map((item) => {
              const assessed = !item.missing_assessment && item.current_proficiency !== null
              const currentWidth = assessed ? Math.min(Number(item.current_proficiency) / 5 * 100, 100) : 0
              const targetWidth = Math.min(Number(item.required_proficiency) / 5 * 100, 100)
              return (
                <li key={item.skill} className="grid grid-cols-[88px_minmax(30px,1fr)_minmax(78px,auto)] items-center gap-2.5 sm:grid-cols-[100px_minmax(50px,1fr)_minmax(84px,auto)] sm:gap-3">
                  <span className="truncate text-xs font-medium text-slate-700">{item.skill}</span>
                  <div className="relative h-3 overflow-hidden rounded-full bg-slate-100" aria-label={`${item.skill}: ${assessed ? `level ${item.current_proficiency} of 5` : 'not assessed'}, target ${item.required_proficiency} of 5`}>
                    <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-blue-500 to-blue-600" style={{ width: `${currentWidth}%` }} />
                    <div className="absolute inset-y-0 w-[2px] rounded-full bg-slate-400" style={{ left: `${targetWidth}%` }} />
                  </div>
                  <span className="text-right text-[11px] tabular-nums text-slate-600">
                    {assessed ? `${item.current_proficiency}/5` : <span className="font-medium text-violet-700">Not assessed</span>}
                    <span className="text-slate-400"> / {item.required_proficiency}/5</span>
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 border-t border-slate-100 pt-3 text-[10px] leading-4 text-slate-500">Role requirements are editable prototype reference benchmarks.</p>
        </>
      ) : (
        <EmptyState title={overview?.target_role ? 'No role benchmarks available' : 'No skill-gap data yet'} detail="A comparison appears when your profile has a career goal and the backend has role requirements." />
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
        title="Your Improvement Plan"
        detail={plan ? sourceLabel : 'Your saved learning suggestions'}
        action={<Link to="/roadmap" className="hidden items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 sm:inline-flex">View roadmap <ArrowRight size={14} /></Link>}
      />
      {plan ? (
        <>
          <h3 className="mb-3 text-sm font-bold text-[#102D46]">{plan.title}</h3>
          {priorities.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {priorities.slice(0, 4).map((skill) => <span key={skill} className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-700">{skill}</span>)}
            </div>
          )}
          {goals.length ? (
            <ol className="divide-y divide-slate-100">
              {goals.slice(0, 3).map((goal, index) => (
                <li key={`${goal.week}-${goal.goal}`} className="flex gap-3 py-3 first:pt-0 last:pb-1">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-blue-50 text-[11px] font-bold text-blue-700">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold leading-5 text-slate-800">{goal.goal}</span>
                    <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-slate-500"><CalendarDays size={12} /> Week {goal.week}</span>
                  </span>
                </li>
              ))}
            </ol>
          ) : <EmptyState title="This plan has no weekly goals yet" />}
          {recommendations.length > 0 && <div className="mt-3 rounded-xl border border-violet-100 bg-violet-50/60 p-3"><div className="flex items-center justify-between gap-2"><p className="text-xs font-bold text-violet-950">{recommendations[0].title}</p><span className="rounded-full bg-white px-2 py-1 text-[9px] font-bold uppercase text-violet-800">{recommendations[0].priority}</span></div><p className="mt-1 text-[11px] leading-5 text-slate-600">{recommendations[0].explanation}</p>{recommendations[0].evidence?.length > 0 && <p className="mt-1 text-[10px] text-slate-500">Evidence: {recommendations[0].evidence.slice(0, 2).join(' · ')}</p>}</div>}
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
    <Card className="h-full min-w-0 bg-gradient-to-br from-white to-indigo-50/80 p-4 sm:p-5">
      <CardHeading icon={BriefcaseBusiness} title="Career Goal" detail="Your current direction" />
      {targetRole ? (
        <>
          <h3 className="text-xl font-bold leading-tight tracking-tight text-[#102D46]">{targetRole}</h3>
          <p className="mt-4 text-[11px] font-bold text-slate-700">Required skills</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {requirements.slice(0, 4).map((item) => (
              <span key={item.skill} className="inline-flex items-center gap-1 rounded-lg border border-white bg-white/85 px-2 py-1.5 text-[10px] font-semibold text-slate-700 shadow-sm">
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
      <CardHeading icon={Activity} title="Recent Activity" detail="From your saved records" />
      {activities?.length ? (
        <ul className="divide-y divide-slate-100">
          {activities.slice(0, 4).map((item, index) => (
            <li key={`${item.type}-${item.created_at}-${index}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${index % 2 ? 'bg-violet-50 text-violet-700' : 'bg-blue-50 text-blue-700'}`}><ActivityIcon type={item.type} /></span>
              <span className="min-w-0 flex-1">
                <span className="block line-clamp-2 text-xs font-semibold leading-5 text-slate-800">{item.label}</span>
                <span className="mt-0.5 block text-[10px] text-slate-500">{relativeDate(item.created_at)}</span>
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
