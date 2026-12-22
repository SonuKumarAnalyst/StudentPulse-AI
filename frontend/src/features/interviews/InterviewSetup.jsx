import PageHeader from '../../components/ui/PageHeader'
import { useMemo, useState } from 'react'
import { ArrowRight, AudioLines, BookOpen, ChartNoAxesCombined, Keyboard, Mic, Video, Trash2, FileText } from 'lucide-react'
import Button from '../../components/ui/Button'

const modes = [
  { value: 'text', label: 'Text', detail: 'Write and refine answers', icon: Keyboard },
  { value: 'voice', label: 'Voice', detail: 'Speak and review a transcript', icon: Mic },
  { value: 'in_person', label: 'In person', detail: 'Practice with a live camera preview', icon: Video },
]
const labels = { hr: 'HR', custom: 'Custom', technical: 'Technical', behavioral: 'Behavioral / HR', mixed: 'Mixed', text: 'Text', voice: 'Voice', in_person: 'In person' }
const control = 'mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-kiet-navy'
const panel = 'rounded-2xl border border-slate-200 bg-white'

function sessionStats(session) {
  const scores = (session.feedback?.evaluations || []).map(item => item.evaluation?.score).filter(Number.isFinite)
  const answered = session.answers?.length || 0
  return { answered, scores, average: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
    complete: Boolean(session.questions.length && answered >= session.questions.length) }
}
export default function InterviewSetup({ roles, sessions, roleId, setRoleId, interviewType, setInterviewType,
  difficulty, setDifficulty, duration, setDuration, interviewMode, setInterviewMode, focusArea, setFocusArea,
  jobDescription, setJobDescription, questionCount, setQuestionCount, busy, onStart, onOpen, onReport, onDelete }) {
  const [tab, setTab] = useState('setup')
  const [filter, setFilter] = useState('all')
  const stats = sessions.map(sessionStats)
  const completed = stats.filter(s => s.complete).length
  const scores = stats.flatMap(s => s.scores)
  const average = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null
  const visible = useMemo(() => sessions.filter(s => filter === 'all' || sessionStats(s).complete === (filter === 'complete')), [sessions, filter])
  const mode = modes.find(m => m.value === interviewMode)
  return <div className="mx-auto max-w-6xl space-y-6">
    <PageHeader title="Interview studio" description="Practice for your target role and review feedback from saved sessions." />
    <section aria-label="Practice overview" className="metric-strip grid sm:grid-cols-3">
      {[
        { icon: BookOpen, label: 'Completed sessions', value: completed, detail: 'All questions answered' },
        { icon: ChartNoAxesCombined, label: 'Average answer score', value: average == null ? '—' : average.toFixed(1) + '/10', detail: 'Across evaluated answers' },
        { icon: AudioLines, label: 'Practice sessions', value: sessions.length, detail: 'Saved in your history' },
      ].map(({ icon: Icon, label, value, detail }) => <div key={label} className={panel + ' flex items-start gap-4 p-4'}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-kiet-teal"><Icon size={20} /></span>
        <div><p className="text-xs font-semibold text-slate-600">{label}</p><p className="mt-1 text-2xl font-bold text-kiet-navy">{value}</p><p className="text-xs text-slate-500">{detail}</p></div>
      </div>)}
    </section>
    <nav aria-label="Interview studio sections" className="flex gap-5 border-b border-slate-200">
      {[['setup', 'New interview'], ['history', 'Session history']].map(([key, label]) => <button key={key} type="button" aria-current={tab === key ? 'page' : undefined} onClick={() => setTab(key)} className={'min-h-11 border-b-2 px-1 text-sm font-semibold ' + (tab === key ? 'border-kiet-teal text-kiet-teal' : 'border-transparent text-slate-600 hover:text-kiet-navy')}>{label}</button>)}
    </nav>
    {tab === 'setup' ? <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
      <form onSubmit={onStart} className={panel + ' space-y-6 p-5 sm:p-6'}>
        <section><h2 className="text-lg font-bold text-kiet-navy">Configure your session</h2><p className="mt-1 text-sm text-slate-600">Choose the role and format for your practice.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-kiet-navy sm:col-span-2">Target role<select required className={control} value={roleId} onChange={e => setRoleId(e.target.value)}><option value="">Choose a role</option>{roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
            <label className="text-sm font-semibold text-kiet-navy">Interview type<select className={control} value={interviewType} onChange={e => setInterviewType(e.target.value)}>{['technical', 'hr', 'behavioral', 'mixed', 'custom'].map(v => <option key={v} value={v}>{labels[v]}</option>)}</select></label>
            <label className="text-sm font-semibold text-kiet-navy">Difficulty<select className={control} value={difficulty} onChange={e => setDifficulty(e.target.value)}>{['beginner', 'intermediate', 'advanced'].map(v => <option key={v} value={v}>{v[0].toUpperCase() + v.slice(1)}</option>)}</select></label>
            <label className="text-sm font-semibold text-kiet-navy">Practice length<select className={control} value={duration} onChange={e => setDuration(e.target.value)}><option value="10">10 minutes</option><option value="20">20 minutes</option><option value="30">30 minutes</option></select></label>
            <label className="text-sm font-semibold text-kiet-navy">Question count<select className={control} value={questionCount} onChange={e => setQuestionCount(Number(e.target.value))}>{Array.from({ length: 15 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label>
          </div>
        </section>
        <fieldset className="border-t border-slate-200 pt-5"><legend className="sr-only">Interview mode</legend><p className="mb-3 text-sm font-bold text-kiet-navy">Interview mode</p>
          <div className="grid gap-2 sm:grid-cols-3">{modes.map(({ value, label, detail, icon: Icon }) => <label key={value} className={'cursor-pointer rounded-xl border p-3 transition focus-within:ring-2 focus-within:ring-kiet-teal ' + (interviewMode === value ? 'border-kiet-teal bg-teal-50' : 'border-slate-200 hover:bg-slate-50')}>
            <input type="radio" name="mode" className="sr-only" checked={interviewMode === value} onChange={() => setInterviewMode(value)} />
            <Icon size={20} className="text-kiet-teal" /><span className="mt-2 block text-sm font-bold text-kiet-navy">{label}</span><span className="mt-1 block text-xs leading-5 text-slate-600">{detail}</span>
          </label>)}</div>
        </fieldset>
        <label className="block text-sm font-semibold text-kiet-navy">Focus topic <span className="font-normal text-slate-500">(optional)</span>
          <input className={control} list="interview-topics" maxLength={120} value={focusArea} onChange={e => setFocusArea(e.target.value)} placeholder="For example, SQL or teamwork" />
          <datalist id="interview-topics">{roles.find(r => String(r.id) === roleId)?.requirements?.map(r => <option key={r.skill_name} value={r.skill_name} />)}</datalist>
          <span className="mt-1 block text-xs font-normal text-slate-500">Use this to tailor questions to a skill or job description topic.</span>
        </label>
        <details className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer text-sm font-semibold text-kiet-navy">Job description (optional)</summary>
          <label className="mt-3 block text-xs text-slate-600">Add a short description to tailor questions to a position.
            <textarea className={control + ' min-h-24 py-3'} maxLength={2000} value={jobDescription} onChange={e => setJobDescription(e.target.value)} />
          </label>
        </details>
        {interviewType === 'custom' && <p className="text-sm text-slate-600">Custom sessions use a mix of technical and behavioral questions. Add a focus topic or job description to guide them.</p>}
        <Button type="submit" disabled={busy || !roleId}>{busy ? 'Generating questions…' : 'Start interview'} <ArrowRight size={16} /></Button>
      </form>
      <aside className="session-briefing rounded-panel p-6 text-white xl:sticky xl:top-24">
        <p className="text-xs font-semibold uppercase tracking-widest text-teal-200">Session briefing</p>
        <h2 className="mt-3 text-xl font-bold">{roles.find(r => String(r.id) === roleId)?.name || 'Choose your role'}</h2>
        <dl className="mt-4 space-y-3 text-sm">{[['Format', mode?.label], ['Type', labels[interviewType]], ['Difficulty', difficulty], ['Questions', questionCount], ['Estimated time', duration + ' min']].map(([k,v]) => <div key={k} className="flex justify-between gap-3 border-b border-white/15 pb-2"><dt className="text-white/70">{k}</dt><dd className="text-right font-semibold capitalize">{v}</dd></div>)}</dl>
        <p className="mt-4 text-sm leading-6 text-white/80">Answer at your own pace. Save your work before leaving. AI feedback is for educational practice.</p>
        {interviewMode !== 'text' && <p className="mt-3 text-xs leading-5 text-teal-100">Your browser may request microphone access. Camera access is optional in person. Media is not recorded by StudentPulse.</p>}
      </aside>
    </div> : <section className={panel + ' p-5'}>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-kiet-navy">Session history</h2><p className="text-sm text-slate-600">Review feedback or continue a saved session.</p></div>
        <label className="text-xs font-semibold text-slate-600">Filter<select className={control} value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All sessions</option><option value="complete">Answered</option><option value="incomplete">In progress</option></select></label>
      </div>
      {!visible.length ? <div className="mt-5 rounded-xl bg-slate-50 p-6 text-center"><FileText className="mx-auto text-kiet-teal" /><p className="mt-2 font-semibold text-kiet-navy">No sessions to show</p><p className="mt-1 text-sm text-slate-600">Start a practice session or change the filter.</p><Button className="mt-3" variant="secondary" onClick={() => { setFilter('all'); setTab('setup') }}>New interview</Button></div> :
        <div className="mt-4 divide-y divide-slate-200">{visible.map(s => { const st = sessionStats(s); return <article key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div><h3 className="font-bold text-kiet-navy">{s.target_role}</h3><p className="mt-1 text-xs capitalize text-slate-600">{labels[s.interview_type]} · {s.difficulty} · {labels[s.feedback?.configuration?.interview_mode] || 'Text'} · {new Date(s.created_at).toLocaleDateString()}</p>
            <p className="mt-2 text-xs font-semibold text-kiet-teal">{st.complete ? 'Answered' : 'In progress'} · {st.answered}/{s.questions.length} answered · {st.average == null ? 'No score yet' : st.average.toFixed(1) + '/10'}</p></div>
          <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => onOpen(s.id)}>{st.complete ? 'Open room' : 'Resume'}</Button><Button variant="ghost" onClick={() => onReport(s.id)}>Report</Button><button type="button" className="grid size-10 place-items-center rounded-lg text-rose-700 hover:bg-rose-50" aria-label={'Delete ' + s.target_role + ' session'} onClick={() => onDelete(s.id)}><Trash2 size={17} /></button></div>
        </article> })}</div>}
    </section>}
  </div>
}
