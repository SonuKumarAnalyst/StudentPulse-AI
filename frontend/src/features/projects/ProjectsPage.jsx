import PageHeader from '../../components/ui/PageHeader'
import { useConfirmation } from '../../components/ui/useConfirmation'
import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Award, ExternalLink, FolderKanban, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import api, { getApiErrorMessage } from '../../api/client'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Field from '../../components/ui/Field'
import { EmptyState, ErrorState, LoadingState, SuccessNotice } from '../../components/ui/Status'

const emptyProject = {
  title: '', description: '', technologies: '', category: 'Web application', status: 'planned',
  github_url: '', live_demo_url: '', start_date: '', completion_date: '', skills_demonstrated: '',
}
const emptyCertification = {
  title: '', issuer: '', category: 'Technical', credential_id: '', credential_url: '', issued_on: '', expires_on: '',
}
const controlClass = 'min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100'

function FormField({ label, children, className = '' }) {
  return <label className={`block ${className}`}><span className="mb-1.5 block text-xs font-semibold text-slate-700">{label}</span>{children}</label>
}

function toProjectForm(project) {
  return {
    ...emptyProject,
    ...project,
    technologies: (project.technologies || []).join(', '),
    skills_demonstrated: (project.skills_demonstrated || []).join(', '),
    start_date: project.start_date || '',
    completion_date: project.completion_date || '',
  }
}

function toCertificationForm(item) {
  return { ...emptyCertification, ...item, issued_on: item.issued_on || '', expires_on: item.expires_on || '' }
}

function splitList(value) {
  return value.split(',').map((part) => part.trim()).filter(Boolean)
}

