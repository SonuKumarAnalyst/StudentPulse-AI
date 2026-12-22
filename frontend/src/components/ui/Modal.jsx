import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function Modal({ children, onClose, busy, className = '', ...props }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const element = ref.current
    element.showModal()
    return () => element.close()
  }, [])

  return createPortal(
    <dialog {...props} ref={ref} className={`app-dialog m-auto max-h-[92dvh] max-w-[94vw] bg-transparent text-kiet-ink ${className}`}
      onCancel={event => { event.preventDefault(); if (!busy) onClose() }}
      onMouseDown={event => { if (!busy && event.target === event.currentTarget) onClose() }}>
      {children}
    </dialog>, document.body,
  )
}
