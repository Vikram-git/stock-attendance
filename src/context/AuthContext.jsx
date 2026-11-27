import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../services/supabase'
import { api } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  async function loadProfile() {
    try {
      const data = await api('/api/auth/me')
      setProfile(data.profile)
      return data.profile
    } catch (err) {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setProfile(null)
        return null
      }
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setProfile(data)
      return data
    }
  }

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      if (!mounted) return
      setSession(s)
      if (s) await loadProfile()
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, s) => {
      setSession(s)
      if (s) {
        await loadProfile()
      } else {
        setProfile(null)
      }
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  async function login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    setSession(data.session)
    const p = await loadProfile()
    if (p?.account_status !== 'active') {
      await supabase.auth.signOut()
      throw new Error('Your account is inactive. Contact your manager.')
    }
    // Attendance is NOT recorded on login — employees must use bakery QR check-in.
    return { session: data.session, profile: p }
  }

  async function logout() {
    await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
  }

  const value = {
    session,
    profile,
    loading,
    login,
    logout,
    refreshProfile: loadProfile,
    isManager: profile?.role === 'manager',
    isEmployee: profile?.role === 'employee',
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
