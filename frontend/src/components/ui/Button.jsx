const variants = {
  primary: 'bg-kiet-teal text-white hover:bg-blue-700',
  secondary: 'border border-slate-300 bg-white text-kiet-navy hover:border-kiet-teal hover:text-kiet-teal',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-kiet-navy',
  light: 'bg-white text-kiet-navy hover:bg-blue-50',
  danger: 'bg-rose-700 text-white hover:bg-rose-800',
}

export default function Button({ children, variant = 'primary', className = '', ...props }) {
  return (
    <button
      className={`ui-button inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 py-2 text-sm font-bold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
