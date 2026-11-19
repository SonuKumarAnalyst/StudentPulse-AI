import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { getApiErrorMessage } from '../api/client'
import Button from '../components/ui/Button'
import Field from '../components/ui/Field'
import AuthLayout from './AuthLayout'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', email: '', college: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (form.password.length < 10) {
      setError('Use a password with at least 10 characters.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setPending(true)
    try {
      const details = {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
        ...(form.college.trim() ? { college: form.college.trim() } : {}),
      }
      await register(details)
      navigate('/app', { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'We could not create your account. Please check your details.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthLayout mode="register">
      <div className="mb-6">
        <p className="text-sm font-semibold text-blue-700">Start your student workspace</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#102D46]">Create your account</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">Your academic and career journey, organized in one place.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <Field label="Full name" type="text" autoComplete="name" placeholder="Your name" required minLength={2} maxLength={120} value={form.full_name} onChange={update('full_name')} icon={UserRound} />
        <Field label="Email address" type="email" autoComplete="email" placeholder="you@college.edu" required value={form.email} onChange={update('email')} icon={Mail} />
        <Field label="College (optional)" type="text" autoComplete="organization" placeholder="Your college" maxLength={180} value={form.college} onChange={update('college')} />
        <Field label="Password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 10 characters" required minLength={10} maxLength={128} value={form.password} onChange={update('password')} icon={LockKeyhole} suffix={<button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => setShowPassword((value) => !value)} className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>} />
        <Field label="Confirm password" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Enter your password again" required minLength={10} maxLength={128} value={form.confirmPassword} onChange={update('confirmPassword')} icon={LockKeyhole} suffix={<button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => setShowConfirmPassword((value) => !value)} className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kiet-teal" aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'} aria-pressed={showConfirmPassword}>{showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>} />
        {error && <p className="rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-sm text-rose-700" role="alert">{error}</p>}
        <p className="pt-1 text-xs leading-5 text-slate-500">Your readiness score is an indicative prototype metric, not an employability prediction.</p>
        <Button type="submit" disabled={pending} className="w-full min-h-12">
          {pending ? 'Creating account…' : 'Create account'} {!pending && <ArrowRight size={17} aria-hidden="true" />}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-500">
        Already have an account? <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-800">Sign in</Link>
      </p>
    </AuthLayout>
  )
}
