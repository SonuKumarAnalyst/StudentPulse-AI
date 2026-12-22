import PageHeader from '../../components/ui/PageHeader'
import Modal from '../../components/ui/Modal'
import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowRight, BookOpen, BrainCircuit, Check, CheckCircle2, ChevronDown, Circle, Clock3, ExternalLink, Flag, Lightbulb, ListChecks, RefreshCw, Search, Sparkles, Target, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import api, { getApiErrorMessage } from '../../api/client'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import { EmptyState, ErrorState, LoadingState, SuccessNotice } from '../../components/ui/Status'

function completion(tasks) {
  if (!tasks.length) return 0
  return Math.round(tasks.filter((task) => task.is_completed).length / tasks.length * 100)
}

function weekNumber(task) {
  const match = task.title.match(/^Week\s+(\d+):/i)
  return match ? Number(match[1]) : null
}

function sourceLabel(source) {
  if (source === 'gemini') return 'AI-generated plan'
  if (source === 'demo') return 'Rule-based demo plan'
  return 'Saved learning plan'
}

function formatDueDate(value) {
  if (!value) return ''
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

function ResourceList({ items }) {
  if (!items?.length) return <p className="text-xs text-slate-500">No resources listed for this stage.</p>
  return (
    <ul className="space-y-2">
      {items.map((resource, index) => {
        let safeUrl = null
        try {
          const parsed = new URL(resource)
          if (parsed.protocol === 'https:' || parsed.protocol === 'http:') safeUrl = parsed.href
        } catch {
          safeUrl = null
        }
        return (
          <li key={`${resource}-${index}`} className="flex items-start gap-2 text-xs leading-5 text-slate-600">
            <BookOpen size={14} className="mt-0.5 shrink-0 text-kiet-teal" aria-hidden="true" />
            {safeUrl
              ? <a href={safeUrl} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1 font-medium text-kiet-teal underline decoration-teal-200 underline-offset-2 hover:text-kiet-navy">
                <span className="break-all">{resource}</span><ExternalLink size={11} className="shrink-0" />
              </a>
              : <span className="min-w-0 break-words">{resource}</span>}
          </li>
        )
      })}
    </ul>
  )
}

function InfoList({ title, items, fallback }) {
  if (!items?.length) {
    return fallback ? <div><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">{title}</h3><p className="mt-1.5 text-xs leading-5 text-slate-500">{fallback}</p></div> : null
  }
  return (
    <div>
      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">{title}</h3>
      <ul className="mt-2 space-y-1.5">
        {items.map((item, index) => <li key={`${index}-${item}`} className="flex items-start gap-2 text-xs leading-5 text-slate-600"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-kiet-teal" />{item}</li>)}
      </ul>
    </div>
  )
}

function TaskDetailDialog({ task, stage, saving, onClose, onToggle }) {
  if (!task) return null
  const dueDate = formatDueDate(task.due_date)

  return (
    <Modal onClose={onClose} busy={saving} aria-labelledby="roadmap-task-title" className="w-[672px] rounded-panel">
      <section className="overflow-hidden rounded-panel bg-white">
        <div className="relative isolate overflow-hidden bg-kiet-navy px-5 py-5 text-white sm:px-7 sm:py-6">
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(112deg,#0b2035_0%,#102d46_72%,#087e83_145%)]" aria-hidden="true" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[.13em] text-white/60">{stage ? `Stage ${stage.week}` : 'Roadmap task'}{task.category ? ` · ${task.category}` : ''}</p>
              <h2 id="roadmap-task-title" className="mt-2 break-words text-lg font-bold leading-6 sm:text-xl">{task.title.replace(/^Week\s+\d+:\s*/i, '')}</h2>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${task.is_completed ? 'bg-teal-100 text-teal-900' : 'bg-white/10 text-white'}`}>
                  {task.is_completed ? <CheckCircle2 size={12} /> : <Circle size={12} />}{task.is_completed ? 'Completed' : 'In progress'}
                </span>
                {dueDate && <span className="inline-flex items-center gap-1.5 text-white/75"><Clock3 size={12} />Due {dueDate}</span>}
                {task.priority && <span className="rounded-full border border-white/20 px-2.5 py-1 capitalize text-white/75">{task.priority} priority</span>}
              </div>
            </div>
            <button type="button" onClick={onClose} disabled={saving} aria-label="Close task details" className="grid size-9 shrink-0 place-items-center rounded-lg text-white/75 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50"><X size={18} /></button>
          </div>
        </div>

        <div className="max-h-[min(70vh,620px)] space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Task details</h3>
            {task.description
              ? <p className="mt-2 whitespace-pre-line rounded-xl border border-slate-100 bg-slate-50/80 p-4 text-xs leading-6 text-slate-700">{task.description}</p>
              : <p className="mt-2 text-xs leading-5 text-slate-500">No additional description was included with this task.</p>}
          </div>

          {stage && <div className="grid gap-4 sm:grid-cols-2">
            <InfoList title="Learning objectives" items={stage.learning_objectives?.length ? stage.learning_objectives : [stage.goal]} />
            <InfoList title="Topics to study" items={stage.topics_to_study} fallback="No topics listed for this stage." />
            <InfoList title="Practical activities" items={stage.practical_activities} fallback="No practical activities listed for this stage." />
            <div><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Recommended resources</h3><div className="mt-2"><ResourceList items={stage.recommended_resources} /></div></div>
          </div>}

          {stage?.expected_outcome && <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-teal-900"><Target size={13} />Stage outcome</p>
            <p className="mt-1.5 text-xs leading-5 text-teal-950/80">{stage.expected_outcome}</p>
          </div>}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Close details</Button>
          <Button type="button" onClick={() => onToggle(task)} disabled={saving}>
            {saving ? <RefreshCw size={15} className="animate-spin" /> : task.is_completed ? <Circle size={15} /> : <Check size={15} />}
            {saving ? 'Saving progress…' : task.is_completed ? 'Mark as in progress' : 'Mark task complete'}
          </Button>
        </div>
      </section>
    </Modal>
  )
}

function TaskRow({ task, stage, saving, onOpen, onToggle }) {
  const dueDate = formatDueDate(task.due_date)
  return (
    <li className={`rounded-xl border transition duration-150 ${task.is_completed ? 'border-teal-100 bg-teal-50/35' : 'border-slate-100 bg-white hover:border-kiet-teal/25 hover:shadow-sm'}`}>
      <div className="flex items-start gap-3 p-3 sm:p-3.5">
        <button
          type="button"
          onClick={() => onToggle(task)}
          disabled={saving}
          aria-label={task.is_completed ? `Mark ${task.title} in progress` : `Mark ${task.title} complete`}
          aria-pressed={task.is_completed}
          className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${task.is_completed ? 'border-kiet-teal bg-kiet-teal text-white' : 'border-slate-300 bg-white text-transparent hover:border-kiet-teal'}`}
        >
          {saving ? <RefreshCw size={12} className="animate-spin text-kiet-teal" /> : <Check size={13} />}
        </button>
        <button type="button" onClick={() => onOpen(task, stage)} className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal focus-visible:ring-offset-2">
          <span className={`block break-words text-xs font-bold leading-5 ${task.is_completed ? 'text-teal-900' : 'text-kiet-navy'}`}>{task.title.replace(/^Week\s+\d+:\s*/i, '')}</span>
          {task.description && <span className="mt-1 line-clamp-2 block whitespace-pre-line text-xs leading-4 text-slate-500">{task.description}</span>}
          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
            {task.category && <span className="capitalize">{task.category}</span>}
            {dueDate && <span className="inline-flex items-center gap-1"><Clock3 size={11} />Due {dueDate}</span>}
            <span className="inline-flex items-center gap-1 text-kiet-teal">Open details <ArrowRight size={10} /></span>
          </span>
        </button>
      </div>
    </li>
  )
}

function StageCard({ stage, tasks, visibleTasks, expanded, savingTaskIds, onToggleOpen, onOpenTask, onToggleTask }) {
  const completedCount = tasks.filter((task) => task.is_completed).length
  const stageComplete = tasks.length > 0 && completedCount === tasks.length
  const stageProgress = completion(tasks)

  return (
    <article className={`learning-stage relative rounded-2xl border bg-white transition ${stageComplete ? 'border-teal-200' : 'border-slate-200/80'}`}>
      <button type="button" onClick={onToggleOpen} aria-expanded={expanded} className="flex w-full items-start gap-3 p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-kiet-teal sm:gap-4 sm:p-5">
        <span className={`relative z-10 grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold ${stageComplete ? 'bg-teal-100 text-teal-900' : 'bg-slate-100 text-kiet-navy'}`}>
          {stageComplete ? <CheckCircle2 size={18} /> : String(stage.week).padStart(2, '0')}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Stage {stage.week}</span>
            {stageComplete && <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800">Stage complete</span>}
            {!tasks.length && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">No trackable tasks</span>}
          </span>
          <span className="mt-1 block break-words text-sm font-bold leading-5 text-kiet-navy">{stage.goal}</span>
          <span className="mt-1.5 block text-xs leading-4 text-slate-500">{stage.skills_to_develop?.length ? stage.skills_to_develop.join(' · ') : 'Learning stage'}{tasks.length ? ` · ${completedCount} of ${tasks.length} tasks complete` : ''}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2 pt-1">
          {tasks.length > 0 && <span className="hidden text-xs font-bold tabular-nums text-slate-500 sm:inline">{stageProgress}%</span>}
          <ChevronDown size={17} className={`text-slate-500 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
        </span>
      </button>

      {tasks.length > 0 && <div className="px-4 pb-3 sm:px-5">
        <div className="h-1 overflow-hidden rounded-full bg-slate-100" role="meter" aria-label={`Stage ${stage.week} task completion`} aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={completedCount} aria-valuetext={`${completedCount} of ${tasks.length} tasks complete`}>
          <span className={`block h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none ${stageComplete ? 'bg-kiet-teal' : 'bg-kiet-orange'}`} style={{ width: `${stageProgress}%` }} />
        </div>
      </div>}

      {expanded && <div className="space-y-4 border-t border-slate-100 px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <InfoList title="Learning objectives" items={stage.learning_objectives?.length ? stage.learning_objectives : [stage.goal]} />
          <InfoList title="Topics to study" items={stage.topics_to_study} fallback="No topics listed for this stage." />
          <InfoList title="Practical activities" items={stage.practical_activities} fallback="No practical activities listed for this stage." />
          <div><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Learning resources</h3><div className="mt-2"><ResourceList items={stage.recommended_resources} /></div></div>
        </div>
        {stage.expected_outcome && <div className="rounded-xl border border-teal-100 bg-teal-50/55 px-3.5 py-3"><p className="text-xs font-bold uppercase tracking-wide text-teal-900">Expected outcome</p><p className="mt-1 text-xs leading-5 text-teal-950/80">{stage.expected_outcome}</p></div>}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Trackable tasks</h3><span className="text-xs font-semibold text-slate-500">{tasks.length} task{tasks.length === 1 ? '' : 's'}</span></div>
          {visibleTasks.length
            ? <ul className="space-y-2">{visibleTasks.map((task) => <TaskRow key={task.id} task={task} stage={stage} saving={savingTaskIds.has(task.id)} onOpen={onOpenTask} onToggle={onToggleTask} />)}</ul>
            : <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500">This learning stage has guidance but no saved task to mark complete.</p>}
        </div>
      </div>}
    </article>
  )
}

function MiniStat({ label, value }) {
  return <div className="min-w-0 rounded-xl border border-white/80 bg-white/90 px-3 py-2.5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 break-words text-xs font-bold text-kiet-navy">{value}</p></div>
}

function AnalysisList({ title, items }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <h3 className="text-xs font-bold text-slate-700">{title}</h3>
      {items?.length
        ? <ul className="mt-2 space-y-1.5">{items.map((item, index) => <li key={`${index}-${item}`} className="flex gap-1.5 text-xs leading-4 text-slate-600"><span className="text-kiet-teal">•</span>{item}</li>)}</ul>
        : <p className="mt-2 text-xs text-slate-500">No records indicate this yet.</p>}
    </div>
  )
}

export default function CareerRoadmapPage() {
  const [profile, setProfile] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [plans, setPlans] = useState([])
  const [plan, setPlan] = useState(null)
  const [tasks, setTasks] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [generatingDemo, setGeneratingDemo] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [taskFilter, setTaskFilter] = useState('all')
  const [taskSearch, setTaskSearch] = useState('')
  const [expandedStages, setExpandedStages] = useState({})
  const [selectedTaskId, setSelectedTaskId] = useState(null)
  const [savingTaskIds, setSavingTaskIds] = useState(() => new Set())

  async function loadPlanDetails(planId) {
    const [{ data: planData }, { data: taskData }, { data: recommendationData }] = await Promise.all([
      api.get(`/roadmaps/${planId}`),
      api.get(`/roadmaps/${planId}/tasks`),
      api.get('/ai/recommendations', { params: { plan_id: planId } }),
    ])
    setPlan(planData)
    setTasks(taskData)
    setRecommendations(recommendationData.recommendations || [])
  }

  useEffect(() => {
    let active = true
    Promise.all([api.get('/profile/me'), api.get('/dashboard/summary'), api.get('/roadmaps')])
      .then(async ([profileResult, dashboardResult, plansResult]) => {
        if (!active) return
        const savedPlans = plansResult.data
        setProfile(profileResult.data)
        setDashboard(dashboardResult.data)
        setPlans(savedPlans)
        if (savedPlans.length) {
          try {
            await loadPlanDetails(savedPlans[0].id)
          } catch (requestError) {
            if (active) setError(getApiErrorMessage(requestError, 'The saved roadmap could not be loaded.'))
          }
        }
      })
      .catch((requestError) => { if (active) setError(getApiErrorMessage(requestError, 'Roadmap data could not be loaded.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const role = profile?.career_goal || dashboard?.career_goal || ''
  const fallbackGaps = dashboard?.skill_gap_overview?.gaps || []
  const overview = plan?.content?.overview
  const visibleGaps = overview?.main_skill_gaps?.length
    ? overview.main_skill_gaps.map((skill) => fallbackGaps.find((item) => item.skill?.toLowerCase() === skill.toLowerCase()) || { skill })
    : fallbackGaps.filter((item) => item.missing_assessment || (item.gap != null && item.gap > 0))
  const completedTasks = tasks.filter((task) => task.is_completed).length
  const progress = completion(tasks)
  const weeklyGoals = plan?.content?.weekly_goals || []
  const projectIdeas = plan?.content?.project_recommendations || []

  const stageTaskMap = useMemo(() => {
    const grouped = new Map()
    const ungrouped = []
    for (const task of tasks) {
      const week = weekNumber(task)
      if (week === null) ungrouped.push(task)
      else grouped.set(week, [...(grouped.get(week) || []), task])
    }
    return { grouped, ungrouped }
  }, [tasks])

  const orderedTasks = useMemo(() => [...tasks].sort((a, b) => {
    const weekA = weekNumber(a) ?? Number.MAX_SAFE_INTEGER
    const weekB = weekNumber(b) ?? Number.MAX_SAFE_INTEGER
    return weekA - weekB || a.sort_order - b.sort_order || a.id - b.id
  }), [tasks])
  const nextTask = orderedTasks.find((task) => !task.is_completed) || null
  const nextTaskWeek = nextTask ? weekNumber(nextTask) : null
  const filteredTasks = orderedTasks.filter((task) => {
    if (taskFilter === 'pending' && task.is_completed) return false
    if (taskFilter === 'completed' && !task.is_completed) return false
    const query = taskSearch.trim().toLowerCase()
    return !query || task.title.toLowerCase().includes(query) || (task.description || '').toLowerCase().includes(query)
  })
  const filteredIds = new Set(filteredTasks.map((task) => task.id))
  const selectedTask = tasks.find((task) => task.id === selectedTaskId) || null
  const selectedTaskStage = selectedTask
    ? weeklyGoals.find((stage) => stage.week === weekNumber(selectedTask)) || null
    : null
  const planMilestones = plan?.content?.milestones || []
  const planResources = plan?.content?.learning_resources || []
  const allTasksComplete = tasks.length > 0 && completedTasks === tasks.length

  async function selectPlan(event) {
    const selectedId = Number(event.target.value)
    if (!plans.some((item) => item.id === selectedId)) return
    setError('')
    setNotice('')
    setSelectedTaskId(null)
    setDetailLoading(true)
    try {
      await loadPlanDetails(selectedId)
      setExpandedStages({})
      setTaskFilter('all')
      setTaskSearch('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The selected roadmap could not be loaded.'))
    } finally {
      setDetailLoading(false)
    }
  }

  async function createRoadmap() {
    setGenerating(true)
    setError('')
    setNotice('')
    try {
      const { data: created } = await api.post('/roadmaps/generate')
      setPlans((current) => [created, ...current.filter((item) => item.id !== created.id)])
      await loadPlanDetails(created.id)
      setSelectedTaskId(null)
      setExpandedStages({})
      setNotice('Your new Gemini roadmap is saved and ready to follow.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The roadmap could not be generated.'))
    } finally {
      setGenerating(false)
    }
  }

  async function createDemoRoadmap() {
    setGeneratingDemo(true)
    setError('')
    setNotice('')
    try {
      const { data: created } = await api.post('/roadmaps/generate-demo')
      setPlans((current) => [created, ...current.filter((item) => item.id !== created.id)])
      await loadPlanDetails(created.id)
      setSelectedTaskId(null)
      setExpandedStages({})
      setNotice('A rule-based demo roadmap from your saved records is ready. It was not generated by Gemini.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The demo roadmap could not be created.'))
    } finally {
      setGeneratingDemo(false)
    }
  }

  async function runAnalysis() {
    setAnalyzing(true)
    setError('')
    setNotice('')
    try {
      const { data } = await api.post('/ai/analyze')
      setAnalysis(data)
      setNotice('AI analysis is based on your saved profile and learning records.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Student analysis could not be generated.'))
    } finally {
      setAnalyzing(false)
    }
  }

  async function toggleTask(task) {
    if (!plan || savingTaskIds.has(task.id)) return
    setError('')
    setNotice('')
    setSavingTaskIds((current) => new Set(current).add(task.id))
    try {
      const { data } = await api.patch(`/roadmaps/${plan.id}/tasks/${task.id}`, { is_completed: !task.is_completed })
      setTasks((current) => current.map((item) => item.id === data.id ? data : item))
      setNotice(data.is_completed ? 'Task completed. Your roadmap progress is updated.' : 'Task moved back to in progress.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Task progress could not be saved.'))
    } finally {
      setSavingTaskIds((current) => {
        const next = new Set(current)
        next.delete(task.id)
        return next
      })
    }
  }

  function toggleStage(week) {
    setExpandedStages((current) => ({ ...current, [week]: !(current[week] ?? week === nextTaskWeek) }))
  }

  if (loading) return <LoadingState label="Loading your career roadmap…" />
  if (error && !profile) return <ErrorState message={error} />

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title="Career roadmap" description="Plan your next week, review resources and check off tasks.">
        {role && <Button variant="secondary" onClick={createDemoRoadmap} disabled={generatingDemo || generating}>
              <ListChecks size={15} />{generatingDemo ? 'Preparing demo…' : 'Create demo plan'}
            </Button>}
            <Button onClick={createRoadmap} disabled={generating || generatingDemo || !role} className="min-h-11">
              <Sparkles size={16} />{generating ? 'Generating roadmap…' : plan ? 'Generate a new plan' : 'Generate roadmap'}
            </Button>
      </PageHeader>

      {notice && <SuccessNotice>{notice}</SuccessNotice>}
      {error && <div role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
        <p>{error}</p>
        {role && <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={createRoadmap} disabled={generating || generatingDemo}><RefreshCw size={14} className={generating ? 'animate-spin' : ''} />{generating ? 'Retrying Gemini…' : 'Retry Gemini roadmap'}</Button>
          <span className="px-1 text-xs text-rose-800">or try the rule-based demo</span>
          <Button variant="secondary" onClick={createDemoRoadmap} disabled={generatingDemo || generating}>{generatingDemo ? 'Preparing demo plan…' : 'Create demo roadmap'}</Button>
        </div>}
      </div>}

      {!role && <Card className="flex flex-col gap-3 border-orange-100 bg-orange-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-sm font-bold text-kiet-navy">Choose a career objective to begin</p><p className="mt-1 text-xs leading-5 text-slate-600">Set your target role in Skill Gap Analysis first. The roadmap will then use that role and your saved profile data.</p></div>
        <Link to="/skills" className="inline-flex min-h-10 items-center gap-2 self-start rounded-xl bg-kiet-navy px-3.5 text-xs font-bold text-white transition hover:bg-kiet-deep focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/20 sm:self-auto">Select target role <ArrowRight size={14} /></Link>
      </Card>}

      {plans.length > 1 && <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Your plans</p><p className="mt-1 text-xs text-slate-500">Switch between saved roadmaps without losing their task progress.</p></div>
        <label className="block w-full sm:max-w-md"><span className="sr-only">Select saved roadmap</span><select value={plan?.id || ''} onChange={selectPlan} disabled={detailLoading} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-kiet-navy outline-none transition focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10 disabled:cursor-wait disabled:opacity-60">{plans.map((item) => <option key={item.id} value={item.id}>{item.title} · {item.source === 'gemini' ? 'AI' : item.source === 'demo' ? 'Demo' : 'Manual'}</option>)}</select></label>
      </div>}

      {detailLoading && <LoadingState label="Loading the selected roadmap…" />}

      <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,.65fr)]">
        <Card className="relative isolate min-w-0 overflow-hidden p-5 sm:p-6">
          <div className="absolute inset-x-0 top-0 -z-10 h-1 bg-kiet-teal" aria-hidden="true" />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-kiet-teal"><Target size={13} />Career objective</p>
              <h2 className="mt-2 break-words text-2xl font-bold tracking-tight text-kiet-navy sm:text-[28px]">{role || 'Choose your career direction'}</h2>
              <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-600">{overview?.learning_strategy || (plan ? plan.title : 'Select a target role and generate a roadmap to see the learning strategy for your objective.')}</p>
            </div>
            <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:min-w-[220px]">
              <MiniStat label="Current skill level" value={overview?.current_skill_level || profile?.current_skill_level || 'Not provided'} />
              <MiniStat label="Suggested duration" value={overview?.recommended_duration_weeks ? `${overview.recommended_duration_weeks} weeks` : 'Not specified'} />
            </div>
          </div>

          {overview?.current_strengths?.length > 0 && <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Strengths reflected in your saved context</h3>
            <div className="mt-2 flex flex-wrap gap-2">{overview.current_strengths.slice(0, 6).map((item) => <span key={item} className="inline-flex items-center gap-1.5 rounded-full border border-teal-100 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-teal-900"><CheckCircle2 size={12} />{item}</span>)}</div>
          </div>}

          {visibleGaps.length > 0 && <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Focus areas from saved role requirements</h3><Link to="/skills" className="inline-flex min-h-8 items-center gap-1 text-xs font-bold text-kiet-teal hover:text-kiet-navy">Review skills <ArrowRight size={12} /></Link></div>
            <div className="mt-2 flex flex-wrap gap-2">{visibleGaps.slice(0, 8).map((item, index) => <span key={`${item.skill}-${index}`} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${item.missing_assessment ? 'border-slate-200 bg-slate-50 text-slate-600' : 'border-orange-100 bg-orange-50/60 text-orange-900'}`}>{item.skill}{item.missing_assessment ? ' · not assessed' : item.gap > 0 ? ` · ${item.gap} level${item.gap === 1 ? '' : 's'} to target` : ''}</span>)}</div>
          </div>}
          {overview?.missing_information?.length > 0 && <div className="mt-4 rounded-xl border border-orange-100 bg-orange-50/60 px-3.5 py-3">
            <p className="text-xs font-bold uppercase tracking-wide text-orange-900">Information gaps to improve personalization</p>
            <ul className="mt-1.5 space-y-1 text-xs leading-4 text-orange-950/80">{overview.missing_information.slice(0, 4).map((item) => <li key={item}>• {item}</li>)}</ul>
          </div>}
          {plan && <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${plan.source === 'gemini' ? 'bg-teal-50 text-teal-800' : plan.source === 'demo' ? 'bg-orange-50 text-orange-800' : 'bg-slate-100 text-slate-600'}`}>{sourceLabel(plan.source)}</span>
            <span className="text-xs text-slate-500">{plan.source === 'gemini' ? 'Suggestions based on your saved student context' : plan.source === 'demo' ? 'Created with predefined rules, without Gemini' : 'Plan saved to your account'}</span>
          </div>}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Your momentum</p><h2 className="mt-1 text-sm font-bold text-kiet-navy">Roadmap progress</h2></div>
            <span className="grid size-9 place-items-center rounded-xl bg-teal-50 text-kiet-teal"><Activity size={18} /></span>
          </div>
          {plan ? <>
            <div className="mt-5 flex items-end justify-between gap-3">
              <p className="text-4xl font-bold leading-none tracking-tight tabular-nums text-kiet-navy">{tasks.length ? `${progress}%` : '—'}</p>
              <p className="pb-0.5 text-right text-xs leading-4 text-slate-500">{tasks.length ? `${completedTasks} of ${tasks.length} tasks complete` : 'No trackable tasks yet'}</p>
            </div>
            {tasks.length > 0 && <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100" role="meter" aria-label="Overall roadmap completion" aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={completedTasks} aria-valuetext={`${completedTasks} of ${tasks.length} tasks complete`}>
              <span className="block h-full rounded-full bg-kiet-teal transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
            </div>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <MiniStat label="Stages" value={weeklyGoals.length || 'Not provided'} />
              <MiniStat label="Completed stages" value={weeklyGoals.filter((stage) => {
                const stageTasks = stageTaskMap.grouped.get(stage.week) || []
                return stageTasks.length > 0 && stageTasks.every((task) => task.is_completed)
              }).length} />
            </div>
            {allTasksComplete
              ? <div className="mt-4 rounded-xl border border-teal-100 bg-teal-50/60 p-3"><p className="flex items-center gap-2 text-xs font-bold text-teal-900"><CheckCircle2 size={15} />All saved roadmap tasks complete</p><p className="mt-1 text-xs leading-4 text-teal-900/70">Review the milestones and decide what to practice next.</p></div>
              : nextTask && <button type="button" onClick={() => setSelectedTaskId(nextTask.id)} className="mt-4 block w-full rounded-xl border border-orange-100 bg-orange-50/55 p-3 text-left transition hover:border-orange-200 hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-orange">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-orange-800"><Sparkles size={12} />Recommended next task</span>
                <span className="mt-1.5 block text-xs font-bold leading-5 text-kiet-navy">{nextTask.title.replace(/^Week\s+\d+:\s*/i, '')}</span>
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-kiet-teal">Open task details <ArrowRight size={11} /></span>
              </button>}
          </> : <EmptyState title="No saved roadmap yet" detail="Generate a plan to create learning stages and trackable tasks for your selected career objective." />}
        </Card>
      </section>

      {plan && <section aria-label="Learning stages and tasks" className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,.7fr)]">
        <Card className="min-w-0 p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-kiet-teal">Your learning journey</p><h2 className="mt-1 text-lg font-bold tracking-tight text-kiet-navy">Stages & tasks</h2><p className="mt-1 text-xs leading-5 text-slate-500">Expand a stage to review resources or open a task to update progress.</p></div>
            <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1" role="group" aria-label="Filter roadmap tasks">
              {[['all', 'All tasks'], ['pending', 'To do'], ['completed', 'Done']].map(([value, label]) => <button key={value} type="button" aria-pressed={taskFilter === value} onClick={() => setTaskFilter(value)} className={`min-h-9 rounded-lg px-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal ${taskFilter === value ? 'bg-white text-kiet-navy shadow-sm' : 'text-slate-500 hover:text-kiet-navy'}`}>{label}</button>)}
            </div>
          </div>
          {tasks.length > 3 && <label className="relative mb-4 block"><span className="sr-only">Search roadmap tasks</span><Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input value={taskSearch} onChange={(event) => setTaskSearch(event.target.value)} type="search" placeholder="Find a task by title or description" className="min-h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none transition focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10 sm:max-w-sm" /></label>}

          {weeklyGoals.length ? (
            <div className="space-y-3">
              {weeklyGoals.map((stage, index) => {
                const stageTasks = stageTaskMap.grouped.get(stage.week) || []
                const matchingTasks = stageTasks.filter((task) => filteredIds.has(task.id))
                const isExpanded = expandedStages[stage.week] ?? stage.week === nextTaskWeek
                if (taskFilter !== 'all' && matchingTasks.length === 0) return null
                if (taskSearch.trim() && matchingTasks.length === 0) return null
                return <div key={stage.week} className="relative">
                  {index < weeklyGoals.length - 1 && <span className="absolute left-[35px] top-[54px] bottom-[-13px] w-px bg-slate-200" aria-hidden="true" />}
                  <StageCard stage={stage} tasks={stageTasks} visibleTasks={matchingTasks} expanded={isExpanded} savingTaskIds={savingTaskIds} onToggleOpen={() => toggleStage(stage.week)} onOpenTask={(task) => setSelectedTaskId(task.id)} onToggleTask={toggleTask} />
                </div>
              })}
              {filteredTasks.length === 0 && <EmptyState title="No tasks match this view" detail="Try another status filter or search term." />}
              {stageTaskMap.ungrouped.filter((task) => filteredIds.has(task.id)).length > 0 && <Card className="border-dashed bg-slate-50/60 p-4">
                <div className="mb-3"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Additional saved tasks</p><p className="mt-1 text-xs text-slate-500">These tasks are not assigned to a numbered learning stage.</p></div>
                <ul className="space-y-2">{stageTaskMap.ungrouped.filter((task) => filteredIds.has(task.id)).map((task) => <TaskRow key={task.id} task={task} stage={null} saving={savingTaskIds.has(task.id)} onOpen={(selected) => setSelectedTaskId(selected.id)} onToggle={toggleTask} />)}</ul>
              </Card>}
              {!weeklyGoals.length && <EmptyState title="No learning stages in this plan" detail="This saved plan does not contain week-by-week learning stages." />}
            </div>
          ) : tasks.length ? (
            <ul className="space-y-2">{filteredTasks.map((task) => <TaskRow key={task.id} task={task} stage={null} saving={savingTaskIds.has(task.id)} onOpen={(selected) => setSelectedTaskId(selected.id)} onToggle={toggleTask} />)}</ul>
          ) : <EmptyState title="This plan has no learning stages or tasks" detail="Generate a new roadmap to create stages, learning objectives, and trackable tasks." />}
        </Card>

        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-orange-50 text-kiet-orange"><Flag size={17} /></span><div><h2 className="text-sm font-bold text-kiet-navy">Plan milestones</h2><p className="mt-1 text-xs leading-4 text-slate-500">Checkpoints included in this roadmap. Stage completion is tracked separately using saved tasks.</p></div></div>
            {planMilestones.length
              ? <ol className="mt-4 space-y-3">{planMilestones.map((milestone, index) => <li key={`${milestone}-${index}`} className="flex gap-3">
                <span className="relative grid size-7 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-xs font-bold tabular-nums text-slate-500">{String(index + 1).padStart(2, '0')}</span>
                <span className="min-w-0 pt-1 text-xs leading-5 text-slate-700">{milestone}</span>
              </li>)}</ol>
              : <div className="mt-3"><EmptyState title="No milestones listed" detail="This roadmap does not include explicit milestone checkpoints." /></div>}
          </Card>

          {planResources.length > 0 && <Card className="p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-kiet-navy"><BookOpen size={16} className="text-kiet-teal" />Roadmap resources</h2>
            <p className="mt-1 text-xs leading-4 text-slate-500">Resources supplied with this saved plan.</p>
            <div className="mt-3"><ResourceList items={planResources} /></div>
          </Card>}

          {recommendations.length > 0 && <Card className="p-4 sm:p-5">
            <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-orange-50 text-kiet-orange"><Lightbulb size={16} /></span><h2 className="text-sm font-bold text-kiet-navy">{plan.source === 'demo' ? 'Rule-based suggestions' : 'Recommended actions'}</h2></div>
            <p className="mt-1 text-xs leading-4 text-slate-500">Recommendations saved with this roadmap.</p>
            <ul className="mt-3 space-y-2.5">{recommendations.map((item, index) => <li key={`${item.title}-${index}`} className="rounded-xl border border-slate-100 p-3">
              <div className="flex items-start justify-between gap-2"><h3 className="text-xs font-bold leading-5 text-kiet-navy">{item.title}</h3><span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold uppercase ${item.priority === 'high' ? 'bg-orange-50 text-orange-800' : item.priority === 'medium' ? 'bg-teal-50 text-teal-800' : 'bg-slate-100 text-slate-600'}`}>{item.priority}</span></div>
              <p className="mt-1.5 text-xs leading-4 text-slate-600">{item.explanation}</p>
              <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs leading-4 text-slate-700"><b>Next action:</b> {item.suggested_action}</p>
            </li>)}</ul>
          </Card>}

          {projectIdeas.length > 0 && <Card className="p-4 sm:p-5">
            <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-teal-50 text-kiet-teal"><Sparkles size={16} /></span><h2 className="text-sm font-bold text-kiet-navy">Suggested projects</h2></div>
            <p className="mt-1 text-xs leading-4 text-slate-500">Ideas only; these are not saved or completed portfolio work.</p>
            <div className="mt-3 space-y-3">{projectIdeas.map((project) => <div key={project.title} className="rounded-xl border border-slate-100 p-3">
              <h3 className="text-xs font-bold text-kiet-navy">{project.title}</h3><p className="mt-1 text-xs leading-4 text-slate-600">{project.description}</p>
              {project.skills_developed?.length > 0 && <p className="mt-2 text-xs text-slate-500"><b>Skills:</b> {project.skills_developed.join(', ')}</p>}
              {project.expected_deliverable && <p className="mt-1 text-xs text-slate-500"><b>Deliverable:</b> {project.expected_deliverable}</p>}
              <Link to="/projects" className="mt-2 inline-flex min-h-8 items-center gap-1 text-xs font-bold text-kiet-teal hover:text-kiet-navy">Add or track a project <ArrowRight size={12} /></Link>
            </div>)}</div>
          </Card>}

          <Card className="p-4 sm:p-5">
            <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-slate-100 text-kiet-navy"><Clock3 size={16} /></span><div><h2 className="text-sm font-bold text-kiet-navy">Practice for your target role</h2><p className="mt-0.5 text-xs text-slate-500">Use interview practice to reinforce what you learn.</p></div></div>
            <Link to="/interviews" className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-kiet-navy transition hover:border-kiet-teal/30 hover:bg-teal-50/40">Prepare for interviews <ArrowRight size={13} /></Link>
          </Card>
        </div>
      </section>}

      {plan?.content?.final_readiness_recommendations?.length > 0 && <Card className="p-4 sm:p-5">
        <div className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-50 text-kiet-teal"><CheckCircle2 size={17} /></span><div><h2 className="text-sm font-bold text-kiet-navy">Before pursuing this role</h2><p className="mt-1 text-xs text-slate-500">Additional recommendations included in your saved plan.</p></div></div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">{plan.content.final_readiness_recommendations.map((item, index) => <li key={`${index}-${item}`} className="flex items-start gap-2 rounded-xl bg-slate-50/80 px-3 py-2.5 text-xs leading-5 text-slate-700"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-kiet-teal" />{item}</li>)}</ul>
      </Card>}

      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-kiet-teal">Personalized perspective</p><h2 className="mt-1 flex items-center gap-2 text-base font-bold text-kiet-navy"><BrainCircuit size={17} />AI student analysis</h2><p className="mt-1 text-xs leading-5 text-slate-500">Generate an analysis from your actual academic, skill, profile, and experience records.</p></div><Button variant="secondary" onClick={runAnalysis} disabled={analyzing}><RefreshCw size={14} className={analyzing ? 'animate-spin' : ''} />{analyzing ? 'Analyzing…' : analysis ? 'Refresh analysis' : 'Analyze my profile'}</Button></div>
        {analysis ? <>
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800"><Sparkles size={11} />Gemini-generated analysis · not a job prediction</p>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <AnalysisList title="Strengths" items={analysis.analysis.strengths} />
            <AnalysisList title="Academic focus" items={analysis.analysis.academic_areas_to_improve} />
            <AnalysisList title="Technical skills" items={analysis.analysis.technical_skills_to_improve} />
            <AnalysisList title="Soft skills" items={analysis.analysis.soft_skills_to_improve} />
            <AnalysisList title="Missing skills" items={analysis.analysis.important_missing_skills} />
            <AnalysisList title="Readiness observations" items={analysis.analysis.readiness_observations} />
            <AnalysisList title="Next actions" items={analysis.analysis.recommended_next_actions} />
            <AnalysisList title="Missing information" items={analysis.analysis.missing_information} />
          </div>
          {analysis.data_basis?.length > 0 && <p className="mt-3 text-xs leading-4 text-slate-500">Based on: {analysis.data_basis.join(' · ')}</p>}
        </> : <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500">Analysis is generated on request from current database records. It does not independently calculate your academic percentages or readiness score.</p>}
      </Card>

      {selectedTask && <TaskDetailDialog task={selectedTask} stage={selectedTaskStage} saving={savingTaskIds.has(selectedTask.id)} onClose={() => setSelectedTaskId(null)} onToggle={toggleTask} />}
    </div>
  )
}
