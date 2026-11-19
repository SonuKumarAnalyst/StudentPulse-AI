export default function Field({ label, error, icon: Icon, suffix, className = '', ...props }) {
  const errorId = props.id ? `${props.id}-error` : undefined
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      <span className="relative block">
        {Icon && <Icon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />}
        <input
          className={`min-h-11 w-full rounded-xl border bg-white ${Icon ? 'pl-10' : 'pl-3.5'} ${suffix ? 'pr-12' : 'pr-3.5'} text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-kiet-teal focus:ring-4 focus:ring-kiet-teal/10 ${error ? 'border-rose-300' : 'border-slate-200'}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : props['aria-describedby']}
          {...props}
        />
        {suffix && <span className="absolute inset-y-0 right-1.5 flex items-center">{suffix}</span>}
      </span>
      {error && <span id={errorId} className="mt-1 block text-xs text-rose-600">{error}</span>}
    </label>
  )
}
