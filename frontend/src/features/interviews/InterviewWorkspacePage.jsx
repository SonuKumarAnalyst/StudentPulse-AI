import { useConfirmation } from '../../components/ui/useConfirmation'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Clock3, Mic, Volume2, Sparkles, Square, Trash2 } from 'lucide-react'
import InPersonInterviewRoom from './InPersonInterviewRoom'
import InterviewSetup from './InterviewSetup'
import EvaluationCard from './EvaluationCard'
import { chooseInterviewTurn } from './interviewConversation'
import api, { getApiErrorMessage } from '../../api/client'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import { ErrorState, LoadingState, SuccessNotice } from '../../components/ui/Status'


export default function InterviewWorkspacePage() {
  const confirmAction = useConfirmation()
  const [roles, setRoles] = useState([])
  const [sessions, setSessions] = useState([])
  const [session, setSession] = useState(null)
  const [summary, setSummary] = useState(null)
  const [roleId, setRoleId] = useState('')
  const [interviewType, setInterviewType] = useState('technical')
  const [difficulty, setDifficulty] = useState('beginner')
  const [duration, setDuration] = useState('20')
  const [answerMode, setAnswerMode] = useState('text')
  const [interviewMode, setInterviewMode] = useState('text')
  const [focusArea, setFocusArea] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [questionCount, setQuestionCount] = useState(5)
  const [view, setView] = useState('setup')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [drafts, setDrafts] = useState({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [interviewCue, setInterviewCue] = useState('')
  const [seconds, setSeconds] = useState(20 * 60)
  const [listening, setListening] = useState(false)
  const [voiceSupported] = useState(() => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition))
  const [voiceError, setVoiceError] = useState('')
  const recognitionRef = useRef(null)

  useEffect(() => {
    Promise.all([api.get('/career-roles'), api.get('/profile/me'), api.get('/interviews/sessions')])
      .then(([rolesResult, profileResult, sessionsResult]) => {
        setRoles(rolesResult.data)
        setSessions(sessionsResult.data)
        const selected = rolesResult.data.find((role) => role.name.toLowerCase() === (profileResult.data.career_goal || '').toLowerCase())
        setRoleId(selected ? String(selected.id) : '')
      })
      .catch((requestError) => setError(getApiErrorMessage(requestError, 'Interview preparation could not be loaded.')))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (view !== 'room' && view !== 'in_person') return undefined
    const timer = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [view])

  useEffect(() => () => {
    try { recognitionRef.current?.abort() } catch { /* Recognition may have stopped. */ }
    window.speechSynthesis?.cancel()
  }, [])

  async function refreshSessions() {
    const { data } = await api.get('/interviews/sessions')
    setSessions(data)
  }

  async function openSession(id, preferredIndex = null, refreshing = false, report = false) {
    setBusy(true); setError('')
    try {
      stopListening()
      const [{ data }, summaryResult] = await Promise.all([
        api.get(`/interviews/sessions/${id}`),
        api.get(`/interviews/sessions/${id}/summary`),
      ])
      setSession(data)
      setSummary(summaryResult.data)
      const savedDrafts = Object.fromEntries((data.answers || []).map((item) => [item.question_index, item.answer]))
      setDrafts((current) => refreshing ? { ...current, ...savedDrafts } : savedDrafts)
      const config = data.feedback?.configuration || {}
      if (!refreshing) setInterviewCue('')
      if (!refreshing) setSeconds((config.duration_minutes || 20) * 60)
      setAnswerMode(config.answer_mode || 'both')
      setInterviewMode(config.interview_mode || (config.answer_mode === 'voice' ? 'voice' : config.answer_mode === 'text' ? 'text' : 'text'))
      setView(report ? 'report' : config.interview_mode === 'in_person' ? 'in_person' : 'room')
      setCurrentIndex(Number.isInteger(preferredIndex) ? preferredIndex : Math.max(0, data.questions.findIndex((_, index) => !savedDrafts[index])))
      return true
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Saved session could not be opened.'))
      return false
    } finally { setBusy(false) }
  }

  async function createInterview(event) {
    event.preventDefault()
    if (!roleId) { setError('Choose a career role before starting.'); return }
    setBusy(true); setError(''); setNotice('')
    try {
      const modePayload = interviewMode === 'in_person'
        ? { interview_mode: 'in_person', answer_mode: 'both' }
        : interviewMode === 'voice'
          ? { interview_mode: 'voice', answer_mode: 'voice' }
          : { interview_mode: 'text', answer_mode: 'text' }
      const { data } = await api.post('/interviews/questions', {
        career_role_id: Number(roleId),
        interview_type: interviewType,
        difficulty,
        question_count: questionCount,
        duration_minutes: Number(duration),
        ...modePayload,
        focus_area: focusArea || null,
        job_description: jobDescription || null,
      })
      try { await refreshSessions() } catch { /* The new session can still be opened. */ }
      if (!await openSession(data.session_id)) return
      setNotice(`Interview created with ${data.questions.length} questions. The timer is an estimated client-side duration.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The AI interview could not be generated.'))
    } finally { setBusy(false) }
  }

  function stopListening() {
    try { recognitionRef.current?.stop() } catch { /* Recognition may already be stopped. */ }
    recognitionRef.current = null
    setListening(false)
  }

  function startListening() {
    if (!voiceSupported) return
    window.speechSynthesis?.cancel()
    setVoiceError('')
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new Recognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = navigator.language || 'en-US'
    recognition.onstart = () => setListening(true)
    let finalText = ''
    const base = drafts[currentIndex] || ''
    recognition.onresult = (event) => {
      let interim = ''
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index]
        if (result.isFinal) continue
        interim += result[0].transcript
      }
      finalText = Array.from(event.results).filter(result => result.isFinal).map(result => result[0].transcript).join('')
      setDrafts(current => ({ ...current, [currentIndex]: (base + finalText + interim).slice(0, 10000) }))
    }
    recognition.onerror = (event) => {
      const messages = {
        'not-allowed': 'Microphone permission was denied. Allow it in browser settings or continue with text.',
        'audio-capture': 'No working microphone was found. Check your device or continue with text.',
        'network': 'Voice recognition stopped because of a network interruption. Your text remains available.',
        'no-speech': 'No speech was detected. Try again or continue with text.',
      }
      setVoiceError(messages[event.error] || 'Voice recognition could not continue. Continue with text.')
      setListening(false)
    }
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    try { recognition.start() } catch { setVoiceError('Voice recognition could not start. Please try text answering.') }
  }

  async function saveAnswer(evaluate = false) {
    if (!session) return
    stopListening()
    const answer = (drafts[currentIndex] || '').trim()
    if (!answer) { setError('Write or speak an answer before submitting.'); return }
    setBusy(true); setError(''); setNotice('')
    try {
      if (evaluate) {
        await api.post(`/interviews/sessions/${session.id}/answers/evaluate`, { question_index: currentIndex, answer })
        setNotice('Answer saved and evaluated. Review the feedback below.')
      } else {
        await api.post(`/interviews/sessions/${session.id}/answers`, { question_index: currentIndex, answer })
        setNotice('Answer saved to your interview session.')
      }
      await openSession(session.id, currentIndex, true)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Your answer could not be saved. The draft remains in the editor.'))
    } finally { setBusy(false) }
  }

  async function continueInterview() {
    if (!session) return
    const answer = (drafts[currentIndex] || '').trim()
    if (!answer) { setError('Speak or write an answer before continuing.'); return }
    stopListening()
    setBusy(true); setError(''); setNotice('')
    try {
      const { data: result } = await api.post(`/interviews/sessions/${session.id}/answers/evaluate`, {
        question_index: currentIndex, answer,
      })
      const turn = chooseInterviewTurn(session, currentIndex, result.evaluation.score)
      let next = turn.type === 'question' ? turn.index : null
      let cue = (result.evaluation?.overall_feedback || '').split(/(?<=[.!?])\s+/)[0].slice(0, 200)
      if (turn.type === 'followup') {
        try {
          const { data } = await api.post(`/interviews/sessions/${session.id}/follow-up`, { question_index: currentIndex, answer })
          next = data.question_index
        } catch {
          setNotice('Answer evaluated. The follow-up was unavailable, so practice will continue.')
          const answered = new Set((session.answers || []).map(item => item.question_index))
          answered.add(currentIndex)
          const followIndices = new Set((session.feedback?.follow_ups || []).map(item => item.question_index))
          const remaining = session.questions.findIndex((_, index) => !answered.has(index) && !followIndices.has(index))
          next = remaining >= 0 ? remaining : null
        }
      }
      if (next === null) {
        await openSession(session.id, null, false, true)
      } else {
        if (!cue) cue = 'Thank you for your answer.'
        if (await openSession(session.id, next, true)) setInterviewCue(cue)
      }
      try { await refreshSessions() } catch { /* History can be refreshed later. */ }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not evaluate your answer. Your draft remains available.'))
    } finally { setBusy(false) }
  }

  async function requestFollowUp() {
    if (!session) return
    stopListening()
    setInterviewCue('')
    const answer = (drafts[currentIndex] || '').trim()
    if (!answer) { setError('Save an answer before requesting a follow-up.'); return }
    if (session.answers?.find(item => item.question_index === currentIndex)?.answer !== answer) {
      setError('Evaluate the edited answer before requesting a follow-up.')
      return
    }
    setBusy(true); setError(''); setNotice('')
    try {
      const { data } = await api.post(`/interviews/sessions/${session.id}/follow-up`, { question_index: currentIndex, answer })
      await openSession(session.id, data.question_index, true)
      setNotice('Follow-up question is ready.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The follow-up could not be generated. Your answer remains available.'))
    } finally { setBusy(false) }
  }

  function navigate(index) {
    stopListening()
    setInterviewCue('')
    window.speechSynthesis?.cancel()
    if (index >= 0 && session && index < session.questions.length) setCurrentIndex(index)
  }

  async function savePendingDrafts() {
    if (!session) return true
    const pending = Object.entries(drafts).filter(([index, text]) => text.trim() &&
      session.answers?.find(item => item.question_index === Number(index))?.answer !== text.trim())
    if (!pending.length) return true
    setBusy(true); setError('')
    try {
      let updated = session
      for (const [index, text] of pending) {
        const { data } = await api.post(`/interviews/sessions/${session.id}/answers`, { question_index: Number(index), answer: text.trim() })
        updated = data
      }
      setSession(updated)
      setSummary((await api.get(`/interviews/sessions/${session.id}/summary`)).data)
      try { await refreshSessions() } catch { /* History refresh can be retried later. */ }
      return true
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Some drafts could not be saved. Keep this room open and retry.'))
      return false
    } finally { setBusy(false) }
  }

  async function pauseInterview() {
    stopListening()
    if (await savePendingDrafts()) {
      try { await refreshSessions() } catch { /* History refresh can be retried later. */ }
      setView('setup')
      setNotice('Session saved. Resume it from session history.')
    }
  }

  async function endInterview() {
    const unanswered = session?.questions?.filter((_, index) => !drafts[index]?.trim()).length || 0
    if (!await confirmAction(unanswered ? `End practice with ${unanswered} unanswered question(s)?` : 'Finish this interview and open the report?', true)) return
    stopListening()
    if (await savePendingDrafts()) setView('report')
  }

  useEffect(() => {
    if (view !== 'room' && view !== 'in_person') return undefined
    const warn = event => {
      if (Object.entries(drafts).some(([index, text]) => text.trim() && session?.answers?.find(item => item.question_index === Number(index))?.answer !== text.trim())) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [view, drafts, session])

  async function deleteSession(id) {
    if (!await confirmAction('Delete this interview session and its saved answers?')) return
    setBusy(true)
    try {
      await api.delete(`/interviews/sessions/${id}`)
      try { await refreshSessions() } catch { setSessions(current => current.filter(item => item.id !== id)) }
      setSession(null); setSummary(null); setView('setup')
      setNotice('Interview session deleted.')
    } catch (requestError) { setError(getApiErrorMessage(requestError, 'Interview session could not be deleted.')) }
    finally { setBusy(false) }
  }

  if (loading) return <LoadingState label="Loading interview preparation…" />
  if (view === 'in_person' && session) return <InPersonInterviewRoom
    session={session}
    summary={summary}
    currentIndex={currentIndex}
    drafts={drafts}
    seconds={seconds}
    busy={busy}
    voiceSupported={voiceSupported}
    error={error}
    notice={notice}
    onDraft={(value) => setDrafts((current) => ({ ...current, [currentIndex]: value }))}
    onNavigate={navigate}
    onContinue={continueInterview}
    cue={interviewCue}
    onFollowUp={requestFollowUp}
    onSave={() => saveAnswer(false)}
    onEnd={endInterview}
    onSetup={pauseInterview}
  />
  if (view === 'room' && session) return <InterviewRoom
    session={session} summary={summary} currentIndex={currentIndex} drafts={drafts} seconds={seconds}
    listening={listening} voiceSupported={voiceSupported} voiceError={voiceError} answerMode={answerMode}
    busy={busy} error={error} notice={notice} onDraft={(value) => setDrafts((current) => ({ ...current, [currentIndex]: value }))}
    onSpeak={() => {
      stopListening()
      if (!('speechSynthesis' in window)) { setVoiceError('Speech playback is unavailable in this browser.'); return }
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(session.questions[currentIndex])
      utterance.rate = 0.92
      utterance.onerror = () => setVoiceError('Question playback failed. Read the question on screen.')
      window.speechSynthesis.speak(utterance)
    }}
    onStartVoice={startListening} onStopVoice={stopListening} onSave={() => saveAnswer(false)}
    onEvaluate={() => saveAnswer(true)} onNavigate={navigate} onEnd={endInterview}
    onSetup={pauseInterview} onRetryFollowUp={requestFollowUp}
  />
  if (view === 'report' && session) return <InterviewReport session={session} summary={summary} drafts={drafts} onBack={() => setView('setup')} onRoom={() => setView(session.feedback?.configuration?.interview_mode === 'in_person' ? 'in_person' : 'room')} onDelete={() => deleteSession(session.id)} error={error} />

  return <div className="space-y-4">
    {notice && <SuccessNotice>{notice}</SuccessNotice>}
    {error && <ErrorState message={error} onRetry={() => setError('')} />}
    <InterviewSetup roles={roles} sessions={sessions} roleId={roleId} setRoleId={setRoleId}
      interviewType={interviewType} setInterviewType={setInterviewType} difficulty={difficulty} setDifficulty={setDifficulty}
      duration={duration} setDuration={setDuration} interviewMode={interviewMode} setInterviewMode={setInterviewMode}
      focusArea={focusArea} setFocusArea={setFocusArea} jobDescription={jobDescription} setJobDescription={setJobDescription}
      questionCount={questionCount} setQuestionCount={setQuestionCount} busy={busy} onStart={createInterview}
      onOpen={id => openSession(id)} onReport={id => openSession(id, null, false, true)}
      onDelete={deleteSession} />
  </div>
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remaining = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
}

function InterviewRoom({
  session, currentIndex, drafts, seconds, listening, voiceSupported, voiceError, answerMode,
  busy, error, notice, onDraft, onStartVoice, onStopVoice, onSave, onEvaluate, onNavigate, onEnd,
  onSetup, onRetryFollowUp, onSpeak,
}) {
  const question = session.questions[currentIndex]
  const evaluations = session.feedback?.evaluations || []
  const evaluation = evaluations.find((item) => item.question_index === currentIndex)?.evaluation
  const metadata = session.feedback?.question_metadata?.find((item) => item.question_index === currentIndex)
  const followUp = session.feedback?.follow_ups?.find((item) => item.question_index === currentIndex)
  const draft = drafts[currentIndex] || ''
  const answered = Boolean(draft.trim())
  const progress = session.questions.length ? ((currentIndex + 1) / session.questions.length) * 100 : 0
  const status = busy ? 'Processing' : evaluation ? 'Evaluation complete' : answered ? 'Answer in progress' : 'New question'

  useEffect(() => {
    if (answerMode !== 'voice' || !('speechSynthesis' in window) || !question) return undefined
    const utterance = new SpeechSynthesisUtterance(question)
    utterance.rate = 0.92
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
    return () => window.speechSynthesis.cancel()
  }, [answerMode, question])

  return (
    <div className="interview-room min-h-[calc(100vh-120px)] space-y-4">
      <Card className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><button type="button" onClick={onSetup} className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="Save and pause interview"><ArrowLeft size={18} /></button><div><p className="text-xs font-bold uppercase tracking-[.14em] text-kiet-teal">StudentPulse AI Interviewer</p><p className="mt-1 text-sm font-bold text-kiet-navy">{session.target_role}</p></div></div>
          <div className="flex items-center gap-2"><span className="rounded-lg bg-slate-100 px-2.5 py-2 text-xs font-semibold capitalize text-slate-600">{session.interview_type} · {session.difficulty}</span><span className="flex items-center gap-1.5 rounded-lg bg-kiet-deep px-3 py-2 text-sm font-bold tabular-nums text-white"><Clock3 size={14} />{formatTime(seconds)}</span></div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Interview progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><div className="h-full rounded-full bg-kiet-teal transition-[width] duration-300" style={{ width: `${progress}%` }} /></div>
      </Card>
      {notice && <SuccessNotice>{notice}</SuccessNotice>}
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
        <Card className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-kiet-teal">Question {currentIndex + 1} of {session.questions.length}</span>{followUp && <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-kiet-orange">Follow-up question</span>}</div><span className="text-xs font-semibold text-slate-500">{status}</span></div>
          <h2 className="mt-5 max-w-4xl text-xl font-bold leading-8 text-kiet-navy sm:text-2xl">{question}</h2>
          {answerMode === 'voice' && <Button className="mt-3" variant="secondary" onClick={onSpeak}><Volume2 size={16} />Read question aloud</Button>}
          {metadata?.related_skill && <p className="mt-3 text-xs text-slate-500">Related role skill: <strong className="text-slate-700">{metadata.related_skill}</strong></p>}
          <div className="mt-6">
            {answerMode !== 'voice' && <label className="block"><span className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-700"><span>Your answer</span><span className="font-normal text-slate-500">{draft.length}/10,000</span></span><textarea value={draft} onChange={(event) => onDraft(event.target.value)} maxLength={10000} rows={8} className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10" placeholder="Structure your answer clearly and keep it grounded in what you know…" /></label>}
            {answerMode !== 'text' && <div className="mt-3 rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold text-slate-700">Voice answer</p><p className="mt-1 text-xs text-slate-500">Microphone access is requested only when you start listening.</p></div><button type="button" disabled={!voiceSupported || busy} onClick={listening ? onStopVoice : onStartVoice} className={`grid size-12 shrink-0 place-items-center rounded-full transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-kiet-teal/20 ${listening ? 'bg-rose-100 text-rose-700' : 'bg-kiet-teal text-white'}`} aria-label={listening ? 'Stop voice recognition' : 'Start voice recognition'}>{listening ? <Square size={18} /> : <Mic size={20} />}</button></div>{!voiceSupported && <p className="mt-3 text-xs text-amber-700">Speech recognition is unavailable in this browser. The text answer area remains available.</p>}{voiceError && <p className="mt-3 text-xs text-rose-700">{voiceError}</p>}{answerMode === 'voice' && <label className="mt-3 block"><span className="mb-2 block text-xs font-semibold text-slate-700">Recognised transcript — edit before submitting</span><textarea value={draft} onChange={(event) => onDraft(event.target.value)} maxLength={10000} rows={8} className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10" /></label>}</div>}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap gap-2"><Button variant="secondary" disabled={busy} onClick={onSave}>Save answer</Button><Button disabled={busy} onClick={onEvaluate}>{busy ? 'Evaluating…' : evaluation ? 'Re-evaluate answer' : 'Save & evaluate'}<Sparkles size={14} /></Button></div>{evaluation && <Button variant="secondary" disabled={busy} onClick={onRetryFollowUp}><Sparkles size={14} />{session.feedback?.follow_ups?.some(item => item.based_on_question_index === currentIndex) ? 'Open follow-up' : 'Ask follow-up'}</Button>}</div>
          {evaluation && <EvaluationCard evaluation={evaluation} />}
        </Card>
        <Card className="h-fit p-4 xl:sticky xl:top-24">
          <div className="flex items-center justify-between"><h3 className="text-sm font-bold text-kiet-navy">Questions</h3><span className="text-xs text-slate-500">{session.answers?.length || 0} answered</span></div>
          <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(42px,1fr))] gap-2">{session.questions.map((_, index) => { const itemEval = evaluations.some((item) => item.question_index === index); const hasAnswer = Boolean(drafts[index]?.trim()); const isFollow = session.feedback?.follow_ups?.some((item) => item.question_index === index); return <button key={index} type="button" onClick={() => onNavigate(index)} aria-current={index === currentIndex ? 'step' : undefined} aria-label={`Question ${index + 1}${isFollow ? ', follow-up' : ''}`} className={`aspect-square rounded-lg text-xs font-bold ${index === currentIndex ? 'bg-kiet-deep text-white' : itemEval ? 'bg-teal-50 text-kiet-teal' : hasAnswer ? 'bg-orange-50 text-kiet-orange' : 'bg-slate-100 text-slate-500'}`}>{index + 1}</button> })}</div>
          <div className="mt-4 flex items-center justify-between gap-2"><Button variant="secondary" disabled={currentIndex === 0} onClick={() => onNavigate(currentIndex - 1)}><ArrowLeft size={14} />Previous</Button><Button variant="secondary" disabled={currentIndex >= session.questions.length - 1} onClick={() => onNavigate(currentIndex + 1)}>Next<ArrowRight size={14} /></Button></div>
          <button type="button" onClick={onEnd} className="mt-4 min-h-11 w-full rounded-xl border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50">End interview</button>
        </Card>
      </div>
    </div>
  )
}

function InterviewReport({ session, summary, drafts, onBack, onRoom, onDelete, error }) {
  const evaluations = session.feedback?.evaluations || []
  const average = summary?.average_score
  const answered = session.answers?.length || 0
  const skills = [...new Set(evaluations.flatMap(item => item.evaluation?.missing_concepts || []))]
  const technical = evaluations.filter(item => item.evaluation?.correctness && item.evaluation.correctness !== 'not_applicable')
  const clarity = evaluations.map(item => item.evaluation?.behavioral_rubric?.clarity).filter(Number.isFinite)
  const strong = evaluations.filter(item => item.evaluation?.score >= 7)
  const weak = evaluations.filter(item => item.evaluation?.score < 5)

  return <div className="mx-auto max-w-5xl space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
      <div><p className="text-xs font-semibold text-kiet-teal">Interview studio / Saved report</p>
        <h1 className="app-page-title mt-2">Practice report</h1>
        <p className="mt-1 text-sm text-slate-600">{session.target_role} · <span className="capitalize">{session.interview_type} · {session.difficulty}</span></p></div>
      <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={onRoom}>Resume room</Button><Button variant="ghost" onClick={onDelete}><Trash2 size={16} />Delete</Button></div>
    </header>
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <section className="grid gap-4 md:grid-cols-[1fr_2fr]">
      <div className="rounded-2xl bg-kiet-navy p-6 text-white">
        <p className="text-sm text-white/75">Average evaluated score</p>
        <p className="mt-3 text-4xl font-bold tabular-nums">{average == null ? '—' : average + '/10'}</p>
        <div className="mt-4 h-2 rounded-full bg-white/20"><div className="h-full rounded-full bg-teal-300" style={{ width: (average || 0) * 10 + '%' }} /></div>
        <p className="mt-3 text-xs leading-5 text-white/75">Based on {evaluations.length} evaluated answers. Practice guidance only.</p>
      </div>
      <Card className="p-5"><h2 className="text-lg font-bold text-kiet-navy">Session progress</h2>
        <div className="mt-4 grid grid-cols-3 gap-3">{[['Questions', session.questions.length], ['Answered', answered], ['Evaluated', evaluations.length]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-600">{label}</p><p className="mt-1 text-2xl font-bold text-kiet-navy">{value}</p></div>)}</div>
        <p className="mt-4 text-sm text-slate-600">{answered < session.questions.length ? 'Some questions remain unanswered. Resume the room to continue.' : 'All questions have saved answers.'} {evaluations.length < answered && 'Some answers have not been evaluated.'}</p>
      </Card>
    </section>
    <Card className="p-5"><h2 className="text-lg font-bold text-kiet-navy">Score breakdown</h2>
      {evaluations.length ? <div className="mt-4 space-y-3">{evaluations.map(item => <div key={item.question_index} className="grid grid-cols-[3rem_1fr_3rem] items-center gap-3 text-sm">
        <span className="font-semibold text-slate-700">Q{item.question_index + 1}</span><div className="h-2.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-kiet-teal" style={{ width: item.evaluation.score * 10 + '%' }} /></div><span className="text-right tabular-nums text-slate-600">{item.evaluation.score}/10</span>
      </div>)}</div> : <p className="mt-3 text-sm text-slate-600">Evaluate an answer in the room to see its score here.</p>}
    </Card>
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="p-5"><h2 className="text-lg font-bold text-kiet-navy">Assessment details</h2>
        <p className="mt-3 text-sm text-slate-700">Technical answers evaluated: <strong>{technical.length}</strong></p>
        {technical.length > 0 && <p className="mt-1 text-sm text-slate-600">{technical.filter(item => item.evaluation.correctness === 'correct').length} marked correct</p>}
        <p className="mt-3 text-sm text-slate-700">Behavioral clarity: <strong>{clarity.length ? (clarity.reduce((a, b) => a + b, 0) / clarity.length).toFixed(1) + '/10' : 'Not evaluated'}</strong></p>
      </Card>
      <Card className="p-5"><h2 className="text-lg font-bold text-kiet-navy">Practice priorities</h2>
        <p className="mt-3 text-sm text-slate-700">Strong answers: {strong.length ? strong.map(item => 'Q' + (item.question_index + 1)).join(', ') : 'None scored 7 or above'}</p>
        <p className="mt-2 text-sm text-slate-700">Review first: {weak.length ? weak.map(item => 'Q' + (item.question_index + 1)).join(', ') : 'None scored below 5'}</p>
        <p className="mt-3 text-xs text-slate-500">Open each question for its saved feedback and suggested answer.</p>
      </Card>
    </div>
    <Card className="p-5"><h2 className="text-lg font-bold text-kiet-navy">Topics to revise</h2>
      {skills.length ? <div className="mt-3 flex flex-wrap gap-2">{skills.map(skill => <span key={skill} className="rounded-full bg-teal-50 px-3 py-1.5 text-sm text-kiet-teal">{skill}</span>)}</div> : <p className="mt-2 text-sm text-slate-600">No missing concepts have been recorded in the saved evaluations.</p>}
    </Card>
    <Card className="p-5"><h2 className="text-lg font-bold text-kiet-navy">Question review</h2><p className="mt-1 text-sm text-slate-600">Expand a question to review your answer and feedback.</p>
      <div className="mt-4 divide-y divide-slate-200">{session.questions.map((question, index) => {
        const answer = drafts[index] || session.answers?.find(item => item.question_index === index)?.answer
        const evaluation = evaluations.find(item => item.question_index === index)?.evaluation
        return <details key={index} className="py-4"><summary className="cursor-pointer text-sm font-semibold leading-6 text-kiet-navy">Q{index + 1}. {question} <span className="ml-2 text-xs text-kiet-teal">{evaluation ? evaluation.score + '/10' : answer ? 'Saved' : 'Unanswered'}</span></summary>
          <p className="mt-3 text-xs font-semibold text-slate-500">Your answer</p><p className="mt-1 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{answer || 'No answer saved.'}</p>
          {evaluation && <EvaluationCard evaluation={evaluation} />}
        </details>
      })}</div>
    </Card>
    <Button variant="secondary" onClick={onBack}><ArrowLeft size={15} />Back to studio</Button>
  </div>
}
