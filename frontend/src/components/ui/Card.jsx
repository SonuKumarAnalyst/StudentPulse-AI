export default function Card({ children, className = '', ...props }) {
  return (
    <section className={`app-card min-w-0 rounded-panel border border-slate-200 bg-white shadow-panel ${className}`} {...props}>
      {children}
    </section>
  )
}
