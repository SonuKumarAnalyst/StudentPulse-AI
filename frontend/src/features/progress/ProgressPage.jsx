import PageHeader from '../../components/ui/PageHeader'
import { useConfirmation } from '../../components/ui/useConfirmation'
import { useEffect, useMemo, useState } from 'react'
import { Activity, Award, BookOpenCheck, BriefcaseBusiness, CheckCircle2, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import api, { getApiErrorMessage } from '../../api/client'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Field from '../../components/ui/Field'
import { EmptyState, LoadingState, SuccessNotice } from '../../components/ui/Status'

const inputClass = 'min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100'

export default function ProgressPage() {
  const confirmAction = useConfirmation()
  const [summary, setSummary] = useState(null)
  const [goals, setGoals] = useState([])
  const [form, setForm] = useState(null)
  const [editingGoalId, setEditingGoalId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function load() {
    const [{ data: progressData }, { data: goalData }] = await Promise.all([api.get('/progress/summary'), api.get('/progress/goals')])
    setSummary(progressData)
    setGoals(goalData)
  }

  useEffect(() => {
    let active = true
    Promise.all([api.get('/progress/summary'), api.get('/progress/goals')])
      .then(([progressData, goalData]) => { if (active) { setSummary(progressData.data); setGoals(goalData.data) } })
      .catch((err) => { if (active) setError(getApiErrorMessage(err, 'Progress data could not be loaded.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const skillChart = useMemo(() => {
    const points = new Map()
    for (const skill of summary?.skill_progress || []) {
      for (const point of skill.history || []) {
        const key = new Date(point.recorded_at).toISOString()
        points.set(key, { ...(points.get(key) || {}), date: key, [`skill_${skill.skill_id}`]: point.proficiency })
      }
    }
    return [...points.values()].sort((left, right) => left.date.localeCompare(right.date))
  }, [summary])
  const skillNames = (summary?.skill_progress || []).map((item) => ({ key: `skill_${item.skill_id}`, label: item.skill }))

  async function saveGoal(event) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('')
    try {
      const payload = {
        ...form,
        target_value: form.target_value ? Number(form.target_value) : null,
        current_value: form.current_value ? Number(form.current_value) : 0,
        due_date: form.due_date || null,
      }
      if (editingGoalId) await api.patch(`/progress/goals/${editingGoalId}`, payload)
      else await api.post('/progress/goals', payload)
      setForm(null); setEditingGoalId(null); await load(); setNotice(editingGoalId ? 'Learning goal updated.' : 'Learning goal saved.')
    } catch (err) { setError(getApiErrorMessage(err, 'Learning goal could not be saved.')) }
    finally { setSaving(false) }
  }

  async function updateGoal(goal, patch) {
    setError(''); setNotice('')
    try { await api.patch(`/progress/goals/${goal.id}`, patch); await load(); setNotice('Goal progress updated.') }
    catch (err) { setError(getApiErrorMessage(err, 'Goal could not be updated.')) }
  }

  async function deleteGoal(goal) {
    if (!await confirmAction(`Delete learning goal “${goal.title}”?`)) return
    try { await api.delete(`/progress/goals/${goal.id}`); await load(); setNotice('Learning goal deleted.') }
    catch (err) { setError(getApiErrorMessage(err, 'Goal could not be deleted.')) }
  }

  if (loading) return <LoadingState label="Loading your progress…" />

  const projectCounts = summary?.project_counts || { total: 0, planned: 0, in_progress: 0, completed: 0 }
  const interview = summary?.interview_summary || {}
  const academicData = summary?.academic_trend || []
  const taskChart = [
    { name: 'Completed', value: summary?.completed_task_count || 0, fill: '#087E83' },
    { name: 'Pending', value: summary?.pending_task_count || 0, fill: '#F47735' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Progress tracking" description="Follow changes in your marks, skills and learning goals.">
        <a href="#learning-goals" className="inline-flex min-h-11 items-center gap-2 rounded-control bg-kiet-teal px-4 text-sm font-bold text-white hover:bg-blue-700"><Target size={16}/> Learning goals</a>
      </PageHeader>
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {notice && <SuccessNotice>{notice}</SuccessNotice>}

      <section className="metric-strip grid sm:grid-cols-2 xl:grid-cols-4" aria-label="Progress overview">
        <SummaryCard title="Roadmap tasks" value={`${summary?.completed_task_count || 0} / ${summary?.roadmap_task_count || 0}`} detail={summary?.roadmap_completion_percentage == null ? 'No tasks saved yet' : `${summary.roadmap_completion_percentage}% complete`} icon={BookOpenCheck} />
        <SummaryCard title="Skills improved" value={summary?.skills_improved?.length || 0} detail="Based on assessment history" icon={Target} />
        <SummaryCard title="Projects completed" value={projectCounts.completed} detail={`${projectCounts.in_progress} in progress · ${projectCounts.planned} planned`} icon={BriefcaseBusiness} />
        <SummaryCard title="Interview practice" value={interview.average_score == null ? '—' : `${interview.average_score}/10`} detail={`${interview.evaluated_session_count || 0} evaluated sessions · ${summary?.certifications_earned || 0} certifications`} icon={Award} />
      </section>

      <section className="grid gap-4 xl:grid-cols-2" aria-label="Progress charts">
        <Card className="min-w-0 p-4 sm:p-5"><h2 className="font-bold text-[#102D46]">Skill improvement over time</h2><p className="mt-1 text-xs text-slate-500">Self-assessed proficiency on the 1–5 scale.</p>{skillChart.length > 1 ? <div className="mt-4 h-52 min-w-0"><ResponsiveContainer width="100%" height="100%"><LineChart data={skillChart}><CartesianGrid stroke="#E4EAEE" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="date" tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} tick={{ fontSize: 12 }} /><YAxis width={36} axisLine={false} tickLine={false} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 12 }} /><Tooltip labelFormatter={(value) => new Date(value).toLocaleString()} /><Legend />{skillNames.map((skill, index) => <Line key={skill.key} dataKey={skill.key} name={skill.label} type="monotone" connectNulls={false} stroke={['#087E83', '#D96020', '#102D46', '#6C6EA0'][index % 4]} strokeWidth={2} dot={{ r: 3 }} />)}</LineChart></ResponsiveContainer></div> : <div className="mt-4"><EmptyState title="More skill assessments needed" detail="Reassess a skill at a later date to create a real improvement trend." /></div>}</Card>

        <Card className="p-4 sm:p-5">
          <h2 className="font-bold text-kiet-navy">Roadmap task completion</h2>
          <p className="mt-1 text-xs text-slate-500">Tasks across your saved roadmaps.</p>
          {summary?.roadmap_task_count ? (
            <div className="mt-4 flex flex-wrap items-center justify-around gap-4">
              <div className="relative size-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={taskChart} dataKey="value" innerRadius="74%" outerRadius="98%" startAngle={90} endAngle={-270} stroke="none" />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                  <strong className="text-2xl tracking-tight text-kiet-navy">{summary.roadmap_completion_percentage}%</strong>
                  <span className="text-xs text-slate-500">Complete</span>
                </div>
              </div>
              <dl className="grid min-w-36 gap-3 text-sm">
                {taskChart.map(({ name, fill, value }) => (
                  <div className="flex items-center justify-between gap-4" key={name}>
                    <dt className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ backgroundColor: fill }} />{name}</dt>
                    <dd className="font-bold tabular-nums text-kiet-navy">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : <div className="mt-4"><EmptyState title="No roadmap tasks yet" detail="Generate or save a roadmap to track task completion." /></div>}
        </Card>

        <Card className="min-w-0 p-4 sm:p-5"><h2 className="font-bold text-[#102D46]">Academic performance trend</h2><p className="mt-1 text-xs text-slate-500">Actual saved assessments in date order.</p>{academicData.length > 1 ? <div className="mt-4 h-52 min-w-0"><ResponsiveContainer width="100%" height="100%"><AreaChart data={academicData}><CartesianGrid stroke="#E4EAEE" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="date" tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} tick={{ fontSize: 12 }} /><YAxis width={36} axisLine={false} tickLine={false} domain={[0, 100]} tick={{ fontSize: 12 }} /><Tooltip labelFormatter={(value, payload) => `${payload?.[0]?.payload?.assessment || 'Assessment'} · ${new Date(value).toLocaleDateString()}`} formatter={(value) => [`${value}%`, 'Score']} /><Area type="monotone" dataKey="percentage" name="Assessment percentage" stroke="#087E83" strokeWidth={2.5} dot={{ r: 4, fill: "#fff" }} fill="#DCEFED" fillOpacity={0.65} /></AreaChart></ResponsiveContainer></div> : <div className="mt-4"><EmptyState title="Historical assessments needed" detail="Add at least two dated assessments to see a performance trend." /></div>}</Card>

        <Card className="min-w-0 p-4 sm:p-5"><h2 className="font-bold text-[#102D46]">Interview performance</h2><p className="mt-1 text-xs text-slate-500">Average evaluated answer scores by practice session.</p>{interview.trend?.length > 1 ? <div className="mt-4 h-52 min-w-0"><ResponsiveContainer width="100%" height="100%"><AreaChart data={interview.trend}><CartesianGrid stroke="#E4EAEE" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="date" tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} tick={{ fontSize: 12 }} /><YAxis width={36} axisLine={false} tickLine={false} domain={[0, 10]} tick={{ fontSize: 12 }} /><Tooltip /><Area dataKey="average_score" name="Average score / 10" type="monotone" stroke="#D96020" strokeWidth={2.5} dot={{ r: 4, fill: "#fff" }} fill="#FFE6D8" fillOpacity={0.5} /></AreaChart></ResponsiveContainer></div> : <div className="mt-4"><EmptyState title="Interview score history needed" detail="Evaluate answers in more than one interview session to compare performance." /></div>}</Card>
      </section>

      <Card className="p-4 sm:p-5"><h2 className="font-bold text-[#102D46]">Project and certification progress</h2><p className="mt-1 text-xs text-slate-500">Portfolio status from the records you manage.</p>{projectCounts.total || summary?.certifications_earned ? <div className="mt-4 grid gap-4 md:grid-cols-2"><div><p className="mb-2 text-xs font-semibold text-slate-600">Projects by status</p><div className="h-48"><ResponsiveContainer width="100%" height="100%"><BarChart data={[{ status: 'Planned', count: projectCounts.planned }, { status: 'In progress', count: projectCounts.in_progress }, { status: 'Completed', count: projectCounts.completed }]}><CartesianGrid stroke="#E4EAEE" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="status" tick={{ fontSize: 12 }} /><YAxis width={32} axisLine={false} tickLine={false} allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="count" name="Projects" maxBarSize={56} fill="#087E83" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div><div className="flex flex-col justify-center rounded-xl bg-violet-50/70 p-5"><p className="text-xs font-semibold text-violet-900">Certifications entered</p><p className="mt-2 text-4xl font-bold text-[#102D46]">{summary?.certifications_earned || 0}</p><p className="mt-1 text-xs text-violet-800">Self-reported credentials, not independently verified.</p></div></div> : <div className="mt-4"><EmptyState title="No portfolio records yet" detail="Add a project or certification to start tracking portfolio progress." /></div>}</Card>

      <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(300px,.85fr)]">
      <Card id="learning-goals" className="p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-[#102D46]">Learning goals</h2><p className="mt-1 text-xs text-slate-500">Set a target and update progress as you work.</p></div><Button onClick={() => { setEditingGoalId(null); setForm({ title: '', description: '', category: 'learning', target_value: '', current_value: '0', unit: 'hours', due_date: '' }) }}><Plus size={15} /> New goal</Button></div>
          {form && <form className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2" onSubmit={saveGoal}><Field autoFocus key={editingGoalId || "new"} label="Goal title" required minLength={2} maxLength={180} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /><label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Category</span><select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['academic', 'skill', 'project', 'career', 'learning'].map((item) => <option key={item} value={item}>{item}</option>)}</select></label><Field label="Target amount (optional)" type="number" min="0.1" step="any" value={form.target_value} onChange={(e) => setForm({ ...form, target_value: e.target.value })} /><Field label="Current progress" type="number" min="0" step="any" value={form.current_value} onChange={(e) => setForm({ ...form, current_value: e.target.value })} /><Field label="Unit" required maxLength={40} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /><Field label="Due date" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /><div className="flex items-end gap-2"><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editingGoalId ? 'Update goal' : 'Save goal'}</Button><Button type="button" variant="secondary" onClick={() => { setForm(null); setEditingGoalId(null) }}>Cancel</Button></div></form>}
          {goals.length ? <ul className="mt-4 divide-y divide-slate-100">{goals.map((goal) => { const pct = goal.target_value ? Math.min(100, Math.round(goal.current_value / goal.target_value * 100)) : goal.is_completed ? 100 : 0; return <li key={goal.id} className="py-4 first:pt-0"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="font-semibold text-slate-800">{goal.title}</p><p className="mt-1 text-xs capitalize text-slate-500">{goal.category}{goal.due_date ? ` · Due ${goal.due_date}` : ''}</p>{goal.description && <p className="mt-1 text-xs text-slate-500">{goal.description}</p>}</div><div className="flex items-center gap-2">{!goal.is_completed && goal.target_value && <Button variant="secondary" onClick={() => updateGoal(goal, { current_value: Math.min(goal.current_value + 1, goal.target_value), is_completed: goal.current_value + 1 >= goal.target_value })}>+1 {goal.unit}</Button>}<Button variant="ghost" aria-label={`Edit goal ${goal.title}`} onClick={() => { setEditingGoalId(goal.id); setForm({ title: goal.title, description: goal.description || "", category: goal.category, target_value: goal.target_value ?? "", current_value: goal.current_value, unit: goal.unit, due_date: goal.due_date || "" }) }}><Pencil size={15} /></Button><Button variant="ghost" className="text-rose-600" aria-label={`Delete goal ${goal.title}`} onClick={() => deleteGoal(goal)}><Trash2 size={15} /></Button></div></div>{goal.target_value && <div className="mt-3"><div className="flex justify-between text-xs text-slate-500"><span>{goal.current_value} / {goal.target_value} {goal.unit}</span><span>{pct}%</span></div><div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${pct}%` }} /></div></div>}<button onClick={() => updateGoal(goal, { is_completed: !goal.is_completed })} className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" aria-pressed={goal.is_completed}>{goal.is_completed ? <CheckCircle2 size={15} /> : <span className="size-3.5 rounded-full border border-slate-300" />}{goal.is_completed ? 'Completed · mark pending' : 'Mark completed'}</button></li> })}</ul> : <div className="mt-4"><EmptyState title="No learning goals set" detail="Add a personal learning target to track progress alongside roadmap tasks." /></div>}</Card>

        <Card className="p-4 sm:p-5"><h2 className="flex items-center gap-2 font-bold text-[#102D46]"><Activity size={17} className="text-blue-600" /> Recent learning activity</h2><p className="mt-1 text-xs text-slate-500">Activity derived from your saved records.</p>{summary?.recent_activity?.length ? <ol className="mt-5 ml-1 max-h-96 space-y-5 overflow-y-auto pl-2">{summary.recent_activity.slice(0, 10).map((item, index) => <li key={`${item.type}-${item.created_at}-${index}`} className="flex items-start gap-3"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-blue-500" /><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-slate-700">{item.label}</span><time className="mt-1 block text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</time></span></li>)}</ol> : <EmptyState title="No saved activity yet" detail="Assessments, projects, task changes, and interview work will appear here." />}</Card>
      </section>
    </div>
  )
}

function SummaryCard({ title, value, detail, icon: Icon }) {
  return <Card className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold text-slate-500">{title}</p><p className="mt-2 text-2xl font-bold text-[#102D46]">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div><span className="grid size-9 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon size={18} /></span></div></Card>
}
