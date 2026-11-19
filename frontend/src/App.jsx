import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute, PublicOnlyRoute } from './auth/RouteGuards'
import AppShell from './layout/AppShell'
import LandingPage from './pages/LandingPage'

const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const AcademicPage = lazy(() => import('./features/academics/AcademicPage'))
const SkillsPage = lazy(() => import('./features/skills/SkillsPage'))
const CareerRoadmapPage = lazy(() => import('./features/roadmaps/CareerRoadmapPage'))
const InterviewPrepPage = lazy(() => import('./features/interviews/InterviewWorkspacePage'))
const ProjectsPage = lazy(() => import('./features/projects/ProjectsPage'))
const ProgressPage = lazy(() => import('./features/progress/ProgressPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

export default function App() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#F4F7FA] text-sm text-slate-500">Loading StudentPulse AI…</div>}>
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route path="/" element={<LandingPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/app" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/academics" element={<AcademicPage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/roadmap" element={<CareerRoadmapPage />} />
          <Route path="/interviews" element={<InterviewPrepPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  )
}
