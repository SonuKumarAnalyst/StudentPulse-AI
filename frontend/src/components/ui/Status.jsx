import { AlertCircle, CheckCircle2, Inbox, LoaderCircle } from 'lucide-react'
import Button from './Button'

export function LoadingState({ label = 'Loading your overview…' }) {
  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-600"><LoaderCircle className="animate-spin text-kiet-teal" size={20} aria-hidden="true" />{label}</div>
      <div className="grid gap-3 sm:grid-cols-3" aria-hidden="true">{[1, 2, 3].map((item) => <div key={item} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}</div>
      <div className="h-44 animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-rose-100 bg-white p-8 text-center" role="alert">
      <AlertCircle className="text-rose-500" size={26} aria-hidden="true" />
      <p className="max-w-lg text-sm text-slate-600">{message}</p>
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export function SuccessNotice({ children }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-3 text-sm text-blue-800" role="status">
      <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-blue-600" aria-hidden="true" />
      <span>{children}</span>
    </div>
  )
}

export function EmptyState({ title, detail }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
      <Inbox className="mx-auto mb-3 text-kiet-teal" size={26} strokeWidth={1.6} aria-hidden="true" />
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {detail && <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-500">{detail}</p>}
    </div>
  )
}
