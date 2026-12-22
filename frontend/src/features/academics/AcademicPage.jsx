import PageHeader from '../../components/ui/PageHeader'
import Modal from '../../components/ui/Modal'
import { useConfirmation } from '../../components/ui/useConfirmation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownRight, ArrowUpRight, BookOpenCheck, CalendarDays, ChartNoAxesColumnIncreasing, ChevronDown, ChevronUp, Clock3, Pencil, Plus, Search, Target, Trash2, Trophy, X } from 'lucide-react'
import api, { getApiErrorMessage } from '../../api/client'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Field from '../../components/ui/Field'
import { EmptyState, ErrorState, LoadingState, SuccessNotice } from '../../components/ui/Status'

const blankRecord = { assessment_name: '', marks_obtained: '', maximum_marks: '', term: '', assessment_date: '' }

async function fetchAcademicSnapshot(signal) {
  const [{ data: subjectsData }, { data: summaryData }] = await Promise.all([
    api.get('/academics/subjects', { signal }), api.get('/academics/summary', { signal }),
  ])
  const subjects = await Promise.all(subjectsData.map(async (subject) => {
    const { data: records } = await api.get(`/academics/subjects/${subject.id}/records`, { signal })
    return { ...subject, records }
  }))
  return { subjects, summary: summaryData }
}

function percentage(value) {
  return value === null || value === undefined || !Number.isFinite(Number(value)) ? '—' : `${Number(value).toFixed(1)}%`
}