export default function ProjectsPage() {
  const confirmAction = useConfirmation()
  const location = useLocation()
  const [projects, setProjects] = useState([])
  const [certifications, setCertifications] = useState([])
  const [projectForm, setProjectForm] = useState(null)
  const [certForm, setCertForm] = useState(null)
  const [editingProject, setEditingProject] = useState(null)
  const [editingCert, setEditingCert] = useState(null)
  const [search, setSearch] = useState('')
  const [projectStatus, setProjectStatus] = useState('all')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function reload() {
    const [{ data: projectData }, { data: certificationData }] = await Promise.all([api.get('/projects'), api.get('/certifications')])
    setProjects(projectData)
    setCertifications(certificationData)
  }

  useEffect(() => {
    let active = true
    Promise.all([api.get('/projects'), api.get('/certifications')])
      .then(([projectResponse, certificationResponse]) => {
        if (!active) return
        setProjects(projectResponse.data)
        setCertifications(certificationResponse.data)
      })
      .catch((err) => { if (active) setError(getApiErrorMessage(err, 'Projects and certifications could not be loaded.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (location.hash !== '#certifications' || loading) return
    requestAnimationFrame(() => {
      const section = document.getElementById('certifications')
      section?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
      section?.focus({ preventScroll: true })
    })
  }, [location.hash, loading])

  const visibleProjects = useMemo(() => projects.filter((item) => {
    const text = `${item.title} ${item.category} ${item.technologies.join(' ')}`.toLowerCase()
    return text.includes(search.toLowerCase()) && (projectStatus === 'all' || item.status === projectStatus)
  }), [projects, search, projectStatus])

  async function submitProject(event) {
    event.preventDefault()
    setSaving(true); setError(''); setNotice('')
    const payload = {
      ...projectForm,
      technologies: splitList(projectForm.technologies),
      skills_demonstrated: splitList(projectForm.skills_demonstrated),
      project_url: projectForm.github_url || null,
      github_url: projectForm.github_url || null,
      live_demo_url: projectForm.live_demo_url || null,
      start_date: projectForm.start_date || null,
      completion_date: projectForm.completion_date || null,
    }
    try {
      if (editingProject) await api.patch(`/projects/${editingProject}`, payload)
      else await api.post('/projects', payload)
      await reload()
      setProjectForm(null); setEditingProject(null)
      setNotice(editingProject ? 'Project updated.' : 'Project added to your portfolio.')
    } catch (err) { setError(getApiErrorMessage(err, 'Project could not be saved. Check the dates and links.')) }
    finally { setSaving(false) }
  }

  async function submitCertification(event) {
    event.preventDefault()
    setSaving(true); setError(''); setNotice('')
    const payload = { ...certForm, issued_on: certForm.issued_on || null, expires_on: certForm.expires_on || null, credential_url: certForm.credential_url || null }
    try {
      if (editingCert) await api.patch(`/certifications/${editingCert}`, payload)
      else await api.post('/certifications', payload)
      await reload()
      setCertForm(null); setEditingCert(null)
      setNotice(editingCert ? 'Certification information updated.' : 'Certification added. It is labeled as self-reported.')
    } catch (err) { setError(getApiErrorMessage(err, 'Certification could not be saved. Check the dates and verification link.')) }
    finally { setSaving(false) }
  }

  async function remove(kind, id, label) {
    if (!await confirmAction(`Delete “${label}”? This action cannot be undone.`)) return
    setError(''); setNotice('')
    try {
      await api.delete(`/${kind}/${id}`)
      await reload()
      setNotice(kind === 'projects' ? 'Project deleted.' : 'Certification deleted.')
    } catch (err) { setError(getApiErrorMessage(err, 'This record could not be deleted.')) }
  }

  async function retryPortfolio() {
    setLoading(true)
    setError('')
    try {
      await reload()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Projects and certifications could not be loaded.'))
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <LoadingState label="Loading your portfolio…" />
  if (error && !projects.length && !certifications.length && !projectForm && !certForm) return <ErrorState message={error} onRetry={retryPortfolio} />

  return (
    <div className="space-y-6">
      <PageHeader title="Projects & certifications" description="Keep your project work and credentials together.">
        <Button onClick={() => { setProjectForm({ ...emptyProject }); setEditingProject(null) }}><Plus size={16} /> Add project</Button>
        <Button variant="secondary" onClick={() => { setCertForm({ ...emptyCertification }); setEditingCert(null) }}><Plus size={16} /> Add certification</Button>
      </PageHeader>
      {notice && <SuccessNotice>{notice}</SuccessNotice>}
      {error && <p className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{error}</p>}

      {projectForm && <Card className="border-blue-200 p-4 sm:p-6" role="region" aria-labelledby="project-form-title"><div className="mb-4 flex items-center justify-between gap-3"><div><h2 id="project-form-title" className="text-base font-bold text-[#102D46]">{editingProject ? 'Edit project' : 'Add a project'}</h2><p className="mt-1 text-xs text-slate-500">Only projects you enter are shown as your achievements.</p></div><button type="button" onClick={() => setProjectForm(null)} className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100">Cancel</button></div>
        <form onSubmit={submitProject} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Field autoFocus key={editingProject || "new"} label="Project title" required maxLength={180} value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} />
          <Field label="Category" required maxLength={80} value={projectForm.category} onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })} />
          <FormField label="Status"><select className={controlClass} value={projectForm.status} onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })}><option value="planned">Planned</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select></FormField>
          <FormField label="Description" className="md:col-span-2 xl:col-span-3"><textarea className={`${controlClass} min-h-24`} maxLength={5000} value={projectForm.description || ''} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} /></FormField>
          <Field label="Technologies (comma separated)" value={projectForm.technologies} onChange={(e) => setProjectForm({ ...projectForm, technologies: e.target.value })} placeholder="React, Python, SQLite" />
          <Field label="Skills demonstrated (comma separated)" value={projectForm.skills_demonstrated} onChange={(e) => setProjectForm({ ...projectForm, skills_demonstrated: e.target.value })} />
          <Field label="GitHub repository URL" type="url" value={projectForm.github_url || ''} onChange={(e) => setProjectForm({ ...projectForm, github_url: e.target.value })} placeholder="https://github.com/…" />
          <Field label="Live deployment URL" type="url" value={projectForm.live_demo_url || ''} onChange={(e) => setProjectForm({ ...projectForm, live_demo_url: e.target.value })} placeholder="https://…" />
          <Field label="Start date" type="date" value={projectForm.start_date} onChange={(e) => setProjectForm({ ...projectForm, start_date: e.target.value })} />
          <Field label="Completion date" type="date" value={projectForm.completion_date} onChange={(e) => setProjectForm({ ...projectForm, completion_date: e.target.value })} />
          <div className="flex items-end"><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editingProject ? 'Save changes' : 'Save project'}</Button></div>
        </form>
      </Card>}

      {certForm && <Card className="border-violet-200 p-4 sm:p-6" role="region" aria-labelledby="cert-form-title"><div className="mb-4 flex items-center justify-between"><div><h2 id="cert-form-title" className="text-base font-bold text-[#102D46]">{editingCert ? 'Edit certification' : 'Add a certification'}</h2><p className="mt-1 text-xs text-slate-500">Entered credentials are self-reported; StudentPulse does not independently verify them.</p></div><button type="button" onClick={() => setCertForm(null)} className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100">Cancel</button></div>
        <form onSubmit={submitCertification} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Field autoFocus key={editingCert || "new"} label="Certification title" required maxLength={180} value={certForm.title} onChange={(e) => setCertForm({ ...certForm, title: e.target.value })} />
          <Field label="Issuing organization" maxLength={160} value={certForm.issuer || ''} onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })} />
          <Field label="Category" required maxLength={80} value={certForm.category} onChange={(e) => setCertForm({ ...certForm, category: e.target.value })} />
          <Field label="Credential ID" maxLength={160} value={certForm.credential_id || ''} onChange={(e) => setCertForm({ ...certForm, credential_id: e.target.value })} />
          <Field label="Verification URL" type="url" value={certForm.credential_url || ''} onChange={(e) => setCertForm({ ...certForm, credential_url: e.target.value })} />
          <Field label="Issue date" type="date" value={certForm.issued_on} onChange={(e) => setCertForm({ ...certForm, issued_on: e.target.value })} />
          <Field label="Expiry date (optional)" type="date" value={certForm.expires_on} onChange={(e) => setCertForm({ ...certForm, expires_on: e.target.value })} />
          <div className="flex items-end"><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editingCert ? 'Save changes' : 'Save certification'}</Button></div>
        </form>
      </Card>}

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <section aria-label="Project portfolio" className="space-y-4">
        <div className="flex flex-col justify-between gap-3"><div><h2 className="text-xl font-bold text-[#102D46]">Project portfolio <span className="text-sm font-medium text-slate-500">{projects.length}</span></h2><p className="mt-1 text-xs text-slate-500">Track work from planned through completed.</p></div><div className="flex gap-2"><label className="relative flex-1"><span className="sr-only">Search projects</span><Search className="absolute left-3 top-3 text-slate-500" size={16} /><input className={`${controlClass} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects" /></label><select className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm" aria-label="Filter by project status" value={projectStatus} onChange={(e) => setProjectStatus(e.target.value)}><option value="all">All statuses</option><option value="planned">Planned</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select></div></div>
        {visibleProjects.length ? <div className="grid gap-4">{visibleProjects.map((item) => <Card key={item.id} className="min-w-0 p-4 sm:p-5"><div className="flex items-start gap-3"><span className="hidden size-10 shrink-0 place-items-center rounded-xl sm:grid bg-blue-50 text-blue-700"><FolderKanban size={19} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold text-[#102D46]">{item.title}</h3><p className="mt-0.5 text-xs text-slate-500">{item.category}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${item.status === 'completed' ? 'bg-teal-50 text-teal-800' : item.status === 'in_progress' ? 'bg-orange-50 text-orange-800' : 'bg-slate-100 text-slate-700'}`}>{item.status.replace('_', ' ')}</span></div><p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{item.description || 'No description added.'}</p><div className="mt-3 flex flex-wrap gap-1.5">{item.technologies.map((technology) => <span key={technology} className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800">{technology}</span>)}</div>{item.skills_demonstrated?.length > 0 && <p className="mt-3 text-xs text-slate-600"><strong>Skills:</strong> {item.skills_demonstrated.join(', ')}</p>}<div className="mt-4 flex flex-wrap gap-3">{item.github_url && <a className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline" href={item.github_url} target="_blank" rel="noreferrer">GitHub <ExternalLink size={13} /></a>}{item.live_demo_url && <a className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline" href={item.live_demo_url} target="_blank" rel="noreferrer">Live demo <ExternalLink size={13} /></a>}</div><details className="mt-3 border-t border-slate-100 pt-3"><summary className="cursor-pointer text-xs font-semibold text-slate-600">Project details and dates</summary><p className="mt-2 text-xs text-slate-500">{item.start_date || 'Start date not set'} → {item.completion_date || (item.status === 'completed' ? 'Completion date not set' : 'Ongoing')}</p></details><div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3"><Button variant="secondary" onClick={() => { setEditingProject(item.id); setProjectForm(toProjectForm(item)) }}><Pencil size={14} /> Edit</Button><Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => remove('projects', item.id, item.title)}><Trash2 size={14} /> Delete</Button></div></div></div></Card>)}</div> : <Card className="p-4"><EmptyState title={projects.length ? 'No projects match these filters' : 'Your project portfolio is empty'} detail={projects.length ? 'Adjust the search or status filter.' : 'Add a project when you are ready. Planned work is clearly separated from completed work.'} /></Card>}
      </section>

      <section id="certifications" tabIndex={-1} aria-label="Certifications" className="scroll-mt-24 space-y-4 focus-visible:outline-none"><div><h2 className="text-xl font-bold text-[#102D46]">Certifications <span className="text-sm font-medium text-slate-500">{certifications.length}</span></h2><p className="mt-1 text-xs text-slate-500">Credentials you choose to add to your profile.</p></div>{certifications.length ? <div className="grid gap-4">{certifications.map((item) => <Card key={item.id} className="border-t-2 border-t-kiet-orange p-4 sm:p-5"><div className="flex gap-3"><span className="hidden size-10 shrink-0 place-items-center rounded-xl sm:grid bg-violet-50 text-violet-700"><Award size={20} /></span><div className="min-w-0 flex-1"><h3 className="font-bold text-[#102D46]">{item.title}</h3><p className="mt-1 text-xs text-slate-600">{item.issuer || 'Issuer not provided'} · {item.category}</p><p className="mt-2 text-xs font-semibold text-amber-800">Self-reported · not independently verified</p>{item.credential_id && <p className="mt-2 text-xs text-slate-500">Credential ID: {item.credential_id}</p>}<p className="mt-1 text-xs text-slate-500">Issued {item.issued_on || 'date not provided'}{item.expires_on ? ` · Expires ${item.expires_on}` : ''}</p>{item.credential_url && <a className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline" href={item.credential_url} target="_blank" rel="noreferrer">Open credential link <ExternalLink size={13} /></a>}<div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3"><Button variant="secondary" onClick={() => { setEditingCert(item.id); setCertForm(toCertificationForm(item)) }}><Pencil size={14} /> Edit</Button><Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => remove('certifications', item.id, item.title)}><Trash2 size={14} /> Delete</Button></div></div></div></Card>)}</div> : <Card className="p-4"><EmptyState title="No certifications yet" detail="Add credentials you have earned. They will be shown as self-reported unless independently verified through a future integration." /></Card>}</section>
      </div>
    </div>
  )
}
