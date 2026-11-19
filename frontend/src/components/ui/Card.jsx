import { InteractiveCard } from '../motion/MotionSystem'

export default function Card({ children, className = '', ...props }) {
  return (
    <InteractiveCard as="section" className={`app-card rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(16,45,70,0.055)] transition-shadow duration-200 hover:shadow-[0_12px_30px_rgba(16,45,70,0.075)] ${className}`} {...props}>
      {children}
    </InteractiveCard>
  )
}
