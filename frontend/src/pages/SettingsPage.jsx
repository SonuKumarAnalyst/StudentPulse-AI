import PageHeader from '../components/ui/PageHeader'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Download, LockKeyhole, LogOut, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import api, { getApiErrorMessage } from '../api/client'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import { SuccessNotice } from '../components/ui/Status'

export default function SettingsPage() {
  const { student, logout } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function exportData() {
    setBusy(true); setError(''); setMessage('')
    try {
      const { data } = await api.get('/profile/export')
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'studentpulse-ai-data-export.json'
      anchor.click()
      URL.revokeObjectURL(url)
      setMessage('Your student-owned data export was downloaded.')
    } catch (err) { setError(getApiErrorMessage(err, 'Data export could not be prepared.')) }
    finally { setBusy(false) }
  }

  async function signOut() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage your account, privacy and data." />
      {message && <SuccessNotice>{message}</SuccessNotice>}
      {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {student?.is_demo && <p className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900">This demo account contains fictional records. New accounts start empty.</p>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="divide-y divide-slate-200 px-5 sm:px-7">
          <section className="py-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-kiet-navy"><ShieldCheck size={21} className="text-kiet-teal" />Account information</h2>
              <Link to="/profile" className="text-sm font-bold text-kiet-teal hover:underline">Edit profile</Link>
            </div>
            <dl className="mt-4 space-y-4">
              {[
                ['Name', student?.full_name], ['Email', student?.email],
                ['College', student?.college], ['Career goal', student?.career_goal],
              ].map(([label, value]) => (
                <div key={label} className="grid gap-1 text-sm sm:grid-cols-[9rem_1fr]">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="font-semibold text-kiet-navy">{value || 'Not set'}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="py-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-kiet-navy"><Download size={20} className="text-kiet-teal" />Your data</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Download a JSON copy of your profile and records. It includes saved interview answers and evaluations, so keep the file private.</p>
            <Button className="mt-4" onClick={exportData} disabled={busy}><Download size={16} />{busy ? 'Preparing export…' : 'Download my data'}</Button>
          </section>
          <section className="py-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-kiet-navy"><LockKeyhole size={20} className="text-kiet-teal" />Password and login</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">StudentPulse uses signed sessions and password hashing. Password changes are unavailable. Sign out to end this session.</p>
            <Button className="mt-4" variant="secondary" onClick={signOut}><LogOut size={16} /> Sign out</Button>
          </section>
        </Card>
        <aside className="space-y-5 rounded-panel border border-blue-100 bg-blue-50 p-6 text-sm leading-6 text-slate-700">
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-kiet-navy"><Sparkles size={20} className="text-kiet-teal" />AI and data use</h2>
          <div>
            <h3 className="mb-1 font-bold text-kiet-navy">What goes to Gemini?</h3>
            <p>When you request AI analysis, a roadmap or interview practice, StudentPulse sends Google Gemini selected information from your profile, academic records, skills, projects, certifications, roadmap and interview history. This can include answers you submit. The API key stays on the server.</p>
          </div>
          <div>
            <h3 className="mb-1 font-bold text-kiet-navy">How should I use the results?</h3>
            <p>Use AI guidance for learning. It cannot predict employment or provide an official assessment. Demo roadmaps use predefined rules and carry a separate label.</p>
          </div>
          <p className="border-t border-blue-200 pt-4 text-[13px] leading-5">StudentPulse AI is an independent student project. KIET University does not own or endorse it.</p>
        </aside>
      </div>
    </div>
  )
}
