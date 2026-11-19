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
    <div className="mx-auto max-w-4xl space-y-6">
      <header><p className="text-xs font-semibold text-blue-700">Workspace / Settings</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-[#102D46] sm:text-[35px]">Settings</h1><p className="mt-1.5 text-sm text-slate-500">Account information, data controls, and AI transparency.</p></header>
      {message && <SuccessNotice>{message}</SuccessNotice>}{error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {student?.is_demo && <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900"><strong>Demo account:</strong> fictional example data appears only under this account. New student registrations start with empty personal records.</div>}
      <Card className="p-5 sm:p-6"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><ShieldCheck size={20} /></span><div><h2 className="font-bold text-[#102D46]">Account information</h2><p className="mt-1 text-xs leading-5 text-slate-500">Your account is protected with a signed access token and server-side password hashing.</p></div></div><dl className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><div><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Name</dt><dd className="mt-1 text-sm font-semibold text-slate-800">{student?.full_name}</dd></div><div><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Email</dt><dd className="mt-1 break-all text-sm font-semibold text-slate-800">{student?.email}</dd></div><div><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">College</dt><dd className="mt-1 text-sm font-semibold text-slate-800">{student?.college || 'Not provided'}</dd></div><div><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Career goal</dt><dd className="mt-1 text-sm font-semibold text-slate-800">{student?.career_goal || 'Not selected'}</dd></div></dl><p className="mt-3 text-xs text-slate-500">Update profile details from <Link to="/profile" className="font-semibold text-blue-700 underline">My Profile</Link>.</p></Card>
      <Card className="p-5 sm:p-6"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-violet-50 text-violet-700"><Sparkles size={20} /></span><div><h2 className="font-bold text-[#102D46]">AI and data use</h2><p className="mt-1 text-xs leading-5 text-slate-600">When you request Gemini analysis, roadmap generation, or answer feedback, the backend sends a minimized subset of your saved profile, academic, skill, project, certification, roadmap, and interview data to Google Gemini. The API key stays on the backend. AI output is guidance, not an official assessment or employment prediction.</p><p className="mt-2 text-xs text-slate-500">The rule-based demo roadmap is not Gemini output and is labeled separately.</p><p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-5 text-slate-600">StudentPulse AI is an independent student innovation project using KIET University visual context. It is not an official university-owned or endorsed service.</p></div></div></Card>
      <Card className="p-5 sm:p-6"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><Download size={20} /></span><div className="flex-1"><h2 className="font-bold text-[#102D46]">Your data</h2><p className="mt-1 text-xs leading-5 text-slate-500">Download a JSON copy of your profile and records. This export includes saved interview answers and evaluations, so keep the downloaded file private.</p><Button className="mt-4" onClick={exportData} disabled={busy}><Download size={15} />{busy ? 'Preparing export…' : 'Download my data'}</Button></div></div></Card>
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-slate-100 text-slate-600"><LockKeyhole size={19} /></span><div><h2 className="font-bold text-[#102D46]">Password and login</h2><p className="mt-1 max-w-lg text-xs leading-5 text-slate-500">Password change is unavailable until a secure current-password verification and session-rotation workflow is added. You can revoke this session by signing out.</p></div></div><Button variant="secondary" onClick={signOut}><LogOut size={15} /> Sign out</Button></Card>
    </div>
  )
}
