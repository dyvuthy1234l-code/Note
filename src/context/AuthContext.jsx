import { createContext, useContext, useMemo, useState } from 'react'
import {
  clearSession,
  DEFAULT_WORKSPACE_USER,
  loadSession,
  localLogin,
  localRegister,
  saveSession,
} from '../utils/storage.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Instant Live Workspace boot: restore saved user OR default seamlessly to DY VUTHY's live workspace
  const [user, setUser] = useState(() => {
    const stored = loadSession()
    if (stored) return stored
    saveSession(DEFAULT_WORKSPACE_USER)
    return DEFAULT_WORKSPACE_USER
  })

  const value = useMemo(() => {
    const register = ({ username, email, password }) => {
      const u = localRegister({ username, email, password })
      saveSession(u)
      setUser(u)
      return u
    }

    const login = ({ email, password }) => {
      const u = localLogin({ email, password })
      saveSession(u)
      setUser(u)
      return u
    }

    const enterGuestWorkspace = () => {
      saveSession(DEFAULT_WORKSPACE_USER)
      setUser(DEFAULT_WORKSPACE_USER)
      return DEFAULT_WORKSPACE_USER
    }

    const logout = () => {
      clearSession()
      setUser(null)
    }

    const getToken = () => null

    return {
      user,
      loading: false,
      login,
      register,
      logout,
      enterGuestWorkspace,
      getToken,
    }
  }, [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
