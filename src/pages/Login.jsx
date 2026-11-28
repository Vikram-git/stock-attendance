import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, Eye, EyeOff, UserRound, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BAKERY_NAME, API_URL } from '../services/supabase'
import BrandLogo from '../components/BrandLogo'
import DripScene from '../components/DripScene'

const DEMO_ACCOUNTS = {
  manager: {
    email: 'manager@sweetcrumb.com',
    password: 'Manager@123',
  },
  employee: {
    email: 'employee@sweetcrumb.com',
    password: 'Employee@123',
  },
  employee2: {
    email: 'employee2@sweetcrumb.com',
    password: 'Employee2@123',
  },
}

export default function Login() {
  const { login, session, profile, loading: authLoading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [needsBootstrap, setNeedsBootstrap] = useState(false)
  const [bootstrap, setBootstrap] = useState({ full_name: '', email: '', password: '' })
  const [bootMsg, setBootMsg] = useState('')

  function fillDemo(role) {
    const account = DEMO_ACCOUNTS[role]
    if (!account) return
    setEmail(account.email)
    setPassword(account.password)
    setError('')
  }

  useEffect(() => {
    fetch(`${API_URL}/api/auth/bootstrap-status`)
      .then((r) => r.json())
      .then((d) => setNeedsBootstrap(Boolean(d.needsBootstrap)))
      .catch(() => {})
  }, [])

  if (!authLoading && session && profile) {
    return (
      <Navigate
        to={profile.role === 'manager' ? '/dashboard' : '/my-attendance'}
        replace
      />
    )
  }

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email.trim(), password)
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  async function handleBootstrap(e) {
    e.preventDefault()
    setBootMsg('')
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/auth/bootstrap-manager`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bootstrap),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setBootMsg(data.message)
      setNeedsBootstrap(false)
      setEmail(bootstrap.email)
      setPassword(bootstrap.password)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-hero">
      <DripScene />

      <motion.div
        initial={{ opacity: 0, y: 18, rotateX: 6 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.35 }}
        className="relative z-10 w-full max-w-md px-4 py-10"
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo
            variant="round"
            imgClassName="h-16 w-16 object-contain brand-float mb-3"
          />
          <BrandLogo
            variant="wordmark"
            tone="black"
            animate={false}
            imgClassName="h-12 sm:h-14 w-auto max-w-[280px] object-contain"
          />
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f497ba]">
            Stock & Attendance
          </p>
        </div>

        <div className="login-glass rounded-[1.5rem] p-5 sm:p-8">
          <h2 className="font-display text-2xl sm:text-3xl text-[#111111]">Sign in</h2>
          <p className="text-sm text-[#7b666b] mt-2 mb-6">
            Use your {BAKERY_NAME} account. Staff accounts are created by managers only.
          </p>

          {error && (
            <div className="mb-4 rounded-xl bg-[#111111]/8 text-[#111111] text-sm px-3 py-2">{error}</div>
          )}
          {bootMsg && (
            <div className="mb-4 rounded-xl bg-[#f497ba]/15 text-[#111111] text-sm px-3 py-2">{bootMsg}</div>
          )}

          {needsBootstrap ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <p className="text-sm text-[#f497ba] font-medium">Create the first manager account.</p>
              <input className="field" placeholder="Full name" value={bootstrap.full_name} onChange={(e) => setBootstrap({ ...bootstrap, full_name: e.target.value })} required />
              <input className="field" type="email" placeholder="Email" value={bootstrap.email} onChange={(e) => setBootstrap({ ...bootstrap, email: e.target.value })} required />
              <input className="field" type="password" placeholder="Password (min 6)" value={bootstrap.password} onChange={(e) => setBootstrap({ ...bootstrap, password: e.target.value })} minLength={6} required />
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? <Loader2 className="animate-spin" /> : 'Create Manager'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7b666b]">Email</span>
                <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@bakery.com" required />
              </label>
              <label className="block space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7b666b]">Password</span>
                <div className="relative">
                  <input className="field pr-10" type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
                  <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7b666b]" onClick={() => setShowPw((v) => !v)}>
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? <Loader2 className="animate-spin" size={18} /> : 'Continue'}
              </button>

              <div className="pt-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7b666b] mb-2 text-center">
                  Demo fill
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button type="button" onClick={() => fillDemo('manager')} className="btn-ghost text-xs">
                    <Shield size={14} /> Manager
                  </button>
                  <button type="button" onClick={() => fillDemo('employee')} className="btn-ghost text-xs">
                    <UserRound size={14} /> Emp 1
                  </button>
                  <button type="button" onClick={() => fillDemo('employee2')} className="btn-ghost text-xs">
                    <UserRound size={14} /> Emp 2
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </motion.div>

      <style>{`
        .field {
          width: 100%;
          border-radius: 0.9rem;
          border: 1px solid #f0d5dc;
          padding: 0.75rem 0.95rem;
          font-size: 0.9rem;
          outline: none;
          background: rgba(255,252,247,0.95);
          color: #111111;
        }
        .field:focus {
          border-color: #f497ba;
          box-shadow: 0 0 0 3px rgba(244,151,186,0.25);
        }
      `}</style>
    </div>
  )
}
