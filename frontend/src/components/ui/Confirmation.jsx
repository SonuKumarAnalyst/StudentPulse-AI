import { useState } from 'react'
import { CircleHelp, Trash2 } from 'lucide-react'
import Modal from './Modal'
import Button from './Button'
import { Confirmation } from './useConfirmation'

export default function ConfirmationProvider({ children }) {
  const [pending, setPending] = useState(null)
  function confirm(message, finish = false) {
    return new Promise(resolve => setPending({ message, finish, resolve }))
  }
  function close(result) {
    pending.resolve(result)
    setPending(null)
  }
  return (
    <Confirmation.Provider value={confirm}>
      {children}
      {pending && (
        <Modal onClose={() => close(false)} aria-labelledby="confirm-title" aria-describedby="confirm-message" className="w-[420px] rounded-panel">
          <div className="bg-white p-6">
            {pending.finish ? <CircleHelp className="text-kiet-teal"/> : <Trash2 className="text-rose-700"/>}
            <h2 id="confirm-title" className="mt-4 text-xl font-bold text-kiet-navy">{pending.finish ? 'Finish interview?' : 'Confirm deletion'}</h2>
            <p id="confirm-message" className="mt-2 text-sm leading-6 text-slate-600">{pending.message}</p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => close(false)}>Cancel</Button>
              <Button variant={pending.finish ? 'primary' : 'danger'} onClick={() => close(true)}>{pending.finish ? 'Finish interview' : 'Delete'}</Button>
            </div>
          </div>
        </Modal>
      )}
    </Confirmation.Provider>
  )
}
