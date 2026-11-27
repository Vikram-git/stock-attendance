import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, Eye, EyeOff, UserRound, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BAKERY_NAME, API_URL } from '../services/supabase'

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
    <div className="min-h-screen min-h-[100dvh] grid lg:grid-cols-2 bg-[#14110F]">
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden p-12 text-[#FFFCFA]">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(160deg, rgba(20,17,15,0.35), rgba(20,17,15,0.85)), url(https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1600&q=80)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14110F] via-transparent to-[#14110F]/40" />
        <div className="relative z-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#C6A15B]">
            Bakery operations
          </p>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-lg"
        >
          <h1 className="font-display text-6xl font-bold leading-[0.95] mb-5">
            {BAKERY_NAME}
          </h1>
          <p className="text-lg text-[#D9D2C8] leading-relaxed max-w-md">
            Inventory, attendance, and atelier workflows — designed for teams who bake every day.
          </p>
        </motion.div>
        <p className="relative z-10 text-xs text-[#A39A8F]">Stock · Staff · Service</p>
      </div>

      <div className="bakery-bg flex items-center justify-center p-4 sm:p-10 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden mb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C6A15B]">
              Welcome
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14110F] mt-2">{BAKERY_NAME}</h1>
          </div>

          <div className="surface-card p-5 sm:p-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14110F]">Sign in</h2>
            <p className="text-sm text-[#6F6860] mt-2 mb-6">
              Use your bakery account. Staff accounts are created by managers only.
            </p>

            {error && (
              <div className="mb-4 rounded-xl bg-[#A63D40]/10 text-[#A63D40] text-sm px-3 py-2">{error}</div>
            )}
            {bootMsg && (
              <div className="mb-4 rounded-xl bg-[#4F7A5A]/10 text-[#4F7A5A] text-sm px-3 py-2">{bootMsg}</div>
            )}

            {needsBootstrap ? (
              <form onSubmit={handleBootstrap} className="space-y-4">
                <p className="text-sm text-[#A63D40] font-medium">Create the first manager account.</p>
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
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6F6860]">Email</span>
                  <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@bakery.com" required />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6F6860]">Password</span>
                  <div className="relative">
                    <input className="field pr-10" type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
                    <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6F6860]" onClick={() => setShowPw((v) => !v)}>
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>
                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading ? <Loader2 className="animate-spin" size={18} /> : 'Continue'}
                </button>

                <div className="pt-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6F6860] mb-2 text-center">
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
      </div>

      <style>{`
        .field {
          width: 100%;
          border-radius: 0.9rem;
          border: 1px solid #D9D2C8;
          padding: 0.75rem 0.95rem;
          font-size: 0.9rem;
          outline: none;
          background: #FFFCFA;
          color: #14110F;
        }
        .field:focus {
          border-color: #C6A15B;
          box-shadow: 0 0 0 3px rgba(198,161,91,0.2);
        }
      `}</style>
    </div>
  )
}
