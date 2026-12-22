import { useCallback, useEffect, useRef, useState } from 'react'

export function useInterviewerSpeech() {
  const [speaking, setSpeaking] = useState(false)
  const [completed, setCompleted] = useState(0)
  const speechClock = useRef({ started: false, text: '', index: 0, rate: 1, boundaryAt: 0 })
  const generation = useRef(0)
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

  const stop = useCallback(() => {
    generation.current += 1
    speechClock.current.started = false
    if (supported) window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [supported])

  const speak = useCallback((text) => {
    if (!supported || !text) return
    const id = ++generation.current
    window.speechSynthesis.cancel()
    speechClock.current = { started: false, text, index: 0, rate: 0.92, boundaryAt: performance.now() }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.92
    utterance.onstart = () => {
      if (id !== generation.current) return
      speechClock.current.started = true
      speechClock.current.boundaryAt = performance.now()
      setSpeaking(true)
    }
    utterance.onboundary = (event) => {
      if (id !== generation.current || event.name === 'sentence') return
      speechClock.current.index = event.charIndex
      speechClock.current.boundaryAt = performance.now()
    }
    const finish = () => {
      if (id !== generation.current) return
      speechClock.current.started = false
      setSpeaking(false)
    }
    utterance.onend = () => {
      if (id !== generation.current) return
      finish()
      setCompleted(value => value + 1)
    }
    utterance.onerror = finish
    window.speechSynthesis.speak(utterance)
  }, [supported])

  useEffect(() => () => {
    generation.current += 1
    speechClock.current.started = false
    if (supported) window.speechSynthesis.cancel()
  }, [supported])

  return { speaking, completed, speechClock, speak, stop, supported }
}