function assessmentDate(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00`)
  return new Date(value)
}

function formatAssessmentDate(value) {
  const date = assessmentDate(value)
  if (!value || Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

function formatAxisDate(value, includeYear) {
  const date = new Date(Number(value))
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, includeYear
    ? { month: 'short', year: '2-digit' }
    : { month: 'short', day: 'numeric' }).format(date)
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
    if (!form.assessment_name.trim()) {
      setError('Enter an assessment name.')
      return
    }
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
    <Modal onClose={onClose} busy={saving} aria-labelledby="assessment-dialog-title" className="w-[560px] rounded-panel">
      <Card className="p-5 sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div><p className="text-xs font-semibold text-blue-700">{subject.name}</p><h2 id="assessment-dialog-title" className="mt-1 text-xl font-bold text-[#102D46]">{record ? 'Edit assessment' : 'Add assessment'}</h2></div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close assessment form" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"><X size={19} /></button>
        </div>
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Assessment name" required maxLength={120} value={form.assessment_name} onChange={update('assessment_name')} placeholder="Midterm examination" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Marks obtained" type="number" required min="0" step="0.01" value={form.marks_obtained} onChange={update('marks_obtained')} />
            <Field label="Maximum marks" type="number" required min="0.01" step="0.01" value={form.maximum_marks} onChange={update('maximum_marks')} />
            <Field label="Semester / term" maxLength={80} value={form.term} onChange={update('term')} placeholder="Semester 2" />
            <Field label="Assessment date" type="date" value={form.assessment_date} onChange={update('assessment_date')} />
          </div>
          {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save assessment'}</Button></div>
        </form>
      </Card>
    </Modal>
  )
}

export default function AcademicPage() {
  const confirmAction = useConfirmation()
  const [subjects, setSubjects] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [subjectFormOpen, setSubjectFormOpen] = useState(false)
  const [subjectForm, setSubjectForm] = useState({ name: '', code: '' })
  const [subjectSaving, setSubjectSaving] = useState(false)
  const [editingSubject, setEditingSubject] = useState(null)
  const [recordEditor, setRecordEditor] = useState(null)
  const [selectedTrendSubjectId, setSelectedTrendSubjectId] = useState('')
  const [subjectSearch, setSubjectSearch] = useState('')
  const [expandedSubjects, setExpandedSubjects] = useState({})
  const [loadAttempt, setLoadAttempt] = useState(0)

  const load = useCallback(async () => {
    try {
      const snapshot = await fetchAcademicSnapshot()
      setSubjects(snapshot.subjects)
      setSummary(snapshot.summary)
      setError('')
      return true
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Academic data could not be loaded.'))
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchAcademicSnapshot(controller.signal)
      .then((snapshot) => {
        if (controller.signal.aborted) return
        setSubjects(snapshot.subjects)
        setSummary(snapshot.summary)
        setError('')
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Academic data could not be loaded.'))
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [loadAttempt])

  const stats = useMemo(() => new Map((summary?.subjects || []).map((item) => [item.subject_id, item])), [summary])
  const chartData = (summary?.subjects || []).filter((item) => item.percentage !== null && Number.isFinite(Number(item.percentage)))
  const chartDataByAverage = [...chartData].sort((a, b) => a.percentage - b.percentage)
  const visibleChartData = chartDataByAverage.slice(0, 8)
  const strongest = [...chartData].sort((a, b) => b.percentage - a.percentage).slice(0, 3)
  const weakest = summary?.weaker_subjects || []
  const subjectsWithRecords = subjects.filter((subject) => (stats.get(subject.id)?.record_count ?? subject.records.length) > 0).length
  const trendSubjects = subjects.filter((subject) => subject.records?.length)
  const selectedTrendSubject = trendSubjects.find((subject) => String(subject.id) === selectedTrendSubjectId)
    || [...trendSubjects].sort((a, b) => b.records.length - a.records.length)[0]
  const trendData = [...(selectedTrendSubject?.records || [])]
    .map((record) => {
      const date = record.assessment_date || record.created_at
      return { ...record, trendDate: date, timestamp: assessmentDate(date).getTime() }
    })
    .filter((record) => Number.isFinite(record.timestamp) && record.percentage !== null && record.percentage !== undefined && Number.isFinite(Number(record.percentage)))
    .sort((a, b) => a.timestamp - b.timestamp)
    .map((record) => ({ ...record, dateLabel: formatAssessmentDate(record.trendDate) }))
  const trendRange = trendData.length > 1 ? trendData[trendData.length - 1].timestamp - trendData[0].timestamp : 0
  const trendPadding = Math.max(12 * 60 * 60 * 1000, trendRange * 0.04)
  const trendDateDomain = trendData.length > 1
    ? [trendData[0].timestamp - trendPadding, trendData[trendData.length - 1].timestamp + trendPadding]
    : undefined
  const trendChange = trendData.length > 1
    ? Number(trendData[trendData.length - 1].percentage) - Number(trendData[0].percentage)
    : null
  const filteredSubjects = subjects.filter((subject) => {
    const query = subjectSearch.trim().toLowerCase()
    if (!query) return true
    return subject.name.toLowerCase().includes(query)
      || (subject.code || '').toLowerCase().includes(query)
      || subject.records.some((record) => record.assessment_name.toLowerCase().includes(query))
  })

  async function saveSubject(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    const name = subjectForm.name.trim()
    if (!name) {
      setError('Enter a subject name.')
      return
    }
    setSubjectSaving(true)
    try {
      const payload = { name, code: subjectForm.code.trim() || null }
      if (editingSubject) await api.patch(`/academics/subjects/${editingSubject}`, payload)
      else await api.post('/academics/subjects', payload)
      setSubjectForm({ name: '', code: '' })
      setEditingSubject(null)
      setSubjectFormOpen(false)
      const refreshed = await load()
      const message = editingSubject ? 'Subject updated.' : 'Subject added.'
      setNotice(refreshed ? message : `${message} The saved data could not be refreshed yet.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Subject could not be saved. Check for a duplicate subject name.'))
    } finally {
      setSubjectSaving(false)
    }
  }

  async function deleteSubject(subject) {
    if (!await confirmAction(`Delete ${subject.name} and all its assessments?`)) return
    setError('')
    setNotice('')
    try {
      await api.delete(`/academics/subjects/${subject.id}`)
      const refreshed = await load()
      const message = `${subject.name} and its assessments were deleted.`
      setNotice(refreshed ? message : `${message} The saved data could not be refreshed yet.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Subject could not be deleted.'))
    }
  }

  async function deleteRecord(subject, record) {
    if (!await confirmAction(`Delete “${record.assessment_name}”?`)) return
    setError('')
    setNotice('')
    try {
      await api.delete(`/academics/subjects/${subject.id}/records/${record.id}`)
      const refreshed = await load()
      setNotice(refreshed ? 'Assessment deleted.' : 'Assessment deleted, but the updated data could not be refreshed yet.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Assessment could not be deleted.'))
    }
  }

  async function savedRecord(message) {
    setError('')
    setNotice('')
    const refreshed = await load()
    setNotice(refreshed ? message : `${message} The saved data could not be refreshed yet.`)
  }

  function editSubject(subject) {
    setNotice('')
    setError('')
    setEditingSubject(subject.id)
    setSubjectForm({ name: subject.name, code: subject.code || '' })
    setSubjectFormOpen(true)
  }

  function openRecordEditor(subject, record = null) {
    setNotice('')
    setError('')
    setRecordEditor({ subject, record })
  }

  function toggleSubjectRecords(subjectId) {
    setExpandedSubjects((current) => ({ ...current, [subjectId]: !current[subjectId] }))
  }

  if (loading) return <LoadingState label="Loading academic records…" />
  if (error && !summary) return <ErrorState message={error} onRetry={() => { setLoading(true); setLoadAttempt((attempt) => attempt + 1) }} />

  return (
    <div className="space-y-6 sm:space-y-7">
      <PageHeader title="Academic analysis" description="Compare subject averages and follow your assessment history.">
        <Button onClick={() => { setNotice(''); setError(''); setSubjectFormOpen((value) => !value); setEditingSubject(null); setSubjectForm({ name: '', code: '' }) }} className="shrink-0">
            <Plus size={16} /> {subjectFormOpen ? 'Close form' : 'Add subject'}
          </Button>
      </PageHeader>

      {notice && <SuccessNotice>{notice}</SuccessNotice>}
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      {subjectFormOpen && (
        <Card className="p-4 sm:p-5">
          <div className="mb-4"><h2 className="text-sm font-bold text-kiet-navy">{editingSubject ? 'Edit subject details' : 'Add a subject'}</h2><p className="mt-1 text-xs text-slate-500">Subjects keep your assessment records organized.</p></div>
          <form onSubmit={saveSubject} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_180px_auto_auto] sm:items-end">
            <Field autoFocus key={editingSubject || "new"} label="Subject name" required maxLength={140} value={subjectForm.name} onChange={(event) => setSubjectForm((current) => ({ ...current, name: event.target.value }))} placeholder="Database Systems" />
            <Field label="Subject code (optional)" maxLength={40} value={subjectForm.code} onChange={(event) => setSubjectForm((current) => ({ ...current, code: event.target.value }))} placeholder="CS-201" />
            <Button type="submit" disabled={subjectSaving}>{subjectSaving ? 'Saving…' : editingSubject ? 'Save subject' : 'Create subject'}</Button>
            <Button type="button" variant="secondary" disabled={subjectSaving} onClick={() => { setSubjectFormOpen(false); setEditingSubject(null) }}>Cancel</Button>
          </form>
        </Card>
      )}

      <section aria-label="Academic summary" className="metric-strip grid sm:grid-cols-3">
        <StatCard icon={Trophy} title="Overall weighted average" value={percentage(summary?.overall_average_percentage)} subtitle="Total marks earned ÷ total possible" accent="teal" />
        <StatCard icon={BookOpenCheck} title="Assessments saved" value={summary?.record_count ?? 0} subtitle="Across your recorded subjects" accent="orange" />
        <StatCard icon={ChartNoAxesColumnIncreasing} title="Subjects with marks" value={subjects.length ? `${subjectsWithRecords}/${subjects.length}` : '—'} subtitle="Assessed subjects / subjects tracked" accent="navy" />
      </section>

      <section aria-label="Subject performance analysis" className="grid items-start gap-4 xl:grid-cols-12">
        <div className="min-w-0 space-y-4 xl:col-span-8">
        <Card className="h-fit min-w-0 self-start p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="text-[15px] font-bold text-kiet-navy">Weighted average by subject</h2><p className="mt-1 text-xs leading-5 text-slate-500">Each subject percentage uses its total marks earned divided by total possible marks.</p></div>
            {visibleChartData.length > 0 && <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-500"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-kiet-orange" />Lowest shown</span><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-kiet-teal" />Other subjects</span></div>}
          </div>
          {chartData.length ? (
            <>
              {chartData.length > visibleChartData.length && <p className="mb-2 text-xs text-slate-500">Showing the {visibleChartData.length} lowest averages; all subjects remain listed below.</p>}
              <div className="space-y-3" role="list" aria-label="Weighted average for each subject">
                {visibleChartData.map((item, index) => {
                  const value = Number(item.percentage)
                  const width = Math.max(0, Math.min(value, 100))
                  return (
                    <div key={item.subject_id} role="listitem" className="grid grid-cols-[minmax(0,1fr)_52px] items-center gap-x-3 gap-y-2 sm:grid-cols-[minmax(120px,154px)_minmax(0,1fr)_52px]">
                      <span className="min-w-0 break-words text-xs font-medium leading-4 text-slate-700 sm:col-start-1 sm:row-start-1" title={item.subject}>{item.subject}</span>
                      <span className="text-right text-xs font-bold tabular-nums text-kiet-navy sm:col-start-3 sm:row-start-1">{percentage(value)}</span>
                      <div
                        className="relative col-span-2 h-3 overflow-hidden rounded-full bg-slate-100 sm:col-span-1 sm:col-start-2 sm:row-start-1"
                        role="meter"
                        aria-label={`${item.subject} weighted average`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={width}
                        aria-valuetext={percentage(value)}
                      >
                        <span className="absolute inset-y-0 left-1/4 z-10 w-px bg-white/80" aria-hidden="true" />
                        <span className="absolute inset-y-0 left-1/2 z-10 w-px bg-white/80" aria-hidden="true" />
                        <span className="absolute inset-y-0 left-3/4 z-10 w-px bg-white/80" aria-hidden="true" />
                        <span className={`block h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none ${index === 0 ? 'bg-kiet-orange' : 'bg-kiet-teal'}`} style={{ width: `${width}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="mt-2 grid grid-cols-[minmax(0,1fr)_52px] gap-x-3 sm:grid-cols-[minmax(120px,154px)_minmax(0,1fr)_52px]" aria-hidden="true">
                <span className="hidden sm:block" />
                <div className="col-span-2 flex justify-between text-xs tabular-nums text-slate-500 sm:col-span-1 sm:col-start-2">
                  {[0, 25, 50, 75, 100].map((tick) => <span key={tick}>{tick}%</span>)}
                </div>
              </div>
            </>
          ) : <EmptyState title="No marks to compare yet" detail="Add an assessment to a subject and your saved averages will appear here." />}
        </Card>

          <Card className="p-4 sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div><h2 className="text-[15px] font-bold text-kiet-navy">Assessment history</h2><p className="mt-1 text-xs leading-5 text-slate-500">Follow individual recorded percentages for one subject at a time.</p></div>
              {trendSubjects.length > 0 && (
                <label className="block w-full sm:max-w-[250px]">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-600">Subject</span>
                  <select value={selectedTrendSubject ? String(selectedTrendSubject.id) : ''} onChange={(event) => setSelectedTrendSubjectId(event.target.value)} className="min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none transition focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10">
                    {trendSubjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                  </select>
                </label>
              )}
            </div>
            {!selectedTrendSubject ? <EmptyState title="No assessment history yet" detail="Add marks to a subject to start seeing how its individual assessment results compare." /> : trendData.length === 0 ? <EmptyState title="Assessment dates unavailable" detail="The selected subject has records, but no usable date and percentage values were returned for its history." /> : trendData.length > 1 ? (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">{trendData.length} recorded assessments · {selectedTrendSubject.name}</p>
                  {trendChange !== null && <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${trendChange > 0 ? 'bg-teal-50 text-teal-800' : trendChange < 0 ? 'bg-orange-50 text-orange-800' : 'bg-slate-100 text-slate-600'}`}>
                    {trendChange > 0 ? <ArrowUpRight size={13} /> : trendChange < 0 ? <ArrowDownRight size={13} /> : null}
                    {trendChange > 0 ? '+' : ''}{trendChange.toFixed(1)} percentage points from earliest to latest
                  </span>}
                </div>
                <div className="h-[245px] min-w-0 sm:h-[285px]" role="img" aria-label={`${selectedTrendSubject.name} assessment history: ${trendData.map((item) => `${item.assessment_name} ${percentage(item.percentage)} on ${item.dateLabel}`).join(', ')}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 12, right: 20, bottom: 4, left: 0 }}>
                      <CartesianGrid stroke="#E4EAEE" strokeDasharray="3 5" vertical={false} />
                      <XAxis
                        type="number"
                        dataKey="timestamp"
                        scale="time"
                        domain={trendDateDomain}
                        tickFormatter={(value) => formatAxisDate(value, trendRange > 365 * 24 * 60 * 60 * 1000)}
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        tickLine={false}
                        axisLine={{ stroke: '#D4DEE5' }}
                        minTickGap={20}
                      />
                      <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(value) => `${value}%`} tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} width={42} />
                      <Tooltip
                        labelFormatter={(label, payload) => payload?.[0]?.payload?.assessment_name
                          ? `${payload[0].payload.dateLabel} · ${payload[0].payload.assessment_name}`
                          : formatAxisDate(label, trendRange > 365 * 24 * 60 * 60 * 1000)}
                        formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Assessment score']}
                        contentStyle={{ border: '1px solid #D4DEE5', borderRadius: 12, fontSize: 12 }}
                      />
                      <Scatter data={trendData} dataKey="percentage" name="Assessment score" fill="#087E83" shape="circle" />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 flex items-start gap-1.5 text-xs leading-4 text-slate-500"><Clock3 size={12} className="mt-0.5 shrink-0" />Each dot is one recorded assessment, positioned by its date and individual percentage. Dates fall back to when the record was created if no assessment date was entered; this is history, not a forecast.</p>
              </>
            ) : (
              <div className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="text-xs font-bold text-kiet-navy">{trendData[0]?.assessment_name || 'Assessment recorded'} · {percentage(trendData[0]?.percentage)}</p><p className="mt-1 text-xs text-slate-500">{trendData[0]?.dateLabel || 'Date unavailable'} · Add another result for a comparison over time.</p></div>
                {selectedTrendSubject && <Button variant="secondary" className="self-start sm:self-auto" onClick={() => openRecordEditor(selectedTrendSubject)}><Plus size={14} /> Add assessment</Button>}
              </div>
            )}
          </Card>
        </div>
        <Card className="h-fit min-w-0 self-start p-4 sm:p-5 xl:col-span-4">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-50 text-kiet-teal"><Target size={18} /></span>
            <div><h2 className="text-[15px] font-bold text-kiet-navy">Subject insights</h2><p className="mt-1 text-xs leading-5 text-slate-500">Ranked only against your recorded subject averages.</p></div>
          </div>
          <div className="mt-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-kiet-teal">Highest averages</p>
            {strongest.length ? <ul className="space-y-2">{strongest.map((item) => <Highlight key={item.subject_id} item={item} tone="teal" />)}</ul> : <p className="text-xs text-slate-500">Save marks to see subject comparisons.</p>}
          </div>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-kiet-orange-strong">Lowest averages</p>
            {weakest.length ? <ul className="space-y-2">{weakest.map((item) => <Highlight key={item.subject_id} item={item} tone="orange" />)}</ul> : <p className="text-xs text-slate-500">No graded subjects to compare yet.</p>}
          </div>
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-4 text-slate-500">These are comparisons of your saved marks, not institutional grade bands or predictions.</p>
        </Card>
      </section>

      <section>
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><h2 className="text-lg font-bold tracking-tight text-kiet-navy">Subjects & assessments</h2><p className="mt-1 text-xs text-slate-500">Search, review and manage your saved records.</p></div>
          {subjects.length > 0 && <label className="relative block w-full sm:max-w-xs"><span className="sr-only">Search subjects and assessments</span><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input type="search" value={subjectSearch} onChange={(event) => setSubjectSearch(event.target.value)} placeholder="Search subject, code or assessment" className="min-h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 outline-none transition placeholder:text-slate-500 focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10" /></label>}
        </div>
        {subjects.length ? filteredSubjects.length ? <div className="grid gap-4 lg:grid-cols-2">{filteredSubjects.map((subject) => {
          const stat = stats.get(subject.id)
          const recentRecords = [...subject.records].sort((a, b) => assessmentDate(b.assessment_date || b.created_at).getTime() - assessmentDate(a.assessment_date || a.created_at).getTime())
          return <Card key={subject.id} className="min-w-0 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><h3 className="truncate text-base font-bold text-[#102D46]">{subject.name}</h3><p className="mt-1 text-xs text-slate-500">{subject.code || 'No subject code'}{stat?.record_count ? ` · ${stat.record_count} assessment${stat.record_count === 1 ? '' : 's'}` : ' · No assessments'} · Average {percentage(stat?.percentage)}</p></div>
              <div className="flex gap-1"><button type="button" onClick={() => editSubject(subject)} aria-label={`Edit ${subject.name}`} title="Edit subject" className="rounded-lg p-2 text-slate-500 transition hover:bg-teal-50 hover:text-kiet-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal"><Pencil size={16} /></button><button type="button" onClick={() => deleteSubject(subject)} aria-label={`Delete ${subject.name}`} title="Delete subject and records" className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"><Trash2 size={16} /></button></div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold text-slate-700">Assessments <span className="ml-1 font-medium text-slate-500">{subject.records.length}</span></p><Button variant="secondary" className="min-h-8 px-2.5 py-1 text-xs" onClick={() => openRecordEditor(subject)}><Plus size={14} /> Add assessment</Button></div>
            {recentRecords.length ? <>
              <ul className="mt-2 divide-y divide-slate-100">{(expandedSubjects[subject.id] || subjectSearch.trim() ? recentRecords : recentRecords.slice(0, 4)).map((record) => <li key={record.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{record.assessment_name}</p><p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500"><span>{record.marks_obtained} / {record.maximum_marks} marks</span>{record.term && <span>{record.term}</span>}<span className="inline-flex items-center gap-1"><CalendarDays size={12} />{record.assessment_date ? formatAssessmentDate(record.assessment_date) : `Added ${formatAssessmentDate(record.created_at)}`}</span></p></div>
              <div className="flex items-center gap-2"><span className="text-sm font-bold tabular-nums text-kiet-teal">{percentage(record.percentage)}</span><button type="button" onClick={() => openRecordEditor(subject, record)} aria-label={`Edit ${record.assessment_name}`} className="rounded-lg p-2 text-slate-500 transition hover:bg-teal-50 hover:text-kiet-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal"><Pencil size={15} /></button><button type="button" onClick={() => deleteRecord(subject, record)} aria-label={`Delete ${record.assessment_name}`} className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"><Trash2 size={15} /></button></div>
            </li>)}</ul>
              {recentRecords.length > 4 && !subjectSearch.trim() && <button type="button" onClick={() => toggleSubjectRecords(subject.id)} className="mt-2 inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-kiet-teal hover:text-kiet-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal">{expandedSubjects[subject.id] ? <>Show fewer <ChevronUp size={14} /></> : <>Show all {recentRecords.length} assessments <ChevronDown size={14} /></>}</button>}
            </> : <div className="mt-3"><EmptyState title="No assessments recorded" detail="Add a test, assignment, or other result to track this subject." /></div>}
          </Card>
        })}</div> : <Card className="p-5"><EmptyState title="No matching subjects or assessments" detail="Try another search term or clear the search box." /></Card> : <Card className="p-5"><EmptyState title="No subjects yet" detail="Add a subject to start tracking marks, semesters, and academic performance." /></Card>}
      </section>
      {recordEditor && <RecordDialog subject={recordEditor.subject} record={recordEditor.record} onClose={() => setRecordEditor(null)} onSaved={savedRecord} />}
    </div>
  )
}

function StatCard({ icon: Icon, title, value, subtitle, accent }) {
  const accentClasses = {
    teal: 'bg-teal-50 text-kiet-teal',
    orange: 'bg-orange-50 text-kiet-orange',
    navy: 'bg-slate-100 text-kiet-navy',
  }
  return <Card className="flex min-w-0 items-center gap-3.5 p-4 sm:p-5"><span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${accentClasses[accent]}`}><Icon size={21} /></span><div className="min-w-0"><p className="text-xs font-semibold text-slate-600">{title}</p><p className="mt-1 text-2xl font-bold leading-none text-kiet-navy">{value}</p><p className="mt-1.5 text-xs text-slate-500">{subtitle}</p></div></Card>
}

function Highlight({ item, tone }) {
  return <li className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2"><span className="min-w-0 text-xs font-medium text-slate-700">{item.subject}</span><span className={`shrink-0 rounded-lg px-2 py-1 text-xs font-bold ${tone === 'teal' ? 'bg-teal-100 text-teal-800' : 'bg-orange-100 text-orange-800'}`}>{percentage(item.percentage)}</span></li>
}
