import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { setAccessToken, setUnauthorizedHandler } from '../api/client'
import AuthContext from './authContext'

export function AuthProvider({ children }) {
  const [student, setStudent] = useState(null)
  const [hasSession, setHasSession] = useState(false)

  const clearSession = useCallback(() => {
    setAccessToken(null)
    setStudent(null)
    setHasSession(false)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(clearSession)
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

  const acceptSession = useCallback((data) => {
    setAccessToken(data.access_token)
    setStudent(data.student)
    setHasSession(true)
  }, [])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    acceptSession(data)
    return data.student
  }, [acceptSession])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details)
    acceptSession(data)
    return data.student
  }, [acceptSession])

  const logout = useCallback(async () => {
    try {
      if (hasSession) await api.post('/auth/logout')
    } finally {
      clearSession()
    }
  }, [clearSession, hasSession])

  const value = useMemo(() => ({ student, hasSession, login, register, logout, setStudent }), [student, hasSession, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

