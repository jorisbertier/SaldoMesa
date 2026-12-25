import { onAuthStateChanged, type User } from 'firebase/auth'
import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { auth } from '@/lib/firebase'

interface AuthState {
  user: User | null
  isLoading: boolean
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, isLoading: true })

  useEffect(() => onAuthStateChanged(auth, (user) => setState({ user, isLoading: false })), [])

  return <AuthContext value={state}>{children}</AuthContext>
}

export function useAuth() {
  const state = use(AuthContext)
  if (!state) throw new Error('useAuth must be used inside AuthProvider')
  return state
}

/** The signed-in user. Only valid below the protected routes. */
export function useUser() {
  const { user } = useAuth()
  if (!user) throw new Error('useUser requires a signed-in user')
  return user
}
