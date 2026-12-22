import PageHeader from '../../components/ui/PageHeader'
import { useConfirmation } from '../../components/ui/useConfirmation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, BriefcaseBusiness, Check, CircleAlert, CircleCheck, CircleDashed, Code2, Compass, Gauge, Lightbulb, Pencil, Plus, Search, Sparkles, Target, Trash2, X } from 'lucide-react'
import api, { getApiErrorMessage } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Field from '../../components/ui/Field'
import { EmptyState, ErrorState, LoadingState, SuccessNotice } from '../../components/ui/Status'

const blankSkill = { name: '', category: '', proficiency: '3' }
const proficiencyLevels = [1, 2, 3, 4, 5]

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

function getSkillStatus(gap) {
  if (gap.current_proficiency == null) return { label: 'Not assessed', tone: 'slate', icon: CircleDashed }
  if (gap.current_proficiency >= gap.required_proficiency) return { label: 'Strong', tone: 'teal', icon: CircleCheck }
  return { label: 'Needs improvement', tone: 'orange', icon: CircleAlert }
}

function formatDifference(gap) {
  if (gap.current_proficiency == null) return 'Not assessed'
  if (gap.current_proficiency < gap.required_proficiency) {
    const difference = gap.required_proficiency - gap.current_proficiency
    return `${difference} level${difference === 1 ? '' : 's'} below`
  }
  if (gap.current_proficiency > gap.required_proficiency) {
    const difference = gap.current_proficiency - gap.required_proficiency
    return `${difference} level${difference === 1 ? '' : 's'} above`
  }
  return 'At target'
}

function getCategory(skill) {
  if (skill.category === 'technical') return 'Technical'
  if (skill.category === 'soft') return 'Soft skill'
  return 'Category not specified'
}

function MetricCard({ icon: Icon, label, value, detail, tone = 'teal' }) {
  const tones = {
    teal: 'bg-teal-50 text-kiet-teal',
    orange: 'bg-orange-50 text-kiet-orange',
    navy: 'bg-slate-100 text-kiet-navy',
    slate: 'bg-slate-100 text-slate-500',
  }
  return (
    <Card className="flex min-w-0 items-center gap-3 p-4 sm:p-5">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tones[tone]}`}><Icon size={19} aria-hidden="true" /></span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-bold leading-none tabular-nums text-kiet-navy">{value}</p>
        <p className="mt-1.5 text-xs leading-4 text-slate-500">{detail}</p>
      </div>
    </Card>
  )
}

function LevelScale({ current, required, name }) {
  const assessed = current != null
  return (
    <div
      className="relative pt-1"
      role="img"
      aria-label={`${name}: ${assessed ? `current level ${current} of 5` : 'not assessed'}; required level ${required} of 5`}
    >
      <div className="flex gap-1" aria-hidden="true">
        {proficiencyLevels.map((level) => (
          <span
            key={level}
            className={`h-2.5 flex-1 rounded-sm ${assessed && level <= current ? 'bg-kiet-teal' : 'bg-slate-100'}`}
          />
        ))}
      </div>
      <span
        className="pointer-events-none absolute -top-0.5 h-5 z-10 w-0.5 -translate-x-1/2 bg-kiet-orange"
        style={{ left: `${required * 20}%` }}
        aria-hidden="true"
      >
        <span className="absolute -top-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-kiet-orange" />
      </span>
      <div className="mt-1.5 grid grid-cols-5 justify-items-end text-xs tabular-nums text-slate-500" aria-hidden="true">
        {proficiencyLevels.map((level) => <span key={level}>{level}</span>)}
      </div>
    </div>
  )
}

function RequirementCard({ item, roleName, category, onAssess }) {
  const status = getSkillStatus(item)
  const StatusIcon = status.icon
  const statusTone = {
    teal: 'border-teal-100 bg-teal-50 text-teal-800',
    orange: 'border-orange-100 bg-orange-50 text-orange-800',
    slate: 'border-slate-200 bg-slate-50 text-slate-600',
  }[status.tone]

  let action
  if (item.current_proficiency == null) {
    action = 'Assess this skill to establish your current level.'
  } else if (item.current_proficiency < item.required_proficiency) {
    action = `Build evidence through practice, then reassess against level ${item.required_proficiency}.`
  } else {
    action = 'Maintain this skill and look for opportunities to demonstrate it in coursework or projects.'
  }

  return (
    <article className="border-b border-slate-200 py-5 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-kiet-navy">{item.skill}</h3>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${statusTone}`}>
          <StatusIcon size={13} aria-hidden="true" />{status.label}
        </span>
      </div>
      <div className="my-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-600">
        <span>Current <strong>{item.current_proficiency == null ? '—' : `${item.current_proficiency}/5`}</strong></span>
        <span>Target <strong>{item.required_proficiency}/5</strong></span>
        <span>{formatDifference(item)}</span>
      </div>
      <LevelScale current={item.current_proficiency} required={item.required_proficiency} name={item.skill} />
      <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
        <details className="min-w-0 flex-1 py-2 text-[13px] leading-5 text-slate-600">
          <summary className="font-semibold">Suggested next step</summary>
          <p className="mt-2">{action}</p>
          <p className="mt-1 text-xs text-slate-500">{category} · Listed in the {roleName} benchmark</p>
        </details>
        <Button type="button" variant="secondary" className="px-3 text-xs" onClick={() => onAssess(item)}>
          <Pencil size={14} />{item.current_proficiency == null ? 'Assess skill' : 'Review assessment'}
        </Button>
      </div>
    </article>
  )
}

