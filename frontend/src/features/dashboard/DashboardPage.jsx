import { ArrowRight, Award, BellRing, BookOpen, BriefcaseBusiness, Check, Circle, FolderKanban, GraduationCap, Home, Layers3, MessageSquareText, Plus, UserRound } from 'lucide-react'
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
    { label: 'Add an academic subject and marks', done: dashboard.academic_average_percentage !== null, to: '/academics' },
    { label: 'Assess a technical or soft skill', done: dashboard.skills_assessed > 0, to: '/skills' },
    { label: 'Choose a career direction', done: Boolean(dashboard.career_goal), to: '/skills' },
    { label: 'Build your first career roadmap', done: Boolean(dashboard.latest_improvement_plan), to: '/roadmap' },
  ]
  const complete = steps.filter((step) => step.done).length
  if (complete === steps.length) return null

  return <Card className="overflow-hidden border-kiet-teal/15 p-4 sm:p-5"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-start"><div className="max-w-md"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-kiet-teal">A good place to start</p><h2 className="mt-1.5 text-lg font-bold tracking-tight text-kiet-navy">Make this workspace yours</h2><p className="mt-1 text-xs leading-5 text-slate-500">Add your own information to unlock insights. These steps use your saved records; nothing is prefilled with sample achievements.</p><div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Profile setup progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={complete}><div className="h-full rounded-full bg-gradient-to-r from-kiet-teal to-kiet-orange transition-[width] duration-700" style={{ width: `${complete / steps.length * 100}%` }} /></div><p className="mt-1.5 text-[10px] font-semibold text-slate-500">{complete} of {steps.length} setup steps complete</p></div><ol className="grid flex-1 gap-1 sm:grid-cols-2">{steps.map((step) => <li key={step.label}><Link to={step.to} className="group flex min-h-10 items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal">{step.done ? <Check size={16} className="shrink-0 text-kiet-teal" aria-label="Complete" /> : <Circle size={15} className="shrink-0 text-slate-300" aria-label="Not complete" />}<span className="min-w-0 flex-1">{step.label}</span>{!step.done && <ArrowRight size={13} className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />}</Link></li>)}</ol></div></Card>
}

