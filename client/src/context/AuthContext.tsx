import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { api, setSessionExpiredHandler } from '@/lib/api'
import { loginPath } from '@/lib/loginPath'
import type { CurrentUser, LoginInput, RegisterInput } from '@/types'

interface Auth {
  user: CurrentUser | null
  loading: boolean // true until we know whether somebody is logged in
  login: (input: LoginInput) => Promise<CurrentUser>
  register: (input: RegisterInput) => Promise<CurrentUser>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      setUser(await api.auth.me())
    } catch {
      setUser(null) // not logged in, or the server isn't running
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  // Any other request answered "not logged in": the session is gone, so ask to log in again.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null)
      void navigate(loginPath(window.location.pathname + window.location.search))
    })
    return () => setSessionExpiredHandler(null)
  }, [navigate])

  const value = useMemo<Auth>(
    () => ({
      user,
      loading,
      refresh,
      login: async (input) => {
        const loggedIn = await api.auth.login(input)
        setUser(loggedIn)
        return loggedIn
      },
      register: async (input) => {
        const registered = await api.auth.register(input)
        setUser(registered)
        return registered
      },
      logout: async () => {
        await api.auth.logout()
        // Both changes in one step. Otherwise a protected page would notice the missing user
        // first and send us to the login page.
        startTransition(() => {
          void navigate('/')
          setUser(null)
        })
      },
    }),
    [user, loading, refresh, navigate],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth(): Auth {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
