import PageHeader from '../../components/ui/PageHeader'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, Award, BrainCircuit, BriefcaseBusiness, CheckCircle2, CircleHelp, ExternalLink, RotateCcw, Target, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import api, { getApiErrorMessage } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/Status'

const linkClass = 'font-semibold text-kiet-teal hover:text-kiet-navy hover:underline'

function alignment(gaps, levels) {
  const scores = gaps
    .map((gap) => {
      const level = levels[gap.skill.toLowerCase()]
      return level == null ? null : Math.min(level / gap.required_proficiency, 1) * 100
    })
    .filter((score) => score !== null)
  return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null
}

function levelsFromGaps(gaps) {
  return Object.fromEntries(gaps.filter((gap) => gap.current_proficiency !== null).map((gap) => [gap.skill.toLowerCase(), gap.current_proficiency]))
}

export default function CareerTwinPage() {
  const { setStudent } = useAuth()
  const [profile, setProfile] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [progress, setProgress] = useState(null)
  const [roles, setRoles] = useState([])
  const [assessedSkills, setAssessedSkills] = useState([])
  const [projects, setProjects] = useState([])
  const [certifications, setCertifications] = useState([])
  const [interviews, setInterviews] = useState([])
  const [gapAnalysis, setGapAnalysis] = useState(null)
  const [simulated, setSimulated] = useState({})
  const [roleLoading, setRoleLoading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async (signal) => {
    const results = await Promise.allSettled([
      api.get('/profile/me', { signal }), api.get('/dashboard/summary', { signal }), api.get('/career-roles', { signal }),
      api.get('/skills', { signal }), api.get('/progress/summary', { signal }), api.get('/projects', { signal }),
      api.get('/certifications', { signal }), api.get('/interviews/sessions', { signal }),
    ])
    if (signal?.aborted) return
    const [profileResult, dashboardResult, rolesResult, skillsResult, progressResult, projectsResult, certificationResult, interviewResult] = results
    const coreFailure = results.slice(0, 4).find((result) => result.status === 'rejected')
    if (coreFailure) throw coreFailure.reason
    const nextProfile = profileResult.value.data
    const nextRoles = rolesResult.value.data
    setProfile(nextProfile)
    setDashboard(dashboardResult.value.data)
    setRoles(nextRoles)
    setAssessedSkills(skillsResult.value.data)
    if (progressResult.status === 'fulfilled') setProgress(progressResult.value.data)
    if (projectsResult.status === 'fulfilled') setProjects(projectsResult.value.data)
    if (certificationResult.status === 'fulfilled') setCertifications(certificationResult.value.data)
    if (interviewResult.status === 'fulfilled') setInterviews(interviewResult.value.data)
    const selected = nextRoles.find((role) => role.name.toLowerCase() === (nextProfile.career_goal || '').toLowerCase())
    if (selected) {
      const { data } = await api.get('/skill-gaps', { params: { role_id: selected.id }, signal })
      if (signal?.aborted) return
      setGapAnalysis(data)
      setSimulated(levelsFromGaps(data.gaps))
    } else {
      setGapAnalysis(null)
      setSimulated({})
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    async function refresh() {
      try {
        await load(controller.signal)
      } catch (requestError) {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Career Twin data could not be loaded.'))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    refresh()
    return () => controller.abort()
  }, [load])

  async function chooseRole(event) {
    const roleId = event.target.value
    const role = roles.find((item) => String(item.id) === roleId)
    setRoleLoading(true); setError('')
    try {
      const { data: nextProfile } = await api.patch('/profile/me', { career_goal: role?.name || null })
      setProfile(nextProfile)
      setStudent(nextProfile)
      if (role) {
        const { data } = await api.get('/skill-gaps', { params: { role_id: role.id } })
        setGapAnalysis(data)
        setSimulated(levelsFromGaps(data.gaps))
      } else {
        setGapAnalysis(null); setSimulated({})
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The selected career role could not be saved.'))
    } finally { setRoleLoading(false) }
  }

  const gaps = useMemo(() => gapAnalysis?.gaps || [], [gapAnalysis])
  const actualLevels = useMemo(() => Object.fromEntries(gaps.map((gap) => [gap.skill.toLowerCase(), gap.current_proficiency])), [gaps])
  const actualAlignment = useMemo(() => alignment(gaps, actualLevels), [gaps, actualLevels])
  const hypotheticalAlignment = useMemo(() => alignment(gaps, simulated), [gaps, simulated])
  const suppliedCount = gaps.filter((gap) => simulated[gap.skill.toLowerCase()] !== undefined).length
  const remaining = gaps.filter((gap) => {
    const level = simulated[gap.skill.toLowerCase()]
    return level !== undefined && level < gap.required_proficiency
  })
  const selectedRole = roles.find((role) => role.name.toLowerCase() === (profile?.career_goal || '').toLowerCase())
  const academic = dashboard?.academic_average_percentage
  const readiness = dashboard?.readiness_score?.score

  if (loading) return <LoadingState label="Loading your Career Twin…" />
  if (error && !dashboard) return <ErrorState message={error} onRetry={() => { setLoading(true); setError(''); load().catch((err) => setError(getApiErrorMessage(err, 'Career Twin data could not be loaded.'))).finally(() => setLoading(false)) }} />

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title="Career Twin" description="Explore how changes to your skills could affect your role alignment.">
        {selectedRole && gaps.length > 0 && <a href="#simulator" className="inline-flex min-h-11 items-center gap-2 rounded-control bg-kiet-teal px-4 text-sm font-bold text-white hover:bg-blue-700"><BrainCircuit size={17}/> Try the simulator</a>}
      </PageHeader>

      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div><p className="text-xs font-bold uppercase tracking-[.16em] text-kiet-teal">Your career direction</p><h2 className="mt-1 text-lg font-bold text-kiet-navy">{selectedRole ? selectedRole.name : 'Choose a career goal'}</h2><p className="mt-1 text-xs text-slate-500">The benchmark and simulator follow this saved profile goal.</p></div>
        <label className="w-full sm:w-[320px]"><span className="mb-1.5 block text-xs font-semibold text-slate-600">Career role</span><select value={selectedRole?.id || ''} onChange={chooseRole} disabled={roleLoading} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/15 disabled:opacity-60"><option value="">Select a target role</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label>
      </Card>

      <section className="metric-strip grid sm:grid-cols-2 xl:grid-cols-5" aria-label="Career Twin overview">
        <Metric label="Indicative readiness" value={readiness == null ? '—' : `${readiness}/100`} detail="Existing dashboard score" icon={TrendingUp} />
        <Metric label="Skills assessed" value={assessedSkills.length} detail="Saved assessments" icon={Target} />
        <Metric label="Projects" value={dashboard?.projects_count ?? '—'} detail="Portfolio records" icon={BriefcaseBusiness} />
        <Metric label="Certifications" value={dashboard?.certifications_count ?? '—'} detail="Self-reported" icon={Award} />
        <Metric label="Roadmap completion" value={dashboard?.roadmap_progress?.completion_percentage == null ? '—' : `${dashboard.roadmap_progress.completion_percentage}%`} detail={dashboard?.roadmap_progress?.total_tasks ? `${dashboard.roadmap_progress.completed_tasks}/${dashboard.roadmap_progress.total_tasks} tasks` : 'No tasks yet'} icon={CheckCircle2} />
      </section>

      {!selectedRole ? <Card className="p-5"><EmptyState title="Choose a career role to unlock your twin" detail="Select a role above or visit Skill Gap Analysis to manage your career direction." /><div className="mt-4 text-center"><Link className={linkClass} to="/skills">Open Skill Gap Analysis <ArrowRight className="inline" size={14} /></Link></div></Card> : <>
        <section className="grid gap-4 xl:grid-cols-12">
          <Card className="min-w-0 p-4 sm:p-5 xl:col-span-7"><div className="mb-4"><h2 className="text-[15px] font-bold text-kiet-navy">Career skill alignment</h2><p className="mt-1 text-xs text-slate-500">{gapAnalysis?.benchmark_note || 'Role benchmark requirements on the 1–5 proficiency scale.'}</p></div>{gaps.length ? <div className="h-[320px] min-w-0"><ResponsiveContainer width="100%" height="100%"><BarChart data={gaps} layout="vertical" margin={{ left: 0, right: 12 }}><CartesianGrid stroke="#E4EAEE" strokeDasharray="3 5" horizontal={false} /><XAxis type="number" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fontSize: 12 }} /><YAxis type="category" dataKey="skill" width={104} tick={{ fontSize: 12 }} /><Tooltip formatter={(value, name) => [value == null ? 'Not assessed' : `${value}/5`, name]} /><Legend iconType="circle" iconSize={9} /><Bar dataKey="current_proficiency" name="Current" fill="#087E83" radius={[0, 5, 5, 0]} maxBarSize={15} /><Bar dataKey="required_proficiency" name="Required" fill="#F47735" radius={[0, 5, 5, 0]} maxBarSize={15} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No requirements available" detail="This role does not have benchmark requirements yet." />}</Card>
          <Card className="p-4 sm:p-5 xl:col-span-5"><h2 className="text-[15px] font-bold text-kiet-navy">Requirement details</h2>{gaps.length ? <ul className="mt-3 space-y-2">{gaps.map((gap) => <RequirementRow key={gap.skill} gap={gap} />)}</ul> : <EmptyState title="No benchmark data" />}</Card>
        </section>

        <Simulator gaps={gaps} simulated={simulated} actualAlignment={actualAlignment} hypotheticalAlignment={hypotheticalAlignment} suppliedCount={suppliedCount} remaining={remaining} onChange={(skill, value) => setSimulated((current) => ({ ...current, [skill.toLowerCase()]: value }))} onReset={() => setSimulated(levelsFromGaps(gaps))} />
      </>}

      <Evidence dashboard={dashboard} progress={progress} projects={projects} certifications={certifications} interviews={interviews} academic={academic} skills={assessedSkills} />
      <NextActions gaps={gaps} progress={progress} projects={projects} interviews={interviews} selectedRole={selectedRole} />
    </div>
  )
}

function Metric({ label, value, detail, icon: Icon }) {
  return <Card className="p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-kiet-navy">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div><span className="grid size-9 place-items-center rounded-xl bg-teal-50 text-kiet-teal"><Icon size={18} /></span></div></Card>
}

function RequirementRow({ gap }) {
  const status = gap.current_proficiency == null ? 'Not Assessed' : gap.current_proficiency >= gap.required_proficiency ? 'Strong' : 'Needs Improvement'
  const color = status === 'Strong' ? 'text-emerald-700 bg-emerald-50' : status === 'Not Assessed' ? 'text-slate-600 bg-slate-100' : 'text-orange-700 bg-orange-50'
  return <li className="rounded-xl border border-slate-100 px-3 py-2.5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-700">{gap.skill}</span><span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${color}`}>{status}</span></div><p className="mt-1 text-xs text-slate-500">{gap.current_proficiency == null ? 'Current: Not assessed' : `Current: ${gap.current_proficiency}/5`} · Required: {gap.required_proficiency}/5{gap.current_proficiency != null && ` · Difference: ${gap.current_proficiency - gap.required_proficiency}`}</p></li>
}

function Simulator({ gaps, simulated, actualAlignment, hypotheticalAlignment, suppliedCount, remaining, onChange, onReset }) {
  const targetCount = gaps.length
  const metCount = gaps.filter((gap) => simulated[gap.skill.toLowerCase()] >= gap.required_proficiency).length
  return <Card id="simulator" className="p-4 sm:p-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-kiet-orange-strong">Interactive simulator</p><h2 className="mt-1 text-xl font-bold text-kiet-navy">What if I improve my skills?</h2><p className="mt-1 text-xs leading-5 text-slate-500">Adjust temporary levels to explore hypothetical skill alignment. Nothing here is saved or used to change readiness.</p></div><Button variant="secondary" onClick={onReset}><RotateCcw size={15} /> Reset simulation</Button></div>{gaps.length ? <><div aria-live="polite" className="mt-5 grid gap-3 sm:grid-cols-3"><Result label="Current alignment" value={actualAlignment == null ? '—' : `${actualAlignment.toFixed(1)}%`} detail={`${gaps.filter((gap) => gap.current_proficiency != null).length} assessed`} /><Result label="Hypothetical alignment" value={hypotheticalAlignment == null ? '—' : `${hypotheticalAlignment.toFixed(1)}%`} detail={`${suppliedCount} assessed or simulated`} accent /><Result label="Targets met" value={`${metCount}/${targetCount}`} detail={`${remaining.length} supplied levels below target`} /></div><div className="mt-5 grid gap-x-6 gap-y-4 md:grid-cols-2">{gaps.map((gap) => { const key = gap.skill.toLowerCase(); const value = simulated[key]; return <label key={gap.skill} className="block rounded-xl border border-slate-100 p-3"><div className="flex justify-between gap-3 text-xs"><span className="font-semibold text-slate-700">{gap.skill}</span><span className="font-bold text-kiet-teal">{value == null ? 'Not supplied' : `${value}/5`} · target {gap.required_proficiency}/5</span></div><input className="mt-3 w-full accent-[#087E83]" type="range" min="1" max="5" step="1" value={value ?? 1} onChange={(event) => onChange(gap.skill, Number(event.target.value))} aria-label={`Hypothetical proficiency for ${gap.skill}`} /><div className="mt-1 flex justify-between text-xs text-slate-500" aria-hidden="true">{[1, 2, 3, 4, 5].map(level => <span key={level}>{level}</span>)}</div></label> })}</div><p className="mt-4 flex items-start gap-2 text-xs text-slate-500"><CircleHelp size={15} className="mt-0.5 shrink-0 text-kiet-teal" /> Hypothetical skill alignment is a benchmark comparison, not placement probability or an employability prediction.</p></> : <div className="mt-5"><EmptyState title="No role requirements to simulate" detail="Choose a role with benchmark skills." /></div>}</Card>
}

function Result({ label, value, detail, accent = false }) {
  return <div className={`rounded-xl p-3 ${accent ? 'bg-teal-50' : 'bg-slate-50'}`}><p className="text-xs font-semibold text-slate-500">{label}</p><p className={`mt-1 text-2xl font-bold ${accent ? 'text-kiet-teal' : 'text-kiet-navy'}`}>{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>
}

function Evidence({ dashboard, progress, projects, certifications, interviews, academic, skills }) {
  const counts = progress?.project_counts || dashboard?.project_status_counts
  const technical = skills.filter((skill) => skill.category === 'technical').length
  const soft = skills.filter((skill) => skill.category === 'soft').length
  return <section><div className="mb-3"><h2 className="text-lg font-bold text-kiet-navy">Evidence snapshot</h2><p className="mt-1 text-xs text-slate-500">Only records saved to your account are shown here.</p></div><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3"><EvidenceCard title="Academic performance" value={academic == null ? 'No academic average' : `${Number(academic).toFixed(1)}%`} detail={academic == null ? 'Add marks to see actual performance.' : 'From saved academic records.'} to="/academics" /><EvidenceCard title="Projects" value={projects.length ? `${projects.length} saved` : 'No projects yet'} detail={counts ? `${counts.completed} completed · ${counts.in_progress} in progress` : 'Portfolio evidence is empty.'} to="/projects" /><EvidenceCard title="Certifications" value={certifications.length ? `${certifications.length} entered` : 'No certifications yet'} detail="Self-reported credentials; not independently verified." to="/projects#certifications" /><EvidenceCard title="Interview practice" value={interviews.length ? `${interviews.length} sessions` : 'No sessions yet'} detail={dashboard?.interview_performance?.evaluated_session_count ? `${dashboard.interview_performance.evaluated_session_count} evaluated sessions` : 'Practice activity has not been recorded.'} to="/interviews" /><EvidenceCard title="Roadmap progress" value={dashboard?.roadmap_progress?.completion_percentage == null ? 'No roadmap tasks' : `${dashboard.roadmap_progress.completion_percentage}% complete`} detail="Based on saved roadmap tasks." to="/roadmap" /><EvidenceCard title="Skill assessments" value={skills.length ? `${skills.length} assessed` : 'No skills assessed'} detail={skills.length ? `${technical} technical · ${soft} soft · self-assessed, not verified` : 'Add technical or soft skills to compare them.'} to="/skills" /></div></section>
}

function EvidenceCard({ title, value, detail, to }) {
  return <Card className="p-4"><h3 className="text-xs font-bold text-kiet-navy">{title}</h3><p className="mt-2 text-lg font-bold text-kiet-navy">{value}</p><p className="mt-1 min-h-8 text-xs leading-4 text-slate-500">{detail}</p><Link to={to} className={`mt-3 inline-flex items-center gap-1 text-xs ${linkClass}`}>Open workspace <ExternalLink size={12} /></Link></Card>
}

function NextActions({ gaps, progress, projects, interviews, selectedRole }) {
  const actions = []
  gaps.filter((gap) => gap.current_proficiency == null).slice(0, 2).forEach((gap) => actions.push({ label: `Assess ${gap.skill}`, detail: 'Add a current level for this role requirement.', to: '/skills' }))
  gaps.filter((gap) => gap.current_proficiency != null && gap.current_proficiency < gap.required_proficiency).slice(0, 2).forEach((gap) => actions.push({ label: `Improve ${gap.skill}`, detail: `${gap.required_proficiency - gap.current_proficiency} level${gap.required_proficiency - gap.current_proficiency === 1 ? '' : 's'} below the benchmark.`, to: '/roadmap' }))
  if (!projects.some((project) => project.status === 'completed')) actions.push({ label: 'Add a project that demonstrates your skills', detail: 'Build concrete portfolio evidence for your target role.', to: '/projects' })
  if ((progress?.pending_task_count || 0) > 0) actions.push({ label: 'Complete a pending roadmap task', detail: `${progress.pending_task_count} saved task${progress.pending_task_count === 1 ? '' : 's'} still pending.`, to: '/roadmap' })
  if (!interviews.length && selectedRole) actions.push({ label: 'Practise an interview', detail: `Prepare for ${selectedRole.name} with a saved practice session.`, to: '/interviews' })
  return <Card className="p-4 sm:p-5"><h2 className="text-lg font-bold text-kiet-navy">Next best actions</h2><p className="mt-1 text-xs text-slate-500">Explainable suggestions prioritized from your missing and incomplete records.</p>{actions.length ? <ul className="mt-4 grid gap-2 md:grid-cols-2">{actions.slice(0, 6).map((action) => <li key={action.label}><Link to={action.to} className="group flex h-full items-start gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-kiet-teal/30 hover:bg-teal-50/40"><span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-orange-50 text-kiet-orange"><ArrowRight size={14} /></span><span><span className="block text-xs font-bold text-slate-700">{action.label}</span><span className="mt-1 block text-xs leading-4 text-slate-500">{action.detail}</span></span></Link></li>)}</ul> : <EmptyState title="You are caught up" detail="No priority actions can be derived from the records currently available." />}</Card>
}