export default function DashboardPage() {
  const { student } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    Promise.allSettled([
      api.get('/dashboard/summary', { signal: controller.signal }),
      api.get('/progress/summary', { signal: controller.signal }),
    ]).then(([dashboardResult, progressResult]) => {
      if (dashboardResult.status === 'fulfilled') setDashboard(dashboardResult.value.data)
      else if (dashboardResult.reason.name !== 'CanceledError') setError(getApiErrorMessage(dashboardResult.reason, 'Your dashboard could not be loaded.'))
      if (progressResult.status === 'fulfilled') setDashboard((current) => current ? ({ ...current, progress_detail: progressResult.value.data }) : current)
    })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [refreshKey])

  function retryDashboard() {
    setLoading(true)
    setError('')
    setRefreshKey((key) => key + 1)
  }

  const subjects = dashboard?.academic_performance || []
  const subjectCount = subjects.filter((subject) => subject.percentage !== null && subject.percentage !== undefined).length
  const projectCount = Number(dashboard?.projects_count || 0)
  const certificationCount = Number(dashboard?.certifications_count || 0)
  const firstName = student?.full_name?.trim().split(/\s+/)[0] || 'there'

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="relative isolate flex flex-col justify-between gap-4 overflow-hidden rounded-2xl bg-kiet-deep px-5 py-5 text-white shadow-[0_12px_32px_rgba(11,32,53,0.18)] sm:flex-row sm:items-end sm:px-7 sm:py-6">
        <img src="/images/kiet-campus.jpg" alt="" aria-hidden="true" className="absolute inset-y-0 right-0 z-0 h-full w-[72%] object-cover object-center opacity-45 sm:w-[58%]" />
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-kiet-deep via-kiet-deep/90 to-kiet-deep/35" />
        <div className="relative z-20">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold text-white/75">
            <Home size={14} aria-hidden="true" /> <span>KIET University</span> <span className="text-white/40">/</span> <span className="text-white">Overview</span>
          </div>
          <h1 className="text-[29px] font-bold leading-tight tracking-tight text-white sm:text-[35px]">{greeting()}, {firstName} <span aria-hidden="true">👋</span></h1>
          <p className="mt-1.5 text-sm text-white/75 sm:text-[15px]">Your student success snapshot, grounded in your saved records.</p>
          <p className="mt-3 text-[10px] font-medium tracking-wide text-white/70">Independent student innovation project · KIET University context</p>
        </div>
        <Link to="/profile" className="relative z-20 inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-white/25 bg-white/95 px-3.5 text-xs font-semibold text-kiet-navy shadow-sm transition hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-300/50 sm:self-auto">
          <UserRound size={16} aria-hidden="true" /> View profile <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </header>

      {dashboard?.is_demo_data && !loading && (
        <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/80 px-3.5 py-2.5 text-xs leading-5 text-blue-900 sm:items-center">
          <BellRing size={15} className="mt-0.5 shrink-0 text-blue-700 sm:mt-0" aria-hidden="true" />
          <span><strong>Demo profile:</strong> dashboard values below come from clearly identified fictional sample records.</span>
        </div>
      )}

      {!loading && !error && dashboard && <GettingStarted student={student} dashboard={dashboard} />}

      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={retryDashboard} /> : dashboard ? (
        <>
          <section aria-label="Student success metrics" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 xl:gap-4">
            <ReadinessCard readiness={dashboard.readiness_score} />
            <MetricCard
              title="Academic Average"
              value={dashboard.academic_average_percentage === null ? '—' : `${Number(dashboard.academic_average_percentage).toFixed(0)}%`}
              detail={subjectCount ? `Across ${subjectCount} subjects` : 'No marks recorded yet'}
              icon={GraduationCap}
              accent="violet"
            />
            <MetricCard
              title="Skills Assessed"
              value={dashboard.skills_assessed}
              detail={dashboard.skills_assessed ? `${dashboard.progress_detail?.skills_improved?.length || 0} skills improved over time` : 'No skills assessed yet'}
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
          </section>

          <section aria-label="Academic performance and skill gaps" className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-7"><AcademicPerformanceCard subjects={subjects} /></div>
            <div className="xl:col-span-5"><SkillGapCard overview={dashboard.skill_gap_overview} /></div>
          </section>

          <section aria-label="Improvement plan and activity" className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-6"><ImprovementPlanCard plan={dashboard.latest_improvement_plan} /></div>
            <div className="xl:col-span-3"><CareerGoalCard dashboard={dashboard} /></div>
            <div className="xl:col-span-3"><RecentActivityCard activities={dashboard.recent_activity} /></div>
          </section>

          <section aria-label="Quick actions" className="space-y-3">
            <div><h2 className="text-lg font-bold text-[#102D46]">Quick actions</h2><p className="mt-1 text-xs text-slate-500">Go straight to a student workspace.</p></div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
              <QuickAction to="/academics" label="Add academic record" icon={BookOpen} />
              <QuickAction to="/skills" label="Assess a skill" icon={Layers3} />
              <QuickAction to="/roadmap" label="Generate roadmap" icon={BriefcaseBusiness} />
              <QuickAction to="/projects" label="Add project" icon={FolderKanban} />
              <QuickAction to="/projects" label="Add certification" icon={Award} />
              <QuickAction to="/interviews" label="Start interview practice" icon={Plus} />
            </div>
          </section>

          {dashboard.readiness_score?.missing_components?.length > 0 && (
            <Card className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <p className="text-xs font-bold text-slate-800">Readiness score data coverage</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">Some components are not included until matching records are available.</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {dashboard.readiness_score.missing_components.map((component) => (
                  <span key={component} className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{component.replaceAll('_', ' ')}</span>
                ))}
              </div>
            </Card>
          )}
        </>
      ) : (
        <EmptyState title="Dashboard data is unavailable" detail="Sign in again or retry the dashboard request." />
      )}
    </div>
  )
}

function QuickAction({ to, label, icon: Icon }) {
  return <Link to={to} className="flex min-h-12 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700"><Icon size={16} /></span><span className="min-w-0">{label}</span><ArrowRight size={14} className="ml-auto shrink-0 text-slate-400" /></Link>
}
