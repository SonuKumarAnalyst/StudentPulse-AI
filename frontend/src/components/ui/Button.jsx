export default function Button({ children, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary: 'bg-kiet-navy text-white shadow-sm shadow-kiet-navy/15 hover:bg-kiet-deep focus-visible:ring-kiet-teal',
    secondary: 'border border-kiet-teal/25 bg-white text-kiet-teal hover:border-kiet-teal/45 hover:bg-blue-50 focus-visible:ring-kiet-teal',
    ghost: 'text-slate-600 hover:bg-slate-100 hover:text-kiet-navy focus-visible:ring-kiet-teal',
  }
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-opacity-20 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
