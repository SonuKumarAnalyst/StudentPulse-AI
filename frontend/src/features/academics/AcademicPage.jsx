import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BookOpenCheck, CalendarDays, ChartNoAxesColumnIncreasing, Pencil, Plus, Trash2, Trophy, X } from 'lucide-react'
import api, { getApiErrorMessage } from '../../api/client'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Field from '../../components/ui/Field'
import { EmptyState, ErrorState, LoadingState, SuccessNotice } from '../../components/ui/Status'

const blankRecord = { assessment_name: '', marks_obtained: '', maximum_marks: '', term: '', assessment_date: '' }

async function fetchAcademicSnapshot() {
  const [{ data: subjectsData }, { data: summaryData }] = await Promise.all([
    api.get('/academics/subjects'), api.get('/academics/summary'),
  ])
  const subjects = await Promise.all(subjectsData.map(async (subject) => {
    const { data: records } = await api.get(`/academics/subjects/${subject.id}/records`)
    return { ...subject, records }
  }))
  return { subjects, summary: summaryData }
}

function percentage(value) {
  return value === null || value === undefined ? '—' : `${Number(value).toFixed(1)}%`
}

function RecordDialog({ subject, record, onClose, onSaved }) {
  const [form, setForm] = useState(record ? {
    assessment_name: record.assessment_name,
    marks_obtained: String(record.marks_obtained),
    maximum_marks: String(record.maximum_marks),
    term: record.term || '',
    assessment_date: record.assessment_date || '',
  } : blankRecord)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    const marks = Number(form.marks_obtained)
    const maximum = Number(form.maximum_marks)
    if (!Number.isFinite(marks) || !Number.isFinite(maximum) || maximum <= 0 || marks < 0 || marks > maximum) {
      setError('Enter marks from zero up to a positive maximum score.')
      return
    }
    setSaving(true)
    const payload = {
      assessment_name: form.assessment_name.trim(),
      marks_obtained: marks,
      maximum_marks: maximum,
      term: form.term.trim() || null,
      assessment_date: form.assessment_date || null,
    }
    try {
      if (record) await api.patch(`/academics/subjects/${subject.id}/records/${record.id}`, payload)
      else await api.post(`/academics/subjects/${subject.id}/records`, payload)
      await onSaved(record ? 'Assessment updated.' : 'Assessment added.')
      onClose()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The assessment could not be saved.'))
    } finally {
      setSaving(false)
    }
  }

  function update(key) {
    return (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-[#0B2035]/55 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <Card className="w-full max-w-xl p-5 sm:p-7" role="dialog" aria-modal="true" aria-labelledby="assessment-dialog-title">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div><p className="text-xs font-semibold text-blue-700">{subject.name}</p><h2 id="assessment-dialog-title" className="mt-1 text-xl font-bold text-[#102D46]">{record ? 'Edit assessment' : 'Add assessment'}</h2></div>
          <button type="button" onClick={onClose} aria-label="Close assessment form" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button>
        </div>
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Assessment name" required maxLength={120} value={form.assessment_name} onChange={update('assessment_name')} placeholder="Midterm examination" />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Marks obtained" type="number" required min="0" step="0.01" value={form.marks_obtained} onChange={update('marks_obtained')} />
            <Field label="Maximum marks" type="number" required min="0.01" step="0.01" value={form.maximum_marks} onChange={update('maximum_marks')} />
            <Field label="Semester / term" maxLength={80} value={form.term} onChange={update('term')} placeholder="Semester 2" />
            <Field label="Assessment date" type="date" value={form.assessment_date} onChange={update('assessment_date')} />
          </div>
          {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save assessment'}</Button></div>
        </form>
      </Card>
    </div>
  )
}

export default function AcademicPage() {
  const [subjects, setSubjects] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [subjectFormOpen, setSubjectFormOpen] = useState(false)
  const [subjectForm, setSubjectForm] = useState({ name: '', code: '' })
  const [editingSubject, setEditingSubject] = useState(null)
  const [recordEditor, setRecordEditor] = useState(null)

  const load = useCallback(async () => {
    try {
      const snapshot = await fetchAcademicSnapshot()
      setSubjects(snapshot.subjects)
      setSummary(snapshot.summary)
      setError('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Academic data could not be loaded.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchAcademicSnapshot()
      .then((snapshot) => {
        if (!active) return
        setSubjects(snapshot.subjects)
        setSummary(snapshot.summary)
        setError('')
      })
      .catch((requestError) => { if (active) setError(getApiErrorMessage(requestError, 'Academic data could not be loaded.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const stats = useMemo(() => new Map((summary?.subjects || []).map((item) => [item.subject_id, item])), [summary])
  const chartData = (summary?.subjects || []).filter((item) => item.percentage !== null)
  const strongest = [...chartData].sort((a, b) => b.percentage - a.percentage).slice(0, 3)
  const weakest = summary?.weaker_subjects || []

  async function saveSubject(event) {
    event.preventDefault()
    setError('')
    try {
      const payload = { name: subjectForm.name.trim(), code: subjectForm.code.trim() || null }
      if (editingSubject) await api.patch(`/academics/subjects/${editingSubject}`, payload)
      else await api.post('/academics/subjects', payload)
      setSubjectForm({ name: '', code: '' })
      setEditingSubject(null)
      setSubjectFormOpen(false)
      setNotice(editingSubject ? 'Subject updated.' : 'Subject added.')
      await load()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Subject could not be saved. Check for a duplicate subject name.'))
    }
  }

  async function deleteSubject(subject) {
    if (!window.confirm(`Delete ${subject.name} and all its assessments?`)) return
    setError('')
    try {
      await api.delete(`/academics/subjects/${subject.id}`)
      setNotice(`${subject.name} and its assessments were deleted.`)
      await load()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Subject could not be deleted.'))
    }
  }

  async function deleteRecord(subject, record) {
    if (!window.confirm(`Delete “${record.assessment_name}”?`)) return
    setError('')
    try {
      await api.delete(`/academics/subjects/${subject.id}/records/${record.id}`)
      setNotice('Assessment deleted.')
      await load()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Assessment could not be deleted.'))
    }
  }

  async function savedRecord(message) {
    setNotice(message)
    await load()
  }

  function editSubject(subject) {
    setEditingSubject(subject.id)
    setSubjectForm({ name: subject.name, code: subject.code || '' })
    setSubjectFormOpen(true)
  }

  if (loading) return <LoadingState label="Loading academic records…" />
  if (error && !summary) return <ErrorState message={error} onRetry={() => { setLoading(true); load() }} />

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-semibold text-blue-700">Workspace / Academic Analysis</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-[#102D46] sm:text-[35px]">Academic Performance</h1><p className="mt-1.5 text-sm text-slate-500">Track assessment results and see where you are thriving.</p></div>
        <Button onClick={() => { setSubjectFormOpen((value) => !value); setEditingSubject(null); setSubjectForm({ name: '', code: '' }) }}><Plus size={16} /> Add subject</Button>
      </header>

      {notice && <SuccessNotice>{notice}</SuccessNotice>}
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      {subjectFormOpen && <Card className="p-4 sm:p-5"><form onSubmit={saveSubject} className="grid gap-3 sm:grid-cols-[1fr_180px_auto_auto] sm:items-end">
        <Field label="Subject name" required maxLength={140} value={subjectForm.name} onChange={(event) => setSubjectForm((current) => ({ ...current, name: event.target.value }))} placeholder="Database Systems" />
        <Field label="Subject code (optional)" maxLength={40} value={subjectForm.code} onChange={(event) => setSubjectForm((current) => ({ ...current, code: event.target.value }))} placeholder="CS-201" />
        <Button type="submit">{editingSubject ? 'Save subject' : 'Create subject'}</Button>
        <Button type="button" variant="secondary" onClick={() => { setSubjectFormOpen(false); setEditingSubject(null) }}>Cancel</Button>
      </form></Card>}

      <section aria-label="Academic summary" className="grid gap-3 sm:grid-cols-3">
        <StatCard icon={Trophy} title="Overall academic percentage" value={percentage(summary?.overall_average_percentage)} subtitle="Weighted from recorded marks" />
        <StatCard icon={BookOpenCheck} title="Assessments recorded" value={summary?.record_count ?? 0} subtitle="Saved across your subjects" />
        <StatCard icon={ChartNoAxesColumnIncreasing} title="Subjects tracked" value={subjects.length} subtitle="Owned by your account" />
      </section>

      <section className="grid gap-4 xl:grid-cols-12">
        <Card className="min-w-0 p-4 sm:p-5 xl:col-span-8">
          <div className="mb-5"><h2 className="text-[15px] font-bold text-[#102D46]">Subject-wise performance</h2><p className="mt-1 text-xs text-slate-500">Percentages are calculated from total marks obtained and maximum marks for each subject.</p></div>
          {chartData.length ? <div className="h-[270px] min-w-0 sm:h-[320px]">
            <ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 6, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="#E4EAEE" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#D4DEE5' }} interval={0} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Subject average']} contentStyle={{ border: '1px solid #D4DEE5', borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="percentage" name="Average" radius={[7, 7, 0, 0]} maxBarSize={62}>{chartData.map((item, index) => <Cell key={item.subject_id} fill={index % 2 ? '#F47735' : '#087E83'} />)}</Bar>
            </BarChart></ResponsiveContainer>
          </div> : <EmptyState title="No marks to chart yet" detail="Add an assessment to a subject and the subject averages will appear here." />}
        </Card>

        <Card className="p-4 sm:p-5 xl:col-span-4">
          <h2 className="text-[15px] font-bold text-[#102D46]">Subject highlights</h2>
          <div className="mt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-blue-700">Strongest</p>{strongest.length ? <ul className="space-y-2">{strongest.map((item) => <Highlight key={item.subject_id} item={item} tone="blue" />)}</ul> : <p className="text-xs text-slate-500">Add marks to identify strongest subjects.</p>}</div>
          <div className="mt-5 border-t border-slate-100 pt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-violet-700">Needs attention</p>{weakest.length ? <ul className="space-y-2">{weakest.map((item) => <Highlight key={item.subject_id} item={item} tone="violet" />)}</ul> : <p className="text-xs text-slate-500">No graded subjects to compare yet.</p>}</div>
        </Card>
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3"><div><h2 className="text-lg font-bold text-[#102D46]">Subjects & assessments</h2><p className="mt-1 text-xs text-slate-500">Edit subject details or manage assessment records below.</p></div></div>
        {subjects.length ? <div className="grid gap-4 lg:grid-cols-2">{subjects.map((subject) => {
          const stat = stats.get(subject.id)
          return <Card key={subject.id} className="min-w-0 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><h3 className="truncate text-base font-bold text-[#102D46]">{subject.name}</h3><p className="mt-1 text-xs text-slate-500">{subject.code || 'No subject code'}{stat?.record_count ? ` · ${stat.record_count} assessment${stat.record_count === 1 ? '' : 's'}` : ' · No assessments'} · Average {percentage(stat?.percentage)}</p></div>
              <div className="flex gap-1"><button type="button" onClick={() => editSubject(subject)} aria-label={`Edit ${subject.name}`} title="Edit subject" className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Pencil size={16} /></button><button type="button" onClick={() => deleteSubject(subject)} aria-label={`Delete ${subject.name}`} title="Delete subject and records" className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button></div>
            </div>
            <div className="mt-4 flex items-center justify-between"><p className="text-xs font-bold text-slate-700">Assessments</p><Button variant="secondary" className="min-h-8 px-2.5 py-1 text-xs" onClick={() => setRecordEditor({ subject, record: null })}><Plus size={14} /> Add assessment</Button></div>
            {subject.records.length ? <ul className="mt-2 divide-y divide-slate-100">{subject.records.map((record) => <li key={record.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{record.assessment_name}</p><p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500"><span>{record.marks_obtained} / {record.maximum_marks} marks</span>{record.term && <span>{record.term}</span>}{record.assessment_date && <span className="inline-flex items-center gap-1"><CalendarDays size={12} />{record.assessment_date}</span>}</p></div>
              <div className="flex items-center gap-2"><span className="text-sm font-bold tabular-nums text-blue-700">{percentage(record.percentage)}</span><button type="button" onClick={() => setRecordEditor({ subject, record })} aria-label={`Edit ${record.assessment_name}`} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Pencil size={15} /></button><button type="button" onClick={() => deleteRecord(subject, record)} aria-label={`Delete ${record.assessment_name}`} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button></div>
            </li>)}</ul> : <div className="mt-3"><EmptyState title="No assessments recorded" detail="Add a test, assignment, or other result to track this subject." /></div>}
          </Card>
        })}</div> : <Card className="p-5"><EmptyState title="No subjects yet" detail="Add a subject to start tracking marks, semesters, and academic performance." /></Card>}
      </section>
      {recordEditor && <RecordDialog subject={recordEditor.subject} record={recordEditor.record} onClose={() => setRecordEditor(null)} onSaved={savedRecord} />}
    </div>
  )
}

function StatCard({ icon: Icon, title, value, subtitle }) {
  return <Card className="flex min-w-0 items-center gap-3.5 p-4 sm:p-5"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-700"><Icon size={21} /></span><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-600">{title}</p><p className="mt-1 text-2xl font-bold leading-none text-[#102D46]">{value}</p><p className="mt-1.5 truncate text-[11px] text-slate-500">{subtitle}</p></div></Card>
}

function Highlight({ item, tone }) {
  return <li className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2"><span className="min-w-0 truncate text-xs font-medium text-slate-700">{item.subject}</span><span className={`shrink-0 rounded-lg px-2 py-1 text-xs font-bold ${tone === 'blue' ? 'bg-blue-100 text-blue-700' : 'bg-violet-100 text-violet-700'}`}>{percentage(item.percentage)}</span></li>
}
