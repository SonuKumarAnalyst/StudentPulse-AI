import { createElement, useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export function Reveal({ children, className = '', delay = 0, as = 'div', ...props }) {
  const revealId = useId()
  const [visible, setVisible] = useState(() => typeof window === 'undefined' || !('IntersectionObserver' in window) || reducedMotion())

  useEffect(() => {
    if (visible || reducedMotion()) return undefined
    const node = document.getElementById(revealId)
    if (!node) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true)
        observer.disconnect()
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [revealId, visible])

  return createElement(as, {
    ...props,
    id: revealId,
    className: `motion-reveal ${visible ? 'is-visible' : ''} ${className}`,
    style: { '--reveal-delay': `${delay}ms`, ...props.style },
  }, children)
}

export function InteractiveCard({ as = 'article', children, className = '', ...props }) {
  function handlePointerMove(event) {
    if (event.pointerType !== 'mouse' || reducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    event.currentTarget.style.setProperty('--spot-x', `${x * 100}%`)
    event.currentTarget.style.setProperty('--spot-y', `${y * 100}%`)
    event.currentTarget.style.setProperty('--tilt-x', `${(0.5 - y) * 4}deg`)
    event.currentTarget.style.setProperty('--tilt-y', `${(x - 0.5) * 5}deg`)
  }

  function resetPointer(event) {
    event.currentTarget.style.setProperty('--tilt-x', '0deg')
    event.currentTarget.style.setProperty('--tilt-y', '0deg')
    event.currentTarget.style.setProperty('--spot-x', '50%')
    event.currentTarget.style.setProperty('--spot-y', '50%')
  }

  return createElement(as, {
    ...props,
    onPointerMove: handlePointerMove,
    onPointerLeave: resetPointer,
    className: `interactive-card ${className}`,
  }, children)
}

export function MagneticLink({ to, href, children, className = '', ...props }) {
  const Tag = to ? Link : 'a'

  function updatePointer(event) {
    if (event.pointerType !== 'mouse' || reducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--magnetic-x', `${((event.clientX - rect.left) / rect.width - 0.5) * 7}px`)
    event.currentTarget.style.setProperty('--magnetic-y', `${((event.clientY - rect.top) / rect.height - 0.5) * 7}px`)
  }

  function resetPointer(event) {
    event.currentTarget.style.setProperty('--magnetic-x', '0px')
    event.currentTarget.style.setProperty('--magnetic-y', '0px')
  }

  return createElement(Tag, {
    ...props,
    ...(to ? { to } : { href }),
    onPointerMove: updatePointer,
    onPointerLeave: resetPointer,
    className: `magnetic-link ${className}`,
  }, children)
}

export function ScrollTimeline({ steps }) {
  const [active, setActive] = useState(() => (typeof window === 'undefined' || reducedMotion() || !('IntersectionObserver' in window) ? steps.length - 1 : -1))

  useEffect(() => {
    if (reducedMotion() || !('IntersectionObserver' in window)) return undefined
    const nodes = [...document.querySelectorAll('[data-story-step]')]
    if (!nodes.length) return undefined
    const observer = new IntersectionObserver((entries) => {
      const reached = entries.filter((entry) => entry.isIntersecting).map((entry) => Number(entry.target.dataset.storyStep))
      if (reached.length) setActive((value) => Math.max(value, ...reached))
    }, { threshold: 0.4 })
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [steps.length])

  const progress = steps.length > 1 ? Math.max(active, 0) / (steps.length - 1) * 100 : 100

  return (
    <div className="story-timeline">
      <div className="story-timeline-track" aria-hidden="true"><span style={{ '--timeline-progress': progress / 100 }} /></div>
      {steps.map(([number, title, text], index) => (
        <Reveal key={number} as="article" data-story-step={index} className={`story-step ${active >= index ? 'is-active' : ''}`} delay={index * 70}>
          <span className="story-step-number">{number}</span>
          <h3 className="mt-5 text-sm font-bold text-white">{title}</h3>
          <p className="mt-2 text-xs leading-5 text-white/65">{text}</p>
        </Reveal>
      ))}
    </div>
  )
}
