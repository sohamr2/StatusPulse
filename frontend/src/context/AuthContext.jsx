import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { apiLogin, apiRegister, fetchMe, fetchSetupStatus, setToken, clearToken, getToken } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [needsSetup, setNeedsSetup] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const init = async () => {
      try {
        const storedToken = getToken()
        const [setupData, userData] = await Promise.all([
          fetchSetupStatus(),
          storedToken
            ? fetchMe().catch(() => null)
            : Promise.resolve(null),
        ])
        setNeedsSetup(setupData.needs_setup)
        if (userData) {
          setUser(userData)
        } else if (storedToken) {
          // token was invalid
          clearToken()
        }
      } catch {
        // network error — proceed; pages handle their own error states
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  const login = useCallback(async (email, password) => {
    const { access_token } = await apiLogin(email, password)
    setToken(access_token)
    const me = await fetchMe()
    setUser(me)
    setNeedsSetup(false)
  }, [])

  const register = useCallback(async (email, password) => {
    const { access_token } = await apiRegister(email, password)
    setToken(access_token)
    const me = await fetchMe()
    setUser(me)
    setNeedsSetup(false)
  }, [])

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, loading, needsSetup, isAuthenticated: !!user, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
