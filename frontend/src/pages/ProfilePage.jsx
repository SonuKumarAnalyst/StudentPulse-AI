import PageHeader from '../components/ui/PageHeader'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CircleHelp,
  GraduationCap,
  Mail,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Target,
  UserRound,
} from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import api, { getApiErrorMessage } from '../api/client'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Field from '../components/ui/Field'
import { EmptyState, ErrorState, LoadingState, SuccessNotice } from '../components/ui/Status'

const profileFields = [
  'full_name',
  'college',
  'degree',
  'course',
  'semester',
  'technical_interests',
  'career_goal',
  'current_skill_level',
]

function toProfileForm(profile) {
  return {
    ...profile,
    semester: profile.semester ?? '',
    technical_interests: (profile.technical_interests || []).join(', '),
  }
}

function toProfilePayload(form) {
  const optionalText = (value) => String(value ?? '').trim() || null
  return {
    full_name: String(form.full_name ?? '').trim(),
    college: optionalText(form.college),
    degree: optionalText(form.degree),
    course: optionalText(form.course),
    semester: form.semester === '' ? null : Number(form.semester),
    technical_interests: String(form.technical_interests ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    career_goal: optionalText(form.career_goal),
    current_skill_level: optionalText(form.current_skill_level),
  }
}

function splitInterests(value) {
  return String(value ?? '').split(',').map((item) => item.trim()).filter(Boolean)
}

function formatDate(value) {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

function getInitials(name) {
  return String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function ProfileSectionHeading({ icon: Icon, title, detail }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-50 text-kiet-teal"><Icon size={18} /></span>
      <div>
        <h2 className="text-sm font-bold text-kiet-navy">{title}</h2>
        <p className="mt-0.5 text-xs leading-5 text-slate-500">{detail}</p>
      </div>
    </div>
  )
}

export default function ProfilePage() {
  const { setStudent } = useAuth()
  const [form, setForm] = useState(null)
  const [savedForm, setSavedForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api.get('/profile/me', { signal: controller.signal })
      .then(({ data }) => {
        const nextForm = toProfileForm(data)
        setForm(nextForm)
        setSavedForm(nextForm)
      })
      .catch((err) => {
        if (err.name !== 'CanceledError') setError(getApiErrorMessage(err, 'Could not load your profile.'))
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [loadAttempt])

  const hasChanges = Boolean(form && savedForm && JSON.stringify(toProfilePayload(form)) !== JSON.stringify(toProfilePayload(savedForm)))
  const interests = splitInterests(form?.technical_interests)
  const completedFields = form ? profileFields.filter((key) => {
    if (key === 'technical_interests') return interests.length > 0
    if (key === 'semester') return form.semester !== '' && form.semester !== null && form.semester !== undefined
    return Boolean(String(form[key] ?? '').trim())
  }).length : 0
  const completionPercent = Math.round(completedFields / profileFields.length * 100)

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    setError('')
    setSuccess(false)
  }

  function retryProfile() {
    setLoading(true)
    setError('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  function resetChanges() {
    setForm(savedForm)
    setError('')
    setSuccess(false)
  }

  async function save(event) {
    event.preventDefault()
    setError('')
    setSuccess(false)
    const payload = toProfilePayload(form)
    if (payload.full_name.length < 2) {
      setError('Enter your full name using at least two characters.')
      return
    }
    if (payload.technical_interests.length > 30) {
      setError('You can add up to 30 technical interests. Remove a few items and try again.')
      return
    }
    setSaving(true)
    try {
      const { data } = await api.patch('/profile/me', payload)
      const nextForm = toProfileForm(data)
      setForm(nextForm)
      setSavedForm(nextForm)
      setStudent(data)
      setSuccess(true)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save your profile. Your unsaved edits are still here; please retry.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState label="Loading your profile…" />
  if (error && !form) return <ErrorState message={error} onRetry={retryProfile} />
  if (!form) return <EmptyState title="Profile unavailable" detail="Your profile could not be displayed. Try loading it again." />

  return (
    <div className="mx-auto max-w-7xl space-y-6 sm:space-y-7">
      <PageHeader title="My profile" description="Update your education, career goals and interests.">
        <Link to="/skills" className="inline-flex min-h-11 items-center gap-2 rounded-control bg-kiet-teal px-4 text-sm font-bold text-white hover:bg-blue-700">
          <Target size={16}/> Choose a role benchmark
        </Link>
        <Link to="/settings" className="rounded-control border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-kiet-navy hover:border-kiet-teal">Data &amp; privacy</Link>
      </PageHeader>

      {form.is_demo && (
        <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/80 px-3.5 py-2.5 text-xs leading-5 text-blue-900">
          <CircleHelp size={15} className="mt-0.5 shrink-0 text-blue-700" aria-hidden="true" />
          <span><strong>Demo account:</strong> these fictional sample records are isolated from student registrations.</span>
        </div>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,.75fr)] xl:gap-6">
        <div className="min-w-0 space-y-4">
          {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-800">{error}</div>}
          {success && <SuccessNotice>Your profile has been saved and the updated details are now reflected across your workspace.</SuccessNotice>}

          <Card className="overflow-hidden p-0">
            <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
              <ProfileSectionHeading icon={UserRound} title="Profile details" detail="Only the information you enter is saved to your student profile." />
            </div>
            <form onSubmit={save} className="space-y-6 p-4 sm:p-6">
              <fieldset>
                <legend className="mb-3 text-xs font-bold uppercase tracking-[.11em] text-slate-500">Personal & education</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="profile-full-name" label="Full name" autoComplete="name" maxLength={120} required value={form.full_name ?? ''} onChange={(event) => updateField('full_name', event.target.value)} />
                  <Field id="profile-college" label="College or institution" autoComplete="organization" maxLength={180} placeholder="Add your institution" value={form.college ?? ''} onChange={(event) => updateField('college', event.target.value)} />
                  <Field id="profile-degree" label="Degree" maxLength={120} placeholder="e.g. Bachelor of Technology" value={form.degree ?? ''} onChange={(event) => updateField('degree', event.target.value)} />
                  <Field id="profile-course" label="Course or specialization" maxLength={120} placeholder="e.g. Computer Science" value={form.course ?? ''} onChange={(event) => updateField('course', event.target.value)} />
                  <Field id="profile-semester" label="Current semester" type="number" min={1} max={20} step={1} inputMode="numeric" placeholder="Optional" value={form.semester} onChange={(event) => updateField('semester', event.target.value)} />
                </div>
              </fieldset>

              <fieldset className="border-t border-slate-100 pt-5">
                <legend className="mb-3 text-xs font-bold uppercase tracking-[.11em] text-slate-500">Career direction</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="profile-career-goal" label="Career goal" maxLength={160} placeholder="e.g. Data analyst" value={form.career_goal ?? ''} onChange={(event) => updateField('career_goal', event.target.value)} />
                  <Field id="profile-skill-level" label="Current skill level" maxLength={80} placeholder="e.g. Beginner or intermediate" value={form.current_skill_level ?? ''} onChange={(event) => updateField('current_skill_level', event.target.value)} />
                </div>
                <p className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-slate-500"><CircleHelp size={13} className="mt-0.5 shrink-0 text-kiet-teal" /><span>Choose from available role benchmarks on the <Link to="/skills" className="font-semibold text-kiet-teal underline decoration-teal-200 underline-offset-2 hover:text-kiet-navy">Skills page</Link> to enable role-specific comparisons.</span></p>
              </fieldset>

              <fieldset className="border-t border-slate-100 pt-5">
                <legend className="mb-3 text-xs font-bold uppercase tracking-[.11em] text-slate-500">Areas you’re interested in</legend>
                <Field id="profile-interests" label="Technical interests" maxLength={1000} placeholder="e.g. Python, data analysis, cloud computing" aria-describedby="profile-interests-help" value={form.technical_interests} onChange={(event) => updateField('technical_interests', event.target.value)} />
                <div id="profile-interests-help" className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>Separate interests with commas. These are self-described, not skill assessments.</span>
                  <span className={interests.length > 30 ? 'font-semibold text-rose-700' : 'font-medium'}>{interests.length}/30 interests</span>
                </div>
              </fieldset>

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-4 text-slate-500">Your login email is read-only. Email changes require an account verification workflow.</p>
                <div className="flex gap-2 sm:justify-end">
                  <Button type="button" variant="ghost" onClick={resetChanges} disabled={!hasChanges || saving}><RotateCcw size={14} />Reset</Button>
                  <Button type="submit" disabled={!hasChanges || saving}><Save size={15} />{saving ? 'Saving…' : 'Save changes'}</Button>
                </div>
              </div>
            </form>
          </Card>
        </div>

        <aside className="min-w-0 space-y-4">
          <Card className="overflow-hidden p-0">
            <div className="bg-gradient-to-br from-teal-50/80 via-white to-orange-50/40 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.14em] text-kiet-teal">Live preview</p>
                  <h2 className="mt-1 text-base font-bold text-kiet-navy">Your student snapshot</h2>
                </div>
                <div
                  className="grid size-14 shrink-0 place-items-center rounded-full p-[4px]"
                  role="img"
                  aria-label={`${completedFields} of ${profileFields.length} editable profile fields added`}
                  style={{ background: `conic-gradient(#087E83 ${completionPercent}%, #dcebed ${completionPercent}% 100%)` }}
                >
                  <span className="grid size-full place-items-center rounded-full bg-white text-xs font-bold tabular-nums text-kiet-navy">{completionPercent}%</span>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-kiet-navy text-sm font-bold text-white" aria-hidden="true">{getInitials(form.full_name)}</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-kiet-navy">{form.full_name || 'Name not provided'}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{form.college || 'College not provided'}</p>
                </div>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/80" role="progressbar" aria-label="Profile fields added" aria-valuemin={0} aria-valuemax={profileFields.length} aria-valuenow={completedFields} aria-valuetext={`${completedFields} of ${profileFields.length} profile fields added`}>
                <div className="h-full rounded-full bg-kiet-teal transition-[width] duration-300" style={{ width: `${completionPercent}%` }} />
              </div>
              <p className="mt-2 text-xs text-slate-500">{completedFields} of {profileFields.length} editable profile fields added</p>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500"><GraduationCap size={13} className="text-kiet-teal" /> Education</p>
                  <p className="mt-2 text-xs font-bold text-kiet-navy">{form.degree || 'Not provided'}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-4 text-slate-500">{[form.course, form.semester ? `Semester ${form.semester}` : null].filter(Boolean).join(' · ') || 'Course not provided'}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500"><BriefcaseBusiness size={13} className="text-kiet-orange" /> Career goal</p>
                  <p className="mt-2 line-clamp-2 text-xs font-bold leading-4 text-kiet-navy">{form.career_goal || 'Not selected'}</p>
                  <p className="mt-1 text-xs text-slate-500">{form.current_skill_level || 'Skill level not provided'}</p>
                </div>
              </div>

              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500"><Sparkles size={13} className="text-kiet-teal" /> Technical interests</p>
                {interests.length
                  ? <div className="mt-2 flex flex-wrap gap-1.5">{interests.slice(0, 8).map((interest, index) => <span key={`${interest}-${index}`} className="max-w-full truncate rounded-full border border-teal-100 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-teal-800">{interest}</span>)}</div>
                  : <p className="mt-2 text-xs text-slate-500">No interests added yet.</p>}
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-kiet-navy"><ShieldCheck size={18} /></span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-kiet-navy">Account information</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">Your sign-in email stays private and can’t be changed from this page.</p>
              </div>
            </div>
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              <div className="flex items-start gap-2.5">
                <Mail size={14} className="mt-0.5 shrink-0 text-slate-500" />
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Login email</p>
                  <p className="mt-0.5 break-all text-xs font-semibold text-slate-700">{form.email || 'Not available'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CalendarDays size={14} className="mt-0.5 shrink-0 text-slate-500" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Member since</p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-700">{formatDate(form.created_at)}</p>
                </div>
              </div>
              {savedForm?.updated_at && <p className="text-xs text-slate-500">Last saved {formatDate(savedForm.updated_at)}</p>}
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="text-sm font-bold text-kiet-navy">Put your profile to work</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Your chosen direction can be compared with saved skill assessments and role benchmarks.</p>
            <div className="mt-3 space-y-1">
              <Link to="/skills" className="group flex min-h-10 items-center gap-2 rounded-lg px-2 text-xs font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-kiet-teal">
                <Target size={15} className="text-kiet-teal" /> Explore skill alignment <ArrowRight size={13} className="ml-auto text-slate-500 transition group-hover:translate-x-0.5" />
              </Link>
              <Link to="/career-twin" className="group flex min-h-10 items-center gap-2 rounded-lg px-2 text-xs font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-kiet-teal">
                <Sparkles size={15} className="text-kiet-orange" /> Open Career Twin <ArrowRight size={13} className="ml-auto text-slate-500 transition group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}
