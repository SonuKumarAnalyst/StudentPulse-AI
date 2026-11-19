import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Check, Code2, Pencil, Plus, Sparkles, Target, Trash2, X } from 'lucide-react'
import api, { getApiErrorMessage } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Field from '../../components/ui/Field'
import { EmptyState, ErrorState, LoadingState, SuccessNotice } from '../../components/ui/Status'

const blankSkill = { name: '', category: 'technical', proficiency: '3' }

async function fetchSkillsSnapshot() {
  const [{ data: skills }, { data: roles }, { data: profile }] = await Promise.all([
    api.get('/skills'), api.get('/career-roles'), api.get('/profile/me'),
  ])
  const currentRole = roles.find((role) => role.name.toLowerCase() === (profile.career_goal || '').toLowerCase())
  const roleId = currentRole ? String(currentRole.id) : ''
  const gapAnalysis = roleId
    ? (await api.get('/skill-gaps', { params: { role_id: roleId } })).data
    : null
  return { skills, roles, profile, roleId, gapAnalysis }
}

export default function SkillsPage() {
  const { student, setStudent } = useAuth()
  const [skills, setSkills] = useState([])
  const [roles, setRoles] = useState([])
  const [roleId, setRoleId] = useState('')
  const [gapAnalysis, setGapAnalysis] = useState(null)
  const [loading, setLoading] = useState(true)
  const [roleLoading, setRoleLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [skillFormOpen, setSkillFormOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState(null)
  const [form, setForm] = useState(blankSkill)

  const load = useCallback(async () => {
    try {
      const snapshot = await fetchSkillsSnapshot()
      setSkills(snapshot.skills)
      setRoles(snapshot.roles)
      setRoleId(snapshot.roleId)
      setGapAnalysis(snapshot.gapAnalysis)
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Skills and career roles could not be loaded.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchSkillsSnapshot()
      .then((snapshot) => {
        if (!active) return
        setSkills(snapshot.skills)
        setRoles(snapshot.roles)
        setRoleId(snapshot.roleId)
        setGapAnalysis(snapshot.gapAnalysis)
        setError('')
      })
      .catch((requestError) => { if (active) setError(getApiErrorMessage(requestError, 'Skills and career roles could not be loaded.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function retryLoad() {
    setLoading(true)
    setError('')
    load()
  }

  const strongSkills = (gapAnalysis?.gaps || []).filter((gap) => gap.current_proficiency !== null && gap.current_proficiency >= gap.required_proficiency)
  const improveSkills = (gapAnalysis?.gaps || []).filter((gap) => gap.current_proficiency === null || gap.current_proficiency < gap.required_proficiency)
  const chartData = useMemo(() => gapAnalysis?.gaps || [], [gapAnalysis])

  async function chooseRole(event) {
    const nextId = event.target.value
    setError('')
    setNotice('')
    setRoleLoading(true)
    try {
      const targetRole = roles.find((role) => String(role.id) === nextId)
      const { data: profile } = await api.patch('/profile/me', { career_goal: targetRole?.name || null })
      setStudent(profile)
      setRoleId(nextId)
      if (nextId) {
        const { data } = await api.get('/skill-gaps', { params: { role_id: nextId } })
        setGapAnalysis(data)
        setNotice(`Skill comparison updated for ${data.role_name}.`)
      } else {
        setGapAnalysis(null)
        setNotice('Career goal cleared from your profile.')
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The selected career role could not be saved.'))
    } finally {
      setRoleLoading(false)
    }
  }

  async function reloadSkillsAndGaps() {
    const [{ data: skillsData }, gapResult] = await Promise.all([
      api.get('/skills'),
      roleId ? api.get('/skill-gaps', { params: { role_id: roleId } }) : Promise.resolve({ data: null }),
    ])
    setSkills(skillsData)
    setGapAnalysis(gapResult.data)
  }

  async function saveSkill(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    const payload = { name: form.name.trim(), category: form.category, proficiency: Number(form.proficiency) }
    if (!payload.name || payload.proficiency < 1 || payload.proficiency > 5) {
      setError('Enter a skill name and a proficiency from 1 to 5.')
      return
    }
    try {
      if (editingSkill) await api.patch(`/skills/${editingSkill}`, payload)
      else await api.post('/skills', payload)
      await reloadSkillsAndGaps()
      setNotice(editingSkill ? 'Skill assessment updated.' : 'Skill added and assessed.')
      setSkillFormOpen(false)
      setEditingSkill(null)
      setForm(blankSkill)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Skill could not be saved. Check for a duplicate skill in this category.'))
    }
  }

  async function removeSkill(skill) {
    if (!window.confirm(`Delete the ${skill.name} skill assessment?`)) return
    setError('')
    setNotice('')
    try {
      await api.delete(`/skills/${skill.id}`)
      await reloadSkillsAndGaps()
      setNotice(`${skill.name} assessment deleted.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Skill could not be deleted.'))
    }
  }

  function beginEdit(skill) {
    setEditingSkill(skill.id)
    setForm({ name: skill.name, category: skill.category, proficiency: String(skill.proficiency) })
    setSkillFormOpen(true)
  }

  function beginAdd() {
    setEditingSkill(null)
    setForm(blankSkill)
    setSkillFormOpen((open) => !open)
  }

  if (loading) return <LoadingState label="Loading your skill assessments…" />
  if (error && !skills.length && !roles.length) return <ErrorState message={error} onRetry={retryLoad} />

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-semibold text-blue-700">Workspace / Skill Gap Analysis</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-[#102D46] sm:text-[35px]">Skill Gap Analysis</h1><p className="mt-1.5 text-sm text-slate-500">Compare your self-assessed skills with role reference requirements.</p></div>
        <Button onClick={beginAdd}><Plus size={16} /> Add skill</Button>
      </header>

      {notice && <SuccessNotice>{notice}</SuccessNotice>}
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><Target size={20} /></span><div><h2 className="text-sm font-bold text-[#102D46]">Target career role</h2><p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">Choose a role to save it as your career goal and compare your skills with its benchmark requirements.</p></div></div>
        <label className="block w-full sm:w-[310px]"><span className="mb-1.5 block text-xs font-semibold text-slate-600">Career role</span><select value={roleId} onChange={chooseRole} disabled={roleLoading} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:opacity-60"><option value="">Select a target role</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}{role.is_template ? ' · reference template' : ' · personal'}</option>)}</select></label>
      </Card>

      {skillFormOpen && <Card className="p-4 sm:p-5"><form onSubmit={saveSkill} className="grid gap-3 sm:grid-cols-[1.2fr_0.8fr_0.7fr_auto_auto] sm:items-end">
        <Field label="Skill name" required maxLength={120} placeholder="Python, SQL, communication…" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
        <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Category</span><select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"><option value="technical">Technical</option><option value="soft">Soft skill</option></select></label>
        <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Proficiency (1–5)</span><select required value={form.proficiency} onChange={(event) => setForm((current) => ({ ...current, proficiency: event.target.value }))} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100">{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>Level {value}</option>)}</select></label>
        <Button type="submit">{editingSkill ? 'Save skill' : 'Add skill'}</Button><Button type="button" variant="secondary" onClick={() => { setSkillFormOpen(false); setEditingSkill(null) }}><X size={15} /> Cancel</Button>
      </form></Card>}

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Skill gap summary">
        <SummaryCard icon={Code2} title="Skills assessed" value={skills.length} detail="Across technical and soft skills" />
        <SummaryCard icon={Check} title="Strong skills" value={strongSkills.length} detail="Meeting or exceeding selected role" />
        <SummaryCard icon={Sparkles} title="Need development" value={improveSkills.length} detail="Gaps or unassessed requirements" />
      </section>

      {roleLoading && <LoadingState label="Updating your career role comparison…" />}

      <section className="grid gap-4 xl:grid-cols-12">
        <Card className="min-w-0 p-4 sm:p-5 xl:col-span-8">
          <div className="mb-4"><h2 className="text-[15px] font-bold text-[#102D46]">Current and required proficiency</h2><p className="mt-1 text-xs text-slate-500">Role benchmarks are editable prototype reference values, not job guarantees.</p></div>
          {gapAnalysis?.gaps?.length ? <div className="h-[300px] min-w-0 sm:h-[360px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 15, bottom: 8, left: 16 }} barGap={3}>
            <CartesianGrid stroke="#E4EAEE" strokeDasharray="3 5" horizontal={false} />
            <XAxis type="number" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={{ stroke: '#D4DEE5' }} />
            <YAxis type="category" dataKey="skill" width={100} tick={{ fill: '#475569', fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip formatter={(value, name) => [value == null ? 'Not assessed' : `${value} / 5`, name]} contentStyle={{ border: '1px solid #D4DEE5', borderRadius: 12, fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="current_proficiency" name="Current level" fill="#087E83" radius={[0, 5, 5, 0]} maxBarSize={15} />
            <Bar dataKey="required_proficiency" name="Required level" fill="#FB9562" radius={[0, 5, 5, 0]} maxBarSize={15} />
          </BarChart></ResponsiveContainer></div> : <EmptyState title={roleId ? 'No skill requirements for this role' : 'Choose a career role to compare'} detail={roleId ? 'This career-role benchmark does not define required skills yet.' : 'The comparison chart will show current and required levels for the selected role.'} />}
        </Card>

        <Card className="p-4 sm:p-5 xl:col-span-4">
          <h2 className="text-[15px] font-bold text-[#102D46]">Skill gap summary</h2>
          {gapAnalysis ? <>
            <p className="mt-1 text-xs text-slate-500">{gapAnalysis.role_name} · {gapAnalysis.benchmark_note}</p>
            <div className="mt-4 rounded-xl bg-blue-50 px-3.5 py-3"><p className="text-xs font-semibold text-blue-900">Skill alignment</p><p className="mt-1 text-2xl font-bold text-blue-800">{gapAnalysis.skill_alignment_percentage == null ? '—' : `${Number(gapAnalysis.skill_alignment_percentage).toFixed(1)}%`}</p><p className="mt-1 text-[11px] text-blue-800/75">Computed by the backend from assessed role requirements.</p></div>
            <div className="mt-4"><p className="mb-2 text-xs font-bold text-blue-700">Strong skills</p>{strongSkills.length ? <ul className="space-y-2">{strongSkills.map((item) => <GapRow key={item.skill} item={item} strong />)}</ul> : <p className="text-xs text-slate-500">No assessed role skills meet the required level yet.</p>}</div>
            <div className="mt-4 border-t border-slate-100 pt-4"><p className="mb-2 text-xs font-bold text-violet-700">Skills to improve</p>{improveSkills.length ? <ul className="space-y-2">{improveSkills.map((item) => <GapRow key={item.skill} item={item} />)}</ul> : <p className="text-xs text-slate-500">All assessed role requirements are met.</p>}</div>
          </> : <EmptyState title="No role selected" detail="Choose one of the available role references above to see skill requirements and gaps." />}
        </Card>
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3"><div><h2 className="text-lg font-bold text-[#102D46]">Your skill assessments</h2><p className="mt-1 text-xs text-slate-500">Self-assessed proficiency is stored on a scale from 1 to 5.</p></div></div>
        {skills.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{skills.map((skill) => <Card key={skill.id} className="p-4">
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate text-sm font-bold text-[#102D46]">{skill.name}</h3><p className="mt-1 text-[11px] capitalize text-slate-500">{skill.category} · Level {skill.proficiency} of 5</p></div><div className="flex shrink-0 gap-1"><button type="button" aria-label={`Edit ${skill.name}`} onClick={() => beginEdit(skill)} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Pencil size={15} /></button><button type="button" aria-label={`Delete ${skill.name}`} onClick={() => removeSkill(skill)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button></div></div>
          <div className="mt-3 flex gap-1.5" aria-label={`${skill.name}: proficiency level ${skill.proficiency} out of 5`}>{[1, 2, 3, 4, 5].map((level) => <span key={level} className={`h-2 flex-1 rounded-full ${level <= skill.proficiency ? 'bg-gradient-to-r from-blue-500 to-violet-500' : 'bg-slate-100'}`} />)}</div>
        </Card>)}</div> : <Card className="p-5"><EmptyState title="No skills assessed yet" detail="Add a technical or soft skill and choose your current proficiency from 1 to 5." /></Card>}
      </section>
      {student?.career_goal && !roles.some((role) => role.name.toLowerCase() === student.career_goal.toLowerCase()) && <p className="text-xs text-slate-500">Your current profile goal, “{student.career_goal}”, does not match an available benchmark. Choose a listed role to update it.</p>}
    </div>
  )
}

function SummaryCard({ icon: Icon, title, value, detail }) {
  return <Card className="flex min-w-0 items-center gap-3.5 p-4 sm:p-5"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-violet-50 text-violet-700"><Icon size={21} /></span><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-600">{title}</p><p className="mt-1 text-2xl font-bold leading-none text-[#102D46]">{value}</p><p className="mt-1.5 truncate text-[11px] text-slate-500">{detail}</p></div></Card>
}

function GapRow({ item, strong = false }) {
  return <li className={`rounded-xl px-3 py-2 ${strong ? 'bg-blue-50/70' : 'bg-violet-50/70'}`}><div className="flex items-center justify-between gap-2"><span className="truncate text-xs font-semibold text-slate-700">{item.skill}</span><span className={`shrink-0 text-[11px] font-bold tabular-nums ${strong ? 'text-blue-700' : 'text-violet-700'}`}>{item.current_proficiency == null ? 'Not assessed' : `${item.current_proficiency}/5`} <span className="font-medium text-slate-500">/ {item.required_proficiency}/5</span></span></div>{!strong && <p className="mt-1 text-[10px] text-slate-500">{item.current_proficiency == null ? 'Add this skill to record your level.' : `${item.gap} level${item.gap === 1 ? '' : 's'} below the reference.`}</p>}</li>
}
