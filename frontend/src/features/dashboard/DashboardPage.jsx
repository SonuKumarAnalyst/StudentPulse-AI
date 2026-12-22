import { ArrowRight, Award, BellRing, CalendarDays, BookOpen, BriefcaseBusiness, Check, Circle, FolderKanban, GraduationCap, Layers3, MessageSquareText, Sparkles, Target } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getApiErrorMessage } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import Card from '../../components/ui/Card'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/Status'
import {
  AcademicPerformanceCard,
  CareerGoalCard,
  ImprovementPlanCard,
  MetricCard,
  ReadinessCard,
  RecentActivityCard,
  SkillGapCard,
} from './DashboardWidgets'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function GettingStarted({ student, dashboard }) {
  const steps = [
    { label: 'Complete your student profile', done: Boolean(student?.degree && student?.course && student?.semester), to: '/profile' },
    { label: 'Add an academic subject and marks', done: dashboard.academic_average_percentage != null, to: '/academics' },
    { label: 'Assess a technical or soft skill', done: dashboard.skills_assessed > 0, to: '/skills' },
    { label: 'Choose a career direction', done: Boolean(dashboard.career_goal), to: '/skills' },
    { label: 'Build your first career roadmap', done: Boolean(dashboard.latest_improvement_plan), to: '/roadmap' },
  ]
  const complete = steps.filter((step) => step.done).length
  if (complete === steps.length) return null

  return (
    <Card className="overflow-hidden border-kiet-teal/15 p-4 sm:p-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(230px,.8fr)_minmax(0,1.2fr)] lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-teal-50 text-kiet-teal"><Sparkles size={16} /></span>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-kiet-teal">Your workspace setup</p>
          </div>
          <h2 className="mt-2 text-lg font-bold tracking-tight text-kiet-navy">Build your student snapshot</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">Insights grow from your own records. Nothing is prefilled with sample achievements.</p>
          <div className="mt-4 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Profile setup progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={complete}>
              <div className="h-full rounded-full bg-kiet-teal transition-[width] duration-500" style={{ width: `${complete / steps.length * 100}%` }} />
            </div>
            <span className="shrink-0 text-xs font-bold tabular-nums text-slate-600">{complete}/{steps.length}</span>
          </div>
        </div>
        <ol className="grid gap-1 sm:grid-cols-2">
          {steps.map((step) => (
            <li key={step.label}>
              <Link to={step.to} className={`group flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal ${step.done ? 'border-teal-100 bg-teal-50/50 text-slate-600' : 'border-slate-100 bg-white text-slate-700 hover:border-kiet-teal/30 hover:bg-teal-50/40'}`}>
                {step.done ? <Check size={15} className="shrink-0 text-kiet-teal" aria-label="Complete" /> : <Circle size={15} className="shrink-0 text-slate-300" aria-label="Not complete" />}
                <span className="min-w-0 flex-1">{step.label}</span>
                {!step.done && <ArrowRight size={13} className="shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5" />}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </Card>
  )
}

export default function DashboardPage() {
  const { student } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [progressError, setProgressError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    Promise.allSettled([
      api.get('/dashboard/summary', { signal: controller.signal }),
      api.get('/progress/summary', { signal: controller.signal }),
    ]).then(([dashboardResult, progressResult]) => {
      if (dashboardResult.status === 'fulfilled') setDashboard(dashboardResult.value.data)
      else if (dashboardResult.reason.name !== 'CanceledError') setError(getApiErrorMessage(dashboardResult.reason, 'Your dashboard could not be loaded.'))
      if (progressResult.status === 'fulfilled') {
        setDashboard((current) => current ? ({ ...current, progress_detail: progressResult.value.data }) : current)
        setProgressError('')
      } else if (progressResult.reason.name !== 'CanceledError') {
        setProgressError(getApiErrorMessage(progressResult.reason, 'Progress history could not be loaded.'))
      }
    })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [refreshKey])

  function retryDashboard() {
    setLoading(true)
    setError('')
    setProgressError('')
    setRefreshKey((key) => key + 1)
  }

  const subjects = dashboard?.academic_performance || []
  const subjectCount = subjects.filter((subject) => subject.percentage !== null && subject.percentage !== undefined).length
  const projectCount = dashboard?.projects_count ?? 0
  const certificationCount = dashboard?.certifications_count ?? 0
  const firstName = student?.full_name?.trim().split(/\s+/)[0] || 'there'
  const [today] = useState(() => new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }))
  const greetingLabel = greeting()
  const nextStep = dashboard
    ? !dashboard.career_goal
      ? { label: 'Choose a career direction', to: '/skills' }
      : !dashboard.latest_improvement_plan
        ? { label: 'Build your learning roadmap', to: '/roadmap' }
        : { label: 'Continue your learning plan', to: '/roadmap' }
    : null

  return (
    <div className="space-y-6 sm:space-y-7">
      <header className="overview-intro grid items-center gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div>
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-kiet-teal">
            <CalendarDays size={17}/>{today}
          </p>
          <h1 className="app-page-title">{greetingLabel}, {firstName}<span className="text-kiet-orange">.</span></h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
            {student?.degree && <span>{student.degree}{student.course ? ` · ${student.course}` : ''}{student.semester ? ` · Semester ${student.semester}` : ''}</span>}
            {dashboard?.career_goal && <span className="inline-flex items-center gap-1.5"><Target size={16}/> {dashboard.career_goal}</span>}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to={nextStep?.to || '/profile'} className="inline-flex min-h-11 items-center gap-2 rounded-control bg-kiet-teal px-4 text-sm font-bold text-white hover:bg-blue-700">
              {nextStep?.label || 'View profile'} <ArrowRight size={16}/>
            </Link>
            <Link to="/career-twin" className="inline-flex min-h-11 items-center gap-2 rounded-control border border-slate-300 bg-white px-4 text-sm font-bold text-kiet-navy hover:border-kiet-teal">
              <Sparkles size={16} className="text-kiet-teal"/> Explore Career Twin
            </Link>
          </div>
        </div>
        {dashboard && <ReadinessCard readiness={dashboard.readiness_score} />}
      </header>

      {dashboard?.is_demo_data && !loading && (
        <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/80 px-3.5 py-2.5 text-xs leading-5 text-blue-900 sm:items-center">
          <BellRing size={15} className="mt-0.5 shrink-0 text-blue-700 sm:mt-0" aria-hidden="true" />
          <span><strong>Demo profile:</strong> These figures come from fictional sample records.</span>
        </div>
      )}

      {!loading && !error && dashboard && <GettingStarted student={student} dashboard={dashboard} />}
      {!loading && !error && dashboard && progressError && (
        <div role="alert" className="flex flex-col gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-xs leading-5 text-orange-950 sm:flex-row sm:items-center sm:justify-between">
          <span>Progress history could not be loaded. Some trend details may be unavailable.</span>
          <button type="button" onClick={retryDashboard} className="min-h-9 self-start rounded-lg border border-orange-300 bg-white px-3 font-semibold text-orange-900 transition hover:bg-orange-100 sm:self-auto">Retry</button>
        </div>
      )}

      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={retryDashboard} /> : dashboard ? (
        <>
          <section aria-label="Progress snapshot" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div><h2 className="text-lg font-bold tracking-tight text-kiet-navy">Progress snapshot</h2><p className="mt-1 text-xs text-slate-500">A quick read from the records saved to your account.</p></div>
              <Link to="/progress" className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-kiet-teal hover:text-kiet-navy">View all progress <ArrowRight size={14} /></Link>
            </div>
            <div className="metric-strip grid grid-cols-2 lg:grid-cols-3">
            <MetricCard
              title="Academic Average"
              value={dashboard.academic_average_percentage == null ? '—' : `${Number(dashboard.academic_average_percentage).toFixed(0)}%`}
              detail={subjectCount ? `Across ${subjectCount} subjects` : 'No marks recorded yet'}
              icon={GraduationCap}
              accent="violet"
            />
            <MetricCard
              title="Skills Assessed"
              value={dashboard.skills_assessed}
              detail={dashboard.skills_assessed
                ? dashboard.progress_detail ? `${dashboard.progress_detail.skills_improved?.length ?? 0} skills improved over time` : 'Progress history unavailable'
                : 'No skills assessed yet'}
              icon={Layers3}
              accent="cyan"
            />
            <MetricCard
              title="Projects"
              value={projectCount}
              detail={`${dashboard.project_status_counts?.completed || 0} completed · ${dashboard.project_status_counts?.in_progress || 0} in progress`}
              icon={FolderKanban}
              accent="indigo"
            />
            <MetricCard title="Certifications" value={certificationCount} detail="Self-reported credentials" icon={Award} accent="violet" />
            <MetricCard title="Roadmap progress" value={dashboard.roadmap_progress?.completion_percentage == null ? '—' : `${dashboard.roadmap_progress.completion_percentage}%`} detail={dashboard.roadmap_progress?.total_tasks ? `${dashboard.roadmap_progress.completed_tasks}/${dashboard.roadmap_progress.total_tasks} tasks completed` : 'No roadmap tasks yet'} icon={BriefcaseBusiness} accent="blue" />
            <MetricCard title="Interview practice" value={dashboard.interview_performance?.average_score == null ? '—' : `${dashboard.interview_performance.average_score}/10`} detail={`${dashboard.interview_performance?.evaluated_session_count || 0} evaluated sessions`} icon={MessageSquareText} accent="indigo" />
        </div>
      </section>

          <section aria-label="Academic performance and skill gaps" className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-7"><AcademicPerformanceCard subjects={subjects} /></div>
            <div className="xl:col-span-5"><SkillGapCard overview={dashboard.skill_gap_overview} /></div>
          </section>

          <section aria-label="Improvement plan and activity" className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-4"><ImprovementPlanCard plan={dashboard.latest_improvement_plan} /></div>
            <div className="xl:col-span-4"><CareerGoalCard dashboard={dashboard} /></div>
            <div className="xl:col-span-4"><RecentActivityCard activities={dashboard.recent_activity} /></div>
          </section>

          <section aria-label="Quick actions" className="space-y-3">
            <div><h2 className="text-lg font-bold tracking-tight text-kiet-navy">Make your next move</h2><p className="mt-1 text-xs text-slate-500">Pick up where you left off or add a new record.</p></div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              <QuickAction to="/academics" label="Review academics" detail="Add marks and subjects" icon={BookOpen} />
              <QuickAction to="/skills" label="Assess a skill" detail="Update your skill profile" icon={Layers3} />
              <QuickAction to="/roadmap" label="Open learning plan" detail="Review roadmap tasks" icon={BriefcaseBusiness} />
              <QuickAction to="/projects" label="Update portfolio" detail="Projects and certifications" icon={FolderKanban} />
              <QuickAction to="/interviews" label="Practice an interview" detail="Build interview confidence" icon={MessageSquareText} />
            </div>
          </section>
        </>
      ) : (
        <EmptyState title="Dashboard data is unavailable" detail="Sign in again or retry the dashboard request." />
      )}
    </div>
  )
}

function QuickAction({ to, label, detail, icon: Icon }) {
  return (
    <Link to={to} className="group flex min-h-[76px] items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3 py-3 shadow-sm transition hover:-translate-y-0.5 hover:border-kiet-teal/30 hover:shadow-panel focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-100">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-50 text-kiet-teal transition group-hover:bg-kiet-teal group-hover:text-white"><Icon size={17} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-kiet-navy">{label}</span>
        <span className="mt-1 block text-xs leading-4 text-slate-500">{detail}</span>
      </span>
      <ArrowRight size={14} className="shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-kiet-teal" />
    </Link>
  )
}