function PriorityCard({ item, onAssess }) {
  const missing = item.current_proficiency == null
  const difference = missing ? null : Math.max(item.required_proficiency - item.current_proficiency, 0)
  return (
    <li className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white p-3">
      <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${missing ? 'bg-slate-100 text-slate-500' : 'bg-orange-50 text-kiet-orange'}`}>
        {missing ? <CircleDashed size={15} /> : <Target size={15} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <p className="text-xs font-bold text-kiet-navy">{item.skill}</p>
          <span className="text-xs font-semibold tabular-nums text-slate-500">{missing ? 'No assessment' : `${difference} level${difference === 1 ? '' : 's'} to target`}</span>
        </div>
        <p className="mt-1 text-xs leading-4 text-slate-500">{missing ? 'Assess this requirement before interpreting your role alignment.' : `Current ${item.current_proficiency}/5 · benchmark ${item.required_proficiency}/5`}</p>
        <button type="button" onClick={() => onAssess(item)} className="mt-2 min-h-8 rounded-md text-xs font-bold text-kiet-teal underline decoration-teal-200 underline-offset-2 transition hover:text-kiet-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal">
          {missing ? 'Add assessment' : 'Update assessment'}
        </button>
      </div>
    </li>
  )
}

function SkillCard({ skill, onEdit, onRemove }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-4 transition duration-200 hover:border-kiet-teal/25 hover:shadow-[0_8px_24px_rgba(16,45,70,0.055)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-sm font-bold text-kiet-navy">{skill.name}</h3>
          <p className="mt-1 text-xs text-slate-500">{getCategory(skill)} <span className="mx-1">·</span> Self-assessed</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <button type="button" aria-label={`Edit ${skill.name} assessment`} onClick={() => onEdit(skill)} className="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-teal-50 hover:text-kiet-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal">
            <Pencil size={14} />
          </button>
          <button type="button" aria-label={`Delete ${skill.name} assessment`} onClick={() => onRemove(skill)} className="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      <div className="mt-4 flex items-end justify-between gap-2">
        <p className="text-xs font-semibold text-slate-600">Current level</p>
        <p className="text-sm font-bold tabular-nums text-kiet-navy">{skill.proficiency}<span className="font-medium text-slate-500"> / 5</span></p>
      </div>
      <div className="mt-2 flex gap-1.5" role="img" aria-label={`${skill.name}: self-assessed level ${skill.proficiency} of 5`}>
        {proficiencyLevels.map((level) => <span key={level} className={`h-2 flex-1 rounded-sm ${level <= skill.proficiency ? 'bg-kiet-teal' : 'bg-slate-100'}`} />)}
      </div>
    </article>
  )
}

export default function SkillsPage() {
  const confirmAction = useConfirmation()
  const { student, setStudent } = useAuth()
  const [skills, setSkills] = useState([])
  const [roles, setRoles] = useState([])
  const [roleId, setRoleId] = useState('')
  const [gapAnalysis, setGapAnalysis] = useState(null)
  const [loading, setLoading] = useState(true)
  const [roleLoading, setRoleLoading] = useState(false)
  const [formSaving, setFormSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [skillFormOpen, setSkillFormOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState(null)
  const [form, setForm] = useState(blankSkill)
  const [skillSearch, setSkillSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [loadAttempt, setLoadAttempt] = useState(0)

  const loadSnapshot = useCallback(async () => {
    try {
      const snapshot = await fetchSkillsSnapshot()
      setSkills(snapshot.skills)
      setRoles(snapshot.roles)
      setRoleId(snapshot.roleId)
      setGapAnalysis(snapshot.gapAnalysis)
      setError('')
      return true
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Skills and career roles could not be loaded.'))
      return false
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
  }, [loadAttempt])

  const selectedRole = roles.find((role) => String(role.id) === roleId) || null
  const requirements = gapAnalysis?.gaps || []
  const strongSkills = requirements.filter((gap) => gap.current_proficiency != null && gap.current_proficiency >= gap.required_proficiency)
  const missingSkills = requirements.filter((gap) => gap.current_proficiency == null)
  const skillsToImprove = requirements.filter((gap) => gap.current_proficiency != null && gap.current_proficiency < gap.required_proficiency)
  const priorities = [...missingSkills, ...skillsToImprove].sort((a, b) => {
    const aMissing = a.current_proficiency == null
    const bMissing = b.current_proficiency == null
    if (aMissing !== bMissing) return aMissing ? -1 : 1
    if (aMissing) return b.required_proficiency - a.required_proficiency
    return (b.gap || 0) - (a.gap || 0) || b.required_proficiency - a.required_proficiency
  }).slice(0, 4)

  const filteredSkills = useMemo(() => {
    const query = skillSearch.trim().toLowerCase()
    return skills.filter((skill) => (categoryFilter === 'all' || skill.category === categoryFilter)
      && (!query || skill.name.toLowerCase().includes(query)))
  }, [skills, skillSearch, categoryFilter])

  const roleCoverage = requirements.length
    ? Math.round((Number(gapAnalysis.assessed_requirements || 0) / requirements.length) * 100)
    : 0

  async function chooseRole(event) {
    const nextId = event.target.value
    const targetRole = roles.find((role) => String(role.id) === nextId)
    setError('')
    setNotice('')
    setRoleLoading(true)
    try {
      const { data: profile } = await api.patch('/profile/me', { career_goal: targetRole?.name || null })
      setStudent(profile)
      setRoleId(nextId)
      setGapAnalysis(null)
      if (nextId) {
        const { data } = await api.get('/skill-gaps', { params: { role_id: nextId } })
        setGapAnalysis(data)
        setNotice(`Skill comparison updated for ${data.role_name}.`)
      } else {
        setNotice('Career goal cleared from your profile.')
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The selected role could not be saved or its benchmark could not be loaded.'))
    } finally {
      setRoleLoading(false)
    }
  }

  async function refreshAfterMutation() {
    return loadSnapshot()
  }

  function openSkillForm(skill = null, requirement = null) {
    setNotice('')
    setError('')
    setEditingSkill(skill?.id ?? null)
    setForm(skill
      ? { name: skill.name, category: skill.category, proficiency: String(skill.proficiency) }
      : { ...blankSkill, name: requirement?.skill || '' })
    setSkillFormOpen(true)
  }

  function beginAssess(requirement) {
    const matches = skills.filter((skill) => skill.name.toLowerCase() === requirement.skill.toLowerCase())
    const sameLevel = matches.filter((skill) => skill.proficiency === requirement.current_proficiency)
    if (matches.length > 1 && sameLevel.length !== 1) {
      setError(`More than one assessment matches “${requirement.skill}”. Use the saved skill cards below to choose the correct category before editing.`)
      setNotice('')
      return
    }
    const matchingSkill = matches.length === 1 ? matches[0] : sameLevel[0]
    openSkillForm(matchingSkill || null, requirement)
  }

  async function saveSkill(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    const payload = { name: form.name.trim(), category: form.category, proficiency: Number(form.proficiency) }
    if (!payload.name || !['technical', 'soft'].includes(payload.category) || !Number.isInteger(payload.proficiency) || payload.proficiency < 1 || payload.proficiency > 5) {
      setError('Enter a skill name, choose a category, and select a proficiency from 1 to 5.')
      return
    }
    setFormSaving(true)
    try {
      if (editingSkill) await api.patch(`/skills/${editingSkill}`, payload)
      else await api.post('/skills', payload)
      setSkillFormOpen(false)
      setEditingSkill(null)
      setForm(blankSkill)
      const refreshed = await refreshAfterMutation()
      setNotice(refreshed
        ? editingSkill ? 'Skill assessment updated.' : 'Skill added and assessed.'
        : 'Skill assessment saved, but updated data could not be refreshed yet.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Skill could not be saved. Check for a duplicate skill in this category.'))
    } finally {
      setFormSaving(false)
    }
  }

  async function removeSkill(skill) {
    if (!await confirmAction(`Delete the ${skill.name} skill assessment?`)) return
    setError('')
    setNotice('')
    setDeletingId(skill.id)
    try {
      await api.delete(`/skills/${skill.id}`)
      const refreshed = await refreshAfterMutation()
      setNotice(refreshed
        ? `${skill.name} assessment deleted.`
        : `${skill.name} assessment deleted, but updated data could not be refreshed yet.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Skill could not be deleted.'))
    } finally {
      setDeletingId(null)
    }
  }

  function retryLoad() {
    setLoading(true)
    setError('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  if (loading) return <LoadingState label="Loading your skills intelligence workspace…" />
  if (error && !skills.length && !roles.length) return <ErrorState message={error} onRetry={retryLoad} />

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title="Skill gap analysis" description="See how your self-assessments compare with your target role.">
        <Button onClick={() => skillFormOpen ? setSkillFormOpen(false) : openSkillForm()} className="shrink-0">
            {skillFormOpen ? <X size={15} /> : <Plus size={16} />}{skillFormOpen ? 'Close form' : 'Add assessment'}
          </Button>
      </PageHeader>

      {notice && <SuccessNotice>{notice}</SuccessNotice>}
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      {skillFormOpen && (
        <Card className="border-kiet-teal/20 p-4 sm:p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-wide text-kiet-teal">{editingSkill ? 'Update your saved record' : 'Self-assessment'}</p><h2 className="mt-1 text-base font-bold text-kiet-navy">{editingSkill ? 'Edit skill assessment' : 'Assess a skill'}</h2><p className="mt-1 text-xs leading-5 text-slate-500">This updates your self-reported level; it does not verify the skill or alter the role benchmark.</p></div>
            <button type="button" onClick={() => { setSkillFormOpen(false); setEditingSkill(null); setForm(blankSkill) }} disabled={formSaving} aria-label="Close skill form" className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"><X size={17} /></button>
          </div>
          <form onSubmit={saveSkill} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(150px,.8fr)_minmax(145px,.7fr)_auto_auto] sm:items-end">
            <Field autoFocus key={editingSkill || "new"} label="Skill name" required maxLength={120} placeholder="Python, SQL, communication…" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Category</span><select required value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10"><option value="" disabled>Choose category</option><option value="technical">Technical</option><option value="soft">Soft skill</option></select></label>
            <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Current proficiency</span><select required value={form.proficiency} onChange={(event) => setForm((current) => ({ ...current, proficiency: event.target.value }))} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10">{proficiencyLevels.map((value) => <option key={value} value={value}>Level {value} of 5</option>)}</select></label>
            <Button type="submit" disabled={formSaving}>{formSaving ? 'Saving…' : editingSkill ? 'Save changes' : 'Save assessment'}</Button>
            <Button type="button" variant="secondary" disabled={formSaving} onClick={() => { setSkillFormOpen(false); setEditingSkill(null); setForm(blankSkill) }}>Cancel</Button>
          </form>
          <p className="mt-3 text-xs text-slate-500">The 1–5 scale is a self-assessment. Choose the level that best reflects your current ability; an unassessed skill is never treated as level 0.</p>
        </Card>
      )}

      <section aria-label="Career role selection" className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(280px,.85fr)]">
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-kiet-teal"><BriefcaseBusiness size={19} /></span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-kiet-navy">Choose your target role</h2>
                <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">Changing roles updates your profile goal.</p>
              </div>
            </div>
            <label className="block w-full sm:max-w-[330px]">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Career role</span>
              <select value={roleId} onChange={chooseRole} disabled={roleLoading} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-kiet-navy outline-none transition focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10 disabled:cursor-wait disabled:opacity-60">
                <option value="">Choose a role benchmark</option>
                {roles.map((role) => <option key={role.id} value={role.id}>{role.name}{role.is_template ? ' · shared reference' : ' · your role'}</option>)}
              </select>
            </label>
          </div>
          {roleLoading && <p className="mt-3 flex items-center gap-2 text-xs font-medium text-kiet-teal" role="status"><Activity size={14} className="animate-pulse" />Saving your goal and loading the role comparison…</p>}
          {selectedRole ? (
            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-kiet-navy">{selectedRole.name}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${selectedRole.is_template ? 'bg-teal-50 text-teal-800' : 'bg-orange-50 text-orange-800'}`}>{selectedRole.is_template ? 'Shared benchmark' : 'Personal benchmark'}</span>
                  </div>
                  {selectedRole.description && <p className="mt-1.5 max-w-3xl text-xs leading-5 text-slate-600">{selectedRole.description}</p>}
                </div>
                <span className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold tabular-nums text-slate-600">{requirements.length} role requirement{requirements.length === 1 ? '' : 's'}</span>
              </div>
              {selectedRole.benchmark_note && <p className="mt-3 border-t border-slate-200/70 pt-3 text-xs leading-4 text-slate-500"><span className="font-bold text-slate-600">Benchmark note:</span> {selectedRole.benchmark_note}</p>}
            </div>
          ) : (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-dashed border-teal-200 bg-teal-50/50 p-4">
              <Compass size={17} className="mt-0.5 shrink-0 text-kiet-teal" />
              <div><p className="text-xs font-bold text-kiet-navy">{roles.length ? 'Select a role to unlock your comparison' : 'No role benchmarks are available'}</p><p className="mt-1 text-xs leading-5 text-slate-600">{roles.length ? 'We’ll compare each listed requirement with your actual assessment data. Skills without an assessment remain unassessed—not zero.' : 'You can still record and manage your technical and soft-skill assessments below.'}</p></div>
            </div>
          )}
          {student?.career_goal && !roles.some((role) => role.name.toLowerCase() === student.career_goal.toLowerCase()) && (
            <p className="mt-3 text-xs leading-4 text-orange-800">Your saved goal “{student.career_goal}” has no matching available benchmark. Choose a listed role to update the goal.</p>
          )}
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Role alignment overview</p><h2 className="mt-1 text-sm font-bold text-kiet-navy">{selectedRole ? 'Assessed skill alignment' : 'Waiting for a role selection'}</h2></div>
            <span className="grid size-9 place-items-center rounded-xl bg-orange-50 text-kiet-orange"><Gauge size={18} /></span>
          </div>
          {gapAnalysis ? (
            <>
              <div className="mt-4 flex items-end gap-2">
                <p className="text-4xl font-bold leading-none tracking-tight tabular-nums text-kiet-navy">{gapAnalysis.skill_alignment_percentage == null ? '—' : `${Number(gapAnalysis.skill_alignment_percentage).toFixed(1)}%`}</p>
                <p className="pb-0.5 text-xs text-slate-500">alignment across assessed requirements</p>
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs"><span className="font-semibold text-slate-600">Requirement assessment coverage</span><span className="font-bold tabular-nums text-kiet-navy">{gapAnalysis.assessed_requirements} / {requirements.length}</span></div>
                {requirements.length > 0
                  ? <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="meter" aria-label="Assessed role requirement coverage" aria-valuemin={0} aria-valuemax={requirements.length} aria-valuenow={gapAnalysis.assessed_requirements} aria-valuetext={`${gapAnalysis.assessed_requirements} of ${requirements.length} requirements assessed`}>
                    <span className="block h-full rounded-full bg-kiet-teal transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${roleCoverage}%` }} />
                  </div>
                  : <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">No role requirements are defined for coverage yet.</p>}
                <p className="mt-2 text-xs leading-4 text-slate-500">The alignment score covers assessed requirements only. Missing assessments are excluded from that calculation; this is not a hiring or placement prediction.</p>
              </div>
            </>
          ) : (
            <div className="mt-4 rounded-xl bg-slate-50 px-4 py-5 text-center">
              <p className="text-2xl font-bold text-slate-300">—</p>
              <p className="mt-1 text-xs leading-4 text-slate-500">Select a role with benchmark requirements to view calculated alignment and coverage.</p>
            </div>
          )}
        </Card>
      </section>

      {gapAnalysis && (
        <>
          <section aria-label="Role skill summary" className="metric-strip grid sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard icon={Code2} label="Skills assessed for role" value={gapAnalysis.assessed_requirements} detail={`Of ${requirements.length} benchmark requirements`} tone="teal" />
            <MetricCard icon={Check} label="Strong matches" value={strongSkills.length} detail="Assessed at or above target" tone="teal" />
            <MetricCard icon={Target} label="Needs improvement" value={skillsToImprove.length} detail="Assessed below expected level" tone="orange" />
            <MetricCard icon={CircleDashed} label="Not assessed" value={missingSkills.length} detail="Excluded from alignment score" tone="slate" />
          </section>

          <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,.8fr)]">
            <Card className="min-w-0 p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div><p className="text-xs font-bold uppercase tracking-wide text-kiet-teal">Skill-by-skill evidence</p><h2 className="mt-1 text-base font-bold text-kiet-navy">Benchmark comparison</h2><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">Compare your self-reported levels with the role requirements. An empty bar means you haven’t assessed that skill.</p></div>
                <div className="flex shrink-0 gap-3 text-xs font-semibold text-slate-500"><span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-sm bg-kiet-teal" />Current</span><span className="inline-flex items-center gap-1.5"><i className="h-3 w-0.5 bg-kiet-orange" />Required</span></div>
              </div>
              {requirements.length ? (
                <div className="space-y-3">
                  {requirements.map((item) => {
                    const matches = skills.filter((skill) => skill.name.toLowerCase() === item.skill.toLowerCase())
                    const sameLevel = matches.filter((skill) => skill.proficiency === item.current_proficiency)
                    const categoryMatch = matches.length === 1 ? matches[0] : sameLevel.length === 1 ? sameLevel[0] : null
                    return <RequirementCard key={item.skill} item={item} roleName={gapAnalysis.role_name} category={categoryMatch ? getCategory(categoryMatch) : 'Category not specified'} onAssess={beginAssess} />
                  })}
                </div>
              ) : <EmptyState title="This role has no skill requirements" detail="The selected benchmark does not define requirements yet, so a skill comparison cannot be calculated." />}
              {requirements.length > 0 && <p className="mt-4 text-xs leading-4 text-slate-500">Role requirements do not include category metadata. Categories shown here are taken from a matching self-assessment when available; otherwise the category is not specified.</p>}
            </Card>

            <div className="space-y-4">
              <Card className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-orange-50 text-kiet-orange"><Sparkles size={17} /></span>
                  <div><p className="text-xs font-bold uppercase tracking-wide text-kiet-orange-strong">Suggested focus</p><h2 className="mt-1 text-sm font-bold text-kiet-navy">Recommended learning priorities</h2></div>
                </div>
                <p className="mt-2 text-xs leading-4 text-slate-500">Ordered from unassessed requirements to the largest recorded gaps. Suggestions use this role’s benchmark and your assessment data.</p>
                {priorities.length ? (
                  <ol className="mt-3 space-y-2">{priorities.map((item, index) => <PriorityCard key={item.skill} item={item} rank={index + 1} onAssess={beginAssess} />)}</ol>
                ) : <div className="mt-3"><EmptyState title={requirements.length ? 'No current gaps to prioritize' : 'No requirements to prioritize'} detail={requirements.length ? 'Every assessed requirement currently meets its benchmark.' : 'Choose another role benchmark to see skill priorities.'} /></div>}
              </Card>

              <Card className="p-4 sm:p-5">
                <div className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-50 text-kiet-teal"><Compass size={17} /></span><div><h2 className="text-sm font-bold text-kiet-navy">How to use this comparison</h2><p className="mt-1 text-xs leading-4 text-slate-500">A practical reading guide</p></div></div>
                <ul className="mt-3 space-y-2.5 text-xs leading-4 text-slate-600">
                  <li className="flex gap-2"><span className="mt-1 size-1.5 shrink-0 rounded-full bg-kiet-teal" /><span><b className="text-slate-700">Strong</b> means your recorded level meets or exceeds this benchmark.</span></li>
                  <li className="flex gap-2"><span className="mt-1 size-1.5 shrink-0 rounded-full bg-kiet-orange" /><span><b className="text-slate-700">Needs improvement</b> means the recorded level is below the benchmark.</span></li>
                  <li className="flex gap-2"><span className="mt-1 size-1.5 shrink-0 rounded-full bg-slate-300" /><span><b className="text-slate-700">Not assessed</b> means there is no matched skill record; it is not a zero.</span></li>
                </ul>
              </Card>
            </div>
          </section>
        </>
      )}

      <section aria-label="Your saved skill assessments">
        <div className="mb-3 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          <div><p className="text-xs font-bold uppercase tracking-wide text-kiet-teal">Your evidence</p><h2 className="mt-1 text-lg font-bold tracking-tight text-kiet-navy">Skill assessments</h2><p className="mt-1 text-xs text-slate-500">{skills.length} saved self-assessment{skills.length === 1 ? '' : 's'} across technical and soft skills.</p></div>
          {skills.length > 0 && <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <label className="relative block w-full sm:w-56"><span className="sr-only">Search skill assessments</span><Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input type="search" value={skillSearch} onChange={(event) => setSkillSearch(event.target.value)} placeholder="Search assessments" className="min-h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none transition focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10" /></label>
            <div className="flex shrink-0 rounded-xl border border-slate-200 bg-white p-1" role="group" aria-label="Filter skill assessments by category">
              {[['all', 'All'], ['technical', 'Technical'], ['soft', 'Soft']].map(([value, label]) => <button key={value} type="button" aria-pressed={categoryFilter === value} onClick={() => setCategoryFilter(value)} className={`min-h-9 flex-1 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal ${categoryFilter === value ? 'bg-kiet-navy text-white' : 'text-slate-500 hover:bg-slate-50 hover:text-kiet-navy'}`}>{label}</button>)}
            </div>
          </div>}
        </div>
        {skills.length ? filteredSkills.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filteredSkills.map((skill) => <SkillCard key={skill.id} skill={skill} onEdit={openSkillForm} onRemove={removeSkill} />)}</div>
        ) : <Card className="p-5"><EmptyState title="No assessments match this filter" detail="Try another search or category, or clear the search field." /></Card> : (
          <Card className="p-5 sm:p-6">
            <div className="mx-auto max-w-lg text-center">
              <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-teal-50 text-kiet-teal"><Code2 size={20} /></span>
              <h3 className="mt-3 text-sm font-bold text-kiet-navy">No skills assessed yet</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500">Add a technical or soft skill with your current self-assessed level. Until then, role requirements stay clearly marked as not assessed.</p>
              <Button className="mt-4" onClick={() => openSkillForm()}><Plus size={15} /> Add your first assessment</Button>
            </div>
          </Card>
        )}
      </section>

      {skills.length > 0 && <p className="flex items-start gap-2 text-xs leading-4 text-slate-500"><Lightbulb size={13} className="mt-0.5 shrink-0 text-kiet-teal" />Skill levels are self-reported and have not been independently verified. Role benchmarks are reference data; alignment is not a placement probability, certification, or guarantee of employability.</p>}
      {deletingId != null && <span className="sr-only" role="status">Deleting skill assessment…</span>}
    </div>
  )
}
