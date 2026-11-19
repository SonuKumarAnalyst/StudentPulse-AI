import { useEffect, useState } from 'react'
import { useAuth } from '../auth/useAuth'
import api, { getApiErrorMessage } from '../api/client'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Field from '../components/ui/Field'
import { ErrorState, LoadingState, SuccessNotice } from '../components/ui/Status'

const fields = [
  ['full_name', 'Full name'], ['college', 'College'],
  ['degree', 'Degree'], ['course', 'Course'], ['semester', 'Semester'],
  ['technical_interests', 'Technical interests (comma separated)'],
  ['career_goal', 'Career goal'], ['current_skill_level', 'Current skill level'],
]

export default function ProfilePage() {
  const { setStudent } = useAuth()
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/profile/me', { signal: controller.signal })
      .then(({ data }) => setForm({ ...data, semester: data.semester ?? '', technical_interests: (data.technical_interests || []).join(', ') }))
      .catch((err) => { if (err.name !== 'CanceledError') setError(getApiErrorMessage(err, 'Could not load your profile.')) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  async function save(event) {
    event.preventDefault()
    setError('')
    setSuccess(false)
    setSaving(true)
    try {
      const payload = Object.fromEntries(fields.map(([key]) => [key, form[key] === '' ? null : form[key]]))
      if (payload.semester !== null) payload.semester = Number(payload.semester)
      payload.technical_interests = form.technical_interests.split(',').map((item) => item.trim()).filter(Boolean)
      const { data } = await api.patch('/profile/me', payload)
      setForm({ ...data, semester: data.semester ?? '', technical_interests: (data.technical_interests || []).join(', ') })
      setStudent(data)
      setSuccess(true)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save your profile.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState label="Loading your profile…" />
  if (error && !form) return <ErrorState message={error} />

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header><p className="text-xs font-semibold text-blue-700">Workspace / Profile</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-[#102D46]">My Profile</h1><p className="mt-2 text-sm text-slate-500">Manage the personal details used in your StudentPulse workspace.</p></header>
      <Card className="p-5 sm:p-7">
        {form?.is_demo && <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-xs leading-5 text-blue-900"><strong>Demo account:</strong> these fictional sample records are isolated from student registrations.</div>}
        {error && <p role="alert" className="mb-4 rounded-xl border border-rose-100 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {success && <div className="mb-4"><SuccessNotice>Profile saved successfully.</SuccessNotice></div>}
        <div className="mb-5 rounded-xl bg-slate-50 px-3.5 py-3 text-xs text-slate-600"><strong className="text-slate-800">Login email</strong><p className="mt-1">{form?.email} · Email changes are not enabled without a confirmation workflow.</p></div>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          {fields.map(([key, label]) => <Field key={key} label={label} type={key === 'semester' ? 'number' : 'text'} required={key === 'full_name'} min={key === 'semester' ? 1 : undefined} max={key === 'semester' ? 20 : undefined} value={form?.[key] ?? ''} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} />)}
          <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</Button></div>
        </form>
      </Card>
    </div>
  )
}
