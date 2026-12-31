import { useEffect, useState, type ReactNode } from 'react'
import { api } from '@/lib/api'
import { AuthContext, type User } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<User>('/api/user')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  async function login(email: string, password: string, remember: boolean) {
    await api('/sanctum/csrf-cookie')
    setUser(await api<User>('/api/login', 'POST', { email, password, remember }))
  }

  async function logout() {
    await api('/api/logout', 'POST')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
