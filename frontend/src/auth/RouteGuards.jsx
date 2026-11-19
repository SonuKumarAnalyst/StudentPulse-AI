import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'

export function ProtectedRoute() {
  const { hasSession } = useAuth()
  const location = useLocation()
  return hasSession ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
}

export function PublicOnlyRoute() {
  const { hasSession } = useAuth()
  return hasSession ? <Navigate to="/app" replace /> : <Outlet />
}
