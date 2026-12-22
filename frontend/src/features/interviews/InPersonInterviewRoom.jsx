import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Camera, CameraOff, Mic, MicOff, Square, Volume2 } from 'lucide-react'
import Button from '../../components/ui/Button'
import EvaluationCard from './EvaluationCard'
import InterviewCharacter from './InterviewCharacter'
import { useInterviewerSpeech } from './useInterviewerSpeech'
import './interview-character.css'
import Card from '../../components/ui/Card'

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remaining = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
}

export default function InPersonInterviewRoom({
  session,
  currentIndex,
  drafts,
  seconds,
  busy,
  voiceSupported,
  error,
  notice,
  onDraft,
  onNavigate,
  onContinue,
  cue,
  onFollowUp,
  onSave,
  onEnd,
  onSetup,
}) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const recognitionRef = useRef(null)
  const recognitionBaseRef = useRef('')
  const cameraRequestRef = useRef(0)
  const [cameraStatus, setCameraStatus] = useState('off')
  const [cameraPermission, setCameraPermission] = useState('prompt')
  const [cameraStream, setCameraStream] = useState(null)
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const [videoPlayback, setVideoPlayback] = useState('idle')
  const [cameraError, setCameraError] = useState('')
  const [micMuted, setMicMuted] = useState(false)
  const [listening, setListening] = useState(false)
  const [autoListen, setAutoListen] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  const { speaking, completed, speechClock, speak, stop: stopSpeech, supported: synthSupported } = useInterviewerSpeech()

  const question = session.questions[currentIndex] || ''
  const progress = session.questions.length ? ((currentIndex + 1) / session.questions.length) * 100 : 0
  const draft = drafts[currentIndex] || ''
  const evaluations = session.feedback?.evaluations || []
  const evaluation = evaluations.find((item) => item.question_index === currentIndex)?.evaluation
  const isFollowUp = session.feedback?.follow_ups?.some((item) => item.question_index === currentIndex)
  const cameraOn = cameraPermission === 'granted'
    && cameraEnabled
    && videoPlayback === 'ready'
    && Boolean(cameraStream?.getVideoTracks().some((track) => track.readyState === 'live'))
  const interviewerState = busy
    ? 'PROCESSING'
    : speaking
      ? 'SPEAKING'
      : listening
        ? 'LISTENING'
        : 'IDLE'

  useEffect(() => {
    return () => {
      cameraRequestRef.current += 1
      if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      try { recognitionRef.current?.stop() } catch { /* Recognition may already be stopped. */ }
      try { window.speechSynthesis?.cancel() } catch { /* Speech synthesis may be unavailable. */ }
    }
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!cameraStream || !cameraEnabled || !video) {
      if (video) video.srcObject = null
      return
    }
    video.srcObject = cameraStream
    setVideoPlayback('loading')
    let cancelled = false
    const playVideo = async () => {
      try {
        await video.play()
        if (!cancelled) setVideoPlayback('ready')
      } catch (requestError) {
        if (!cancelled) {
          setVideoPlayback('error')
          setCameraError(requestError?.name === 'NotAllowedError'
            ? 'The browser blocked video playback. Retry the camera or interact with the page.'
            : 'The camera stream could not be played. Retry the camera.')
        }
      }
    }
    if (video.readyState >= 1) playVideo()
    else video.addEventListener('loadedmetadata', playVideo, { once: true })
    return () => {
      cancelled = true
      video.removeEventListener('loadedmetadata', playVideo)
    }
  }, [cameraStream, cameraEnabled])

  useEffect(() => {
    if (!question || !synthSupported) return undefined
    speak([cue || (isFollowUp ? 'Follow-up question.' : currentIndex === 0 ? 'Welcome to your practice interview.' : 'Next question.'), question].join(' '))
    return stopSpeech
  }, [currentIndex, question, cue, isFollowUp, synthSupported, speak, stopSpeech])

  const beginAfterSpeech = useEffectEvent(() => {
    if (autoListen && !busy && !recognitionRef.current) startListening()
  })
  const lastCompleted = useRef(0)
  useEffect(() => {
    if (completed === lastCompleted.current) return
    lastCompleted.current = completed
    beginAfterSpeech()
  }, [completed])

  async function startCamera() {
    const request = ++cameraRequestRef.current
    setCameraError('')
    setVideoPlayback('loading')
    setCameraPermission('requesting')
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('unavailable')
      setCameraPermission('unavailable')
      setCameraEnabled(false)
      setCameraError('Camera access is unavailable in this browser. You can continue the interview.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      if (request !== cameraRequestRef.current) {
        stream.getTracks().forEach(track => track.stop())
        return
      }
      if (!stream.active || !stream.getVideoTracks().some((track) => track.readyState === 'live')) {
        stream.getTracks().forEach((track) => track.stop())
        throw new Error('Camera stream became unavailable.')
      }
      streamRef.current = stream
      setCameraStream(stream)
      setCameraEnabled(true)
      setCameraPermission('granted')
      setCameraStatus('requesting')
      stream.getVideoTracks().forEach((track) => {
        track.addEventListener('ended', () => {
          setCameraStatus('off')
          setCameraEnabled(false)
          setCameraStream(null)
          streamRef.current = null
          setVideoPlayback('idle')
        }, { once: true })
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        try {
          await videoRef.current.play()
          setVideoPlayback('ready')
          setCameraStatus('on')
        } catch (requestError) {
          setVideoPlayback('error')
          setCameraStatus('requesting')
          setCameraError(requestError?.name === 'NotAllowedError'
            ? 'The browser blocked video playback. Retry the camera or interact with the page.'
            : 'The camera stream could not be played. Retry the camera.')
        }
      } else {
        setVideoPlayback('loading')
      }
    } catch (requestError) {
      if (request !== cameraRequestRef.current) return
      setCameraStatus('denied')
      setCameraEnabled(false)
      setCameraStream(null)
      setVideoPlayback('idle')
      if (requestError?.name === 'NotAllowedError' || requestError?.name === 'SecurityError') {
        setCameraPermission('denied')
        setCameraError('Camera permission was denied. Allow camera access in browser settings, then retry.')
      } else if (requestError?.name === 'NotFoundError' || requestError?.name === 'OverconstrainedError') {
        setCameraPermission('unavailable')
        setCameraError('No usable camera was found. Connect a camera, then retry.')
      } else if (requestError?.name === 'NotReadableError' || requestError?.name === 'AbortError') {
        setCameraPermission('unavailable')
        setCameraError('The camera is already in use or could not be started. Close other apps using it, then retry.')
      } else {
        setCameraPermission('unavailable')
        setCameraError('The camera could not be opened. Check device settings and retry.')
      }
    }
  }

  function toggleCamera() {
    if (!streamRef.current) {
      startCamera()
      return
    }
    const stream = streamRef.current
    stream.getTracks().forEach((track) => track.stop())
    if (videoRef.current) videoRef.current.srcObject = null
    streamRef.current = null
    setCameraStream(null)
    setCameraEnabled(false)
    setCameraStatus('off')
    setCameraPermission('prompt')
    setVideoPlayback('idle')
  }

  function stopListening() {
    try { recognitionRef.current?.stop() } catch { /* Recognition may already be stopped. */ }
    recognitionRef.current = null
    setListening(false)
  }

  function startListening() {
    if (!voiceSupported) return
    stopSpeech()
    setVoiceError('')
    setMicMuted(false)
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new Recognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = navigator.language || 'en-US'
    recognitionBaseRef.current = draft
    recognition.onstart = () => setListening(true)
    recognition.onresult = (event) => {
      const results = Array.from(event.results)
      const text = results.map(result => result[0].transcript).join('')
      onDraft((recognitionBaseRef.current + text).slice(0, 10000))
    }
    recognition.onerror = (event) => {
      const messages = {
        'not-allowed': 'Microphone permission was denied. Allow it in browser settings or edit the text fallback.',
        'audio-capture': 'No working microphone was found. You can continue with text.',
        'network': 'Speech recognition stopped because of a network interruption.',
        'no-speech': 'No speech was detected. Try listening again or edit the text.',
      }
      setVoiceError(messages[event.error] || 'Speech recognition could not continue.')
      setListening(false)
    }
    recognition.onend = () => {
      if (recognitionRef.current === recognition) recognitionRef.current = null
      setListening(false)
    }
    recognitionRef.current = recognition
    try { recognition.start() } catch { setVoiceError('Speech recognition could not start. Use the text answer field.') }
  }

  function toggleMicrophone() {
    if (listening || !micMuted) {
      stopListening()
      setMicMuted(true)
    } else {
      startListening()
    }
  }

  function submitAnswer() {
    stopListening()
    stopSpeech()
    onContinue()
  }

  function endInPersonInterview() {
    stopListening()
    stopSpeech()
    onEnd()
  }

  function leaveRoom() {
    stopListening()
    stopSpeech()
    onSetup()
  }

  function navigate(index) {
    stopListening()
    stopSpeech()
    onNavigate(index)
  }

  return (
    <div className="interview-room min-h-[calc(100vh-120px)] space-y-4">
      <Card className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={leaveRoom} className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="Save and pause interview"><ArrowLeft size={18} /></button>
            <div><p className="text-xs font-bold uppercase tracking-[.14em] text-kiet-teal">In-Person AI Interview</p><p className="mt-1 text-sm font-bold text-kiet-navy">{session.target_role}</p></div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-2.5 py-2 text-xs font-semibold capitalize text-slate-600">{session.interview_type} · {session.difficulty}</span>
            <span className="rounded-lg bg-kiet-deep px-3 py-2 text-sm font-bold tabular-nums text-white">{formatTime(seconds)}</span>
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Interview progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
          <div className="h-full rounded-full bg-kiet-teal transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      </Card>

      {notice && <p role="status" className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-blue-800">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-label="Virtual interviewer" className="relative aspect-[5/4] min-h-72 w-full max-w-full overflow-hidden rounded-panel bg-kiet-deep">
          <InterviewCharacter state={busy ? 'processing' : speaking ? 'speaking' : listening ? 'listening' : 'idle'} speechClock={speechClock} />
          <div className="absolute inset-x-0 bottom-0 bg-kiet-deep/90 px-4 py-3 text-center">
            <p className="text-sm font-bold text-white">Pulse · Virtual interviewer</p>
            <p role="status" className="mt-1 text-xs font-semibold text-teal-200">{interviewerState}</p>
          </div>
          <div className="absolute left-3 top-3 rounded-full bg-black/35 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">{speaking ? 'AI speaking' : listening ? 'Listening to student' : 'Interview ready'}</div>
        </section>

        <section aria-label="Camera preview" className="relative aspect-[5/4] min-h-72 w-full max-w-full overflow-hidden rounded-panel bg-kiet-navy">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            onLoadedMetadata={() => setVideoPlayback((current) => current === 'error' ? current : 'ready')}
            onPlaying={() => {
              setVideoPlayback('ready')
              setCameraStatus('on')
            }}
            onError={() => {
              if (!streamRef.current) return
              setVideoPlayback('error')
              setCameraStatus('requesting')
              setCameraError('The live video preview could not be displayed. Retry the camera.')
            }}
            className={`absolute inset-0 h-full w-full object-cover ${cameraOn ? 'opacity-100' : 'opacity-0'}`}
          />
          {!cameraOn && <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"><span className="grid size-16 place-items-center rounded-full bg-white/10 text-white"><CameraOff size={28} /></span><p className="mt-3 text-sm font-semibold text-white">{cameraPermission === 'requesting' ? 'Starting camera…' : cameraPermission === 'denied' ? 'Camera permission needed' : 'Camera is off'}</p><p className="mt-1 max-w-xs text-xs leading-4 text-slate-300">{cameraError || 'Grant camera access to show your live preview.'}</p>{cameraPermission !== 'requesting' && <button type="button" onClick={startCamera} className="mt-4 min-h-10 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/15">{cameraPermission === 'prompt' ? 'Enable camera' : 'Retry camera'}</button>}</div>}
          {cameraOn && <div className="absolute bottom-3 left-3 rounded-full bg-black/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">Camera on · Live preview</div>}
        </section>
      </div>

      <Card className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2"><span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-kiet-teal">Question {currentIndex + 1} of {session.questions.length}</span>{isFollowUp && <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-kiet-orange">Follow-up</span>}</div>
          <div className="flex items-center gap-2 text-xs text-slate-500"><span className={listening ? 'text-rose-600' : ''}>{listening ? 'Listening' : micMuted ? 'Microphone muted' : 'Microphone off'}</span><span>·</span><span>{cameraOn ? 'Camera on' : 'Camera off'}</span></div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={!synthSupported || busy} onClick={() => { stopListening(); speak(question) }}><Volume2 size={16} />Repeat question</Button>
        </div>
        {cue && <p className="mt-3 rounded-xl bg-teal-50 px-4 py-3 text-sm text-kiet-navy"><strong>Pulse</strong> · {cue}</p>}
        <h2 className="mt-4 text-xl font-bold leading-8 text-kiet-navy sm:text-2xl">{question}</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="block"><span className="mb-1.5 flex justify-between text-xs font-semibold text-slate-700"><span>Recognised answer / text fallback</span><span className="font-normal text-slate-500">{draft.length}/10,000</span></span><textarea value={draft} onChange={(event) => onDraft(event.target.value)} maxLength={10000} rows={5} className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10" placeholder="Your spoken transcript will appear here for review, or you can type your answer." /></label>
          <div className="flex flex-row gap-2 sm:flex-col">
            <button type="button" onClick={listening ? toggleMicrophone : startListening} disabled={!voiceSupported || busy} className={`grid size-12 place-items-center rounded-xl border ${listening ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-slate-200 text-kiet-navy hover:bg-slate-50'}`} aria-label={listening ? 'Stop microphone' : 'Start microphone'}>{listening ? <MicOffIcon /> : <Mic size={19} />}</button>
            <button type="button" onClick={toggleCamera} className="grid size-12 place-items-center rounded-xl border border-slate-200 text-kiet-navy hover:bg-slate-50" aria-label={cameraStatus === 'on' ? 'Turn camera off' : 'Turn camera on'}>{cameraStatus === 'on' ? <CameraOff size={19} /> : <Camera size={19} />}</button>
          </div>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={autoListen} disabled={!voiceSupported} onChange={event => {
            setAutoListen(event.target.checked)
            if (!event.target.checked) stopListening()
          }} />
          Listen automatically after each spoken question
        </label>
        {!voiceSupported && <p className="mt-3 text-xs text-amber-700">Speech recognition is unavailable in this browser. Use the text answer field and submit normally.</p>}
        {voiceError && <p className="mt-3 text-xs text-rose-700">{voiceError}</p>}
        {!synthSupported && <p className="mt-2 text-xs text-amber-700">AI spoken questions are unavailable. Questions remain visible in text.</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2"><Button variant="secondary" disabled={busy} onClick={onSave}>Save answer</Button><Button disabled={busy} onClick={submitAnswer}>{busy ? 'Processing…' : 'Submit & continue'}</Button></div>
          <Button variant="ghost" className="text-rose-700" onClick={endInPersonInterview}><Square size={14} />End interview</Button>
        </div>
        {evaluation && <div className="mt-4"><EvaluationCard evaluation={evaluation} />
          <Button className="mt-3" variant="secondary" disabled={busy} onClick={() => { stopListening(); stopSpeech(); onFollowUp() }}>Ask follow-up</Button></div>}
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <Card className="p-4 sm:p-5"><h3 className="font-bold text-kiet-navy">Current conversation</h3><div className="mt-3 max-h-64 space-y-3 overflow-y-auto">{session.questions.slice(0, currentIndex + 1).map((item, index) => <div key={`${session.id}-${index}`}><p className="text-xs font-semibold text-kiet-navy"><Volume2 size={12} className="mr-1 inline" />Interviewer: {item}</p><p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">Student: {drafts[index] || 'No answer saved.'}</p></div>)}</div></Card>
        <Card className="h-fit p-4"><div className="flex justify-between"><h3 className="text-sm font-bold text-kiet-navy">Questions</h3><span className="text-xs text-slate-500">{session.answers?.length || 0} answered</span></div><div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-2">{session.questions.map((_, index) => <button key={index} type="button" onClick={() => navigate(index)} aria-label={`Question ${index + 1}`} aria-current={index === currentIndex ? 'step' : undefined} className={`aspect-square rounded-lg text-xs font-bold ${index === currentIndex ? 'bg-kiet-deep text-white' : drafts[index] ? 'bg-orange-50 text-kiet-orange' : 'bg-slate-100 text-slate-500'}`}>{index + 1}</button>)}</div><div className="mt-4 flex justify-between gap-2"><Button variant="secondary" disabled={currentIndex === 0} aria-label="Previous question" onClick={() => navigate(currentIndex - 1)}><ArrowLeft size={14} /></Button><Button variant="secondary" disabled={currentIndex >= session.questions.length - 1} aria-label="Next question" onClick={() => navigate(currentIndex + 1)}><ArrowRight size={14} /></Button></div></Card>
      </div>


    </div>
  )
}

function MicOffIcon() {
  return <MicOff size={19} />
}
