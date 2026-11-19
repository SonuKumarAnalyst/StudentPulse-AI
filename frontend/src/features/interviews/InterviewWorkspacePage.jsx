import { useEffect, useState } from 'react'
import { BrainCircuit, LoaderCircle, Sparkles, Trash2 } from 'lucide-react'
import api, { getApiErrorMessage } from '../../api/client'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import { EmptyState, LoadingState, SuccessNotice } from '../../components/ui/Status'

const input = 'min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100'

export default function InterviewWorkspacePage() {
  const [roles, setRoles] = useState([])
  const [roleId, setRoleId] = useState('')
  const [type, setType] = useState('technical')
  const [difficulty, setDifficulty] = useState('beginner')
  const [count, setCount] = useState('5')
  const [sessions, setSessions] = useState([])
  const [session, setSession] = useState(null)
  const [summary, setSummary] = useState(null)
  const [answers, setAnswers] = useState({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function refreshSessions() {
    const { data } = await api.get('/interviews/sessions')
    setSessions(data)
    return data
  }

  async function selectSession(id) {
    const [{ data }, summaryResponse] = await Promise.all([
      api.get(`/interviews/sessions/${id}`), api.get(`/interviews/sessions/${id}/summary`),
    ])
    setSession(data)
    setSummary(summaryResponse.data)
    setAnswers(Object.fromEntries((data.answers || []).map((item) => [item.question_index, item.answer])))
  }

  useEffect(() => {
    Promise.all([api.get('/career-roles'), api.get('/profile/me'), api.get('/interviews/sessions')])
      .then(async ([roleResult, profileResult, sessionResult]) => {
        setRoles(roleResult.data)
        const selected = roleResult.data.find((item) => item.name.toLowerCase() === (profileResult.data.career_goal || '').toLowerCase())
        setRoleId(selected ? String(selected.id) : '')
        setSessions(sessionResult.data)
        if (sessionResult.data.length) await selectSession(sessionResult.data[0].id)
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Interview preparation could not be loaded.')))
      .finally(() => setLoading(false))
  }, [])

  async function generate(event) {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true)
    try {
      const { data } = await api.post('/interviews/questions', {
        career_role_id: Number(roleId), interview_type: type, difficulty, question_count: Number(count),
      })
      await refreshSessions()
      await selectSession(data.session_id)
      setNotice(`Created ${data.questions.length} questions for ${data.career_role}.`)
    } catch (err) { setError(getApiErrorMessage(err, 'Questions could not be generated.')) }
    finally { setBusy(false) }
  }

  async function submitAnswer(index, evaluate) {
    const answer = (answers[index] || '').trim()
    if (!answer) { setError('Write an answer before submitting.'); return }
    setError(''); setNotice(''); setBusy(true)
    try {
      if (evaluate) {
        await api.post(`/interviews/sessions/${session.id}/answers/evaluate`, { question_index: index, answer })
        setNotice('Gemini feedback saved. This is practice guidance, not an official hiring assessment.')
      } else {
        await api.post(`/interviews/sessions/${session.id}/answers`, { question_index: index, answer })
        setNotice('Answer saved to your practice session.')
      }
      await selectSession(session.id)
      await refreshSessions()
    } catch (err) { setError(getApiErrorMessage(err, 'Your answer could not be saved.')) }
    finally { setBusy(false) }
  }

  async function deleteSession(id) {
    if (!window.confirm('Delete this interview session and its saved answers?')) return
    setBusy(true); setError(''); setNotice('')
    try {
      await api.delete(`/interviews/sessions/${id}`)
      const remaining = await refreshSessions()
      setSession(null); setSummary(null); setAnswers({})
      if (remaining.length) await selectSession(remaining[0].id)
      setNotice('Interview session deleted.')
    } catch (err) { setError(getApiErrorMessage(err, 'Interview session could not be deleted.')) }
    finally { setBusy(false) }
  }

  if (loading) return <LoadingState label="Loading interview preparation…" />

  return <div className="space-y-6">
    <header><p className="text-xs font-semibold text-blue-700">Workspace / Interview Preparation</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-[#102D46] sm:text-[35px]">Interview Preparation</h1><p className="mt-1.5 text-sm text-slate-500">Practice with role-specific questions, submit answers, and review your saved feedback.</p></header>
    {notice && <SuccessNotice>{notice}</SuccessNotice>}{error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <Card className="p-4 sm:p-6"><div className="mb-4 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-violet-50 text-violet-700"><BrainCircuit size={20} /></span><div><h2 className="font-bold text-[#102D46]">New interview session</h2><p className="mt-1 text-xs text-slate-500">Gemini uses saved role requirements and your self-assessed skills.</p></div></div>
      <form onSubmit={generate} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Select label="Career role" value={roleId} onChange={setRoleId}><option value="">Choose a role</option>{roles.map((role) => <option value={role.id} key={role.id}>{role.name}</option>)}</Select>
        <Select label="Interview type" value={type} onChange={setType}><option value="technical">Technical</option><option value="behavioral">Behavioral</option></Select>
        <Select label="Difficulty" value={difficulty} onChange={setDifficulty}>{['beginner', 'intermediate', 'advanced'].map((item) => <option value={item} key={item}>{item}</option>)}</Select>
        <Select label="Question count" value={count} onChange={setCount}>{[3, 5, 8, 10, 15].map((n) => <option key={n} value={n}>{n}</option>)}</Select>
        <div className="sm:col-span-2 xl:col-span-4"><Button disabled={busy || !roleId}><Sparkles size={15} />{busy ? 'Working…' : 'Generate questions'}</Button>{busy && <span className="ml-3 inline-flex items-center gap-2 text-xs text-slate-500"><LoaderCircle size={14} className="animate-spin" /> Processing securely through the backend…</span>}</div>
      </form>
    </Card>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_290px]">
      <section className="space-y-4"><div><h2 className="text-xl font-bold text-[#102D46]">{session ? session.target_role : 'Practice questions'}</h2>{session && <p className="mt-1 text-xs capitalize text-slate-500">{session.interview_type} · {session.difficulty} · {session.questions.length} questions</p>}</div>
        {session ? session.questions.map((question, index) => {
          const evaluation = (session.feedback?.evaluations || []).find((item) => item.question_index === index)?.evaluation
          return <Card className="p-4 sm:p-5" key={`${session.id}-${index}`}><div className="flex items-start gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-sm font-bold text-blue-700">{index + 1}</span><div className="min-w-0 flex-1"><p className="font-semibold leading-6 text-[#102D46]">{question}</p><label className="mt-3 block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Your answer</span><textarea className={`${input} min-h-32`} maxLength={10000} value={answers[index] || ''} onChange={(event) => setAnswers((current) => ({ ...current, [index]: event.target.value }))} placeholder="Write your answer here…" /></label><div className="mt-3 flex flex-wrap gap-2"><Button variant="secondary" disabled={busy} onClick={() => submitAnswer(index, false)}>Save answer</Button><Button disabled={busy} onClick={() => submitAnswer(index, true)}><Sparkles size={14} />{evaluation ? 'Re-evaluate' : 'Save & evaluate'}</Button></div>
              {evaluation && <Evaluation evaluation={evaluation} />}
            </div></div></Card>
        }) : <Card className="p-5"><EmptyState title="No session selected" detail="Generate a question set or open a saved interview session." /></Card>}
        {summary && <Card className="p-4"><h3 className="font-bold text-[#102D46]">Session summary</h3><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Total', summary.total_questions], ['Answered', summary.answered_questions], ['Evaluated', summary.evaluated_questions], ['Average', summary.average_score == null ? '—' : `${summary.average_score}/10`]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><span className="block text-[10px] text-slate-500">{label}</span><strong className="text-lg text-[#102D46]">{value}</strong></div>)}</div>{summary.strong_answers?.length > 0 && <p className="mt-3 text-xs text-blue-800"><strong>Strong answers:</strong> {summary.strong_answers.map((index) => `Q${index + 1}`).join(', ')}</p>}{summary.weak_answers?.length > 0 && <p className="mt-1 text-xs text-amber-800"><strong>Practice further:</strong> {summary.weak_answers.map((index) => `Q${index + 1}`).join(', ')}</p>}{summary.overall_feedback && <p className="mt-3 text-xs text-slate-600">{summary.overall_feedback}</p>}{summary.recommended_next_practice_areas?.length > 0 && <p className="mt-2 text-xs text-violet-700"><strong>Practice next:</strong> {summary.recommended_next_practice_areas.join(', ')}</p>}</Card>}
      </section>
      <Card className="h-fit p-4 sm:p-5"><h2 className="font-bold text-[#102D46]">Saved sessions</h2><p className="mt-1 text-xs text-slate-500">Your answers and evaluations are stored in your account.</p>{session && <Button variant="ghost" className="mt-3 text-rose-700" disabled={busy} onClick={() => deleteSession(session.id)}><Trash2 size={14} /> Delete selected session</Button>}{sessions.length ? <ul className="mt-4 space-y-2">{sessions.map((item) => <li key={item.id}><button className={`w-full rounded-xl border p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${session?.id === item.id ? 'border-blue-300 bg-blue-50' : 'border-slate-100 hover:bg-slate-50'}`} onClick={async () => { setError(''); try { await selectSession(item.id) } catch (err) { setError(getApiErrorMessage(err, 'Session could not be loaded.')) } }}><strong className="block truncate text-xs text-slate-800">{item.target_role}</strong><span className="mt-1 block text-[10px] capitalize text-slate-500">{item.interview_type} · {item.difficulty} · {item.questions.length} questions</span><span className="mt-1 block text-[10px] text-slate-400">{new Date(item.created_at).toLocaleDateString()}</span></button></li>)}</ul> : <div className="mt-4"><EmptyState title="No saved sessions" detail="Generated question sets are saved automatically." /></div>}</Card>
    </div>
  </div>
}

function Select({ label, value, onChange, children }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">{label}</span><select className={input} value={value} onChange={(event) => onChange(event.target.value)}>{children}</select></label>
}

function Evaluation({ evaluation }) {
  return <div className="mt-4 rounded-xl border border-violet-100 bg-violet-50/60 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-violet-950">AI feedback · {evaluation.score}/10</h3><span className="text-[10px] font-semibold text-violet-700">Practice only · not official hiring assessment</span></div><p className="mt-2 text-xs leading-5 text-slate-700">{evaluation.overall_feedback}</p><p className="mt-2 text-xs leading-5 text-slate-700"><strong>{evaluation.behavioral_rubric ? 'Behavioral assessment' : 'Accuracy and correctness'}:</strong> {evaluation.behavioral_rubric ? 'Relevance, clarity, structure, and completeness' : `${evaluation.correctness.replaceAll('_', ' ')} · ${evaluation.technical_accuracy}`}</p>{evaluation.behavioral_rubric && <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries(evaluation.behavioral_rubric).map(([key, value]) => <div key={key} className="rounded-lg bg-white p-2"><span className="block text-[10px] capitalize text-slate-500">{key}</span><strong className="text-sm text-violet-900">{value}/10</strong></div>)}</div>}<FeedbackList title="Mistakes" items={evaluation.explanation_of_mistakes} /><FeedbackList title="Missing concepts" items={evaluation.missing_concepts} /><FeedbackList title="Suggested improvements" items={evaluation.suggested_improvements} /><FeedbackList title="Relevant skills" items={evaluation.relevant_skills} /><details className="mt-3 rounded-lg bg-white p-3"><summary className="cursor-pointer text-xs font-bold text-blue-800">View improved sample answer</summary><p className="mt-2 whitespace-pre-line text-xs leading-5 text-slate-700">{evaluation.improved_sample_answer}</p></details></div>
}

function FeedbackList({ title, items }) {
  if (!items?.length) return null
  return <div className="mt-3"><h4 className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{title}</h4><ul className="mt-1 list-inside list-disc text-xs text-slate-700">{items.map((item, index) => <li key={`${title}-${index}`}>{item}</li>)}</ul></div>
}
