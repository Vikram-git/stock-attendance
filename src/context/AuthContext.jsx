import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../services/supabase'
import { api } from '../services/api'
import { checkIn } from '../services/attendanceService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [checkInInfo, setCheckInInfo] = useState(null)

  async function loadProfile() {
    try {
      const data = await api('/api/auth/me')
      setProfile(data.profile)
      return data.profile
    } catch (err) {
      // Fallback: read profile via Supabase RLS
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

  async function maybeRecordAttendance(p) {
    if (!p || p.role !== 'employee' || p.account_status !== 'active') return
    try {
      const result = await checkIn()
      setCheckInInfo(result)
    } catch (err) {
      console.error('Auto check-in failed:', err)
      setCheckInInfo({ isNew: false, message: err.message, error: true })
    }
  }

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      if (!mounted) return
      setSession(s)
      if (s) {
        const p = await loadProfile()
        await maybeRecordAttendance(p)
      }
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, s) => {
      setSession(s)
      if (s) {
        const p = await loadProfile()
        if (event === 'SIGNED_IN') {
          await maybeRecordAttendance(p)
        }
      } else {
        setProfile(null)
        setCheckInInfo(null)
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
    await maybeRecordAttendance(p)
    return { session: data.session, profile: p }
  }

  async function logout() {
    await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
    setCheckInInfo(null)
  }

  const value = {
    session,
    profile,
    loading,
    checkInInfo,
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
