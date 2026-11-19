import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { getApiErrorMessage } from '../api/client'
import Button from '../components/ui/Button'
import Field from '../components/ui/Field'
import AuthLayout from './AuthLayout'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      await login({ email: form.email.trim(), password: form.password })
      const destination = typeof location.state?.from === 'string' && location.state.from.startsWith('/')
        ? location.state.from
        : '/app'
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Email or password is incorrect.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthLayout mode="login">
      <div className="mb-7">
        <p className="text-sm font-semibold text-blue-700">Welcome back</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#102D46]">Sign in to your workspace</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">Pick up where you left off with your student success snapshot.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@college.edu"
          required
          value={form.email}
          onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
          icon={Mail}
        />
        <Field
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          value={form.password}
          onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
          icon={LockKeyhole}
          suffix={<button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => setShowPassword((value) => !value)} className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-kiet-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>}
        />
        {error && <p className="rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-sm text-rose-700" role="alert">{error}</p>}
        <Button type="submit" disabled={pending} className="mt-2 w-full min-h-12">
          {pending ? 'Signing in…' : 'Sign in'} {!pending && <ArrowRight size={17} aria-hidden="true" />}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        New to StudentPulse AI? <Link to="/register" className="font-semibold text-blue-700 hover:text-blue-800">Create an account</Link>
      </p>
      <div className="mt-8 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-xs leading-5 text-slate-700">
        <span className="font-semibold text-orange-800">Demo access:</span> Use the demo account configured locally by the project administrator. Never use demo credentials for a personal account.
      </div>
    </AuthLayout>
  )
}
