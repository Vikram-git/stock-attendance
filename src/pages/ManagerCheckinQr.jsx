import { useCallback, useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { RefreshCw, ShieldCheck, Loader2, LogIn, LogOut } from 'lucide-react'
import { fetchCurrentQr, rotateQr } from '../services/checkinService'

function GateQrCard({ title, subtitle, icon: Icon, accent, token, size }) {
  return (
    <div className="rounded-3xl border border-[#D9D2C8] bg-[#FFFCFA] p-4 sm:p-6 flex flex-col items-center text-center">
      <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${accent}`}>
        <Icon size={14} /> {title}
      </div>
      <p className="mt-2 text-sm text-[#6F6860]">{subtitle}</p>
      <div className="mt-4 rounded-3xl bg-white p-3 sm:p-4 border border-[#E8E0D6] shadow-sm">
        {token ? (
          <QRCodeSVG value={token.code} size={size} level="M" includeMargin />
        ) : (
          <div className="h-[180px] w-[180px] flex items-center justify-center text-[#6F6860]">—</div>
        )}
      </div>
      <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-[#6F6860]">Live code</p>
      <p className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-[0.2em] text-[#14110F]">
        {token?.code || '------'}
      </p>
    </div>
  )
}

export default function ManagerCheckinQr() {
  const [checkin, setCheckin] = useState(null)
  const [checkout, setCheckout] = useState(null)
  const [rotateSeconds, setRotateSeconds] = useState(45)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const rotatingRef = useRef(false)

  const applyTokens = useCallback((data) => {
    const inToken = data.checkin || data.token
    const outToken = data.checkout
    setCheckin(inToken)
    setCheckout(outToken)
    if (data.rotate_seconds) setRotateSeconds(data.rotate_seconds)
    const expiryCandidates = [inToken?.expires_at, outToken?.expires_at].filter(Boolean)
    const soonest = expiryCandidates.length
      ? Math.min(...expiryCandidates.map((t) => new Date(t).getTime()))
      : Date.now()
    setSecondsLeft(Math.max(0, Math.floor((soonest - Date.now()) / 1000)))
  }, [])

  const load = useCallback(async (force = false) => {
    if (rotatingRef.current) return
    rotatingRef.current = true
    try {
      setError('')
      const data = force ? await rotateQr() : await fetchCurrentQr()
      applyTokens(data)
    } catch (err) {
      setError(err.message)
    } finally {
      rotatingRef.current = false
      setLoading(false)
    }
  }, [applyTokens])

  useEffect(() => {
    load(false)
  }, [load])

  useEffect(() => {
    if (!checkin && !checkout) return undefined
    const tick = setInterval(() => {
      const expiryCandidates = [checkin?.expires_at, checkout?.expires_at].filter(Boolean)
      const soonest = expiryCandidates.length
        ? Math.min(...expiryCandidates.map((t) => new Date(t).getTime()))
        : Date.now()
      const left = Math.max(0, Math.floor((soonest - Date.now()) / 1000))
      setSecondsLeft(left)
      if (left <= 0) load(true)
    }, 1000)
    return () => clearInterval(tick)
  }, [checkin, checkout, load])

  const qrSize = Math.min(220, typeof window !== 'undefined' ? Math.floor((window.innerWidth - 96) / 2) : 220)

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="rounded-2xl sm:rounded-[1.75rem] bg-[#14110F] text-[#FFFCFA] p-5 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C6A15B]">
          Anti-cheat gate
        </p>
        <h2 className="font-display text-2xl sm:text-4xl font-bold mt-2">Bakery QR Gate</h2>
        <p className="mt-2 text-sm text-[#C9C2B8] max-w-2xl">
          Show both codes on a bakery tablet/TV. Employees scan <strong>Check-In</strong> when they arrive
          and <strong>Check-Out</strong> when they leave. Both times are saved on attendance.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>
      )}

      <div className="surface-card p-4 sm:p-6">
        {loading && !checkin ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-[#14110F]" size={28} />
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <GateQrCard
                title="Check-In"
                subtitle="Scan to mark present + check-in time"
                icon={LogIn}
                accent="bg-emerald-100 text-emerald-800"
                token={checkin}
                size={qrSize}
              />
              <GateQrCard
                title="Check-Out"
                subtitle="Scan to save check-out time"
                icon={LogOut}
                accent="bg-amber-100 text-amber-900"
                token={checkout}
                size={qrSize}
              />
            </div>

            <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3 text-sm text-[#6F6860]">
              <p>
                Refreshes in <strong className="text-[#14110F]">{secondsLeft}s</strong>
                <span className="mx-2">·</span>
                Cycle every {rotateSeconds}s
              </p>
              <button type="button" onClick={() => load(true)} className="btn-primary">
                <RefreshCw size={16} /> Refresh both
              </button>
            </div>
          </>
        )}
      </div>

      <div className="surface-card p-5 text-sm text-[#6F6860] space-y-2">
        <p className="flex items-start gap-2 text-[#14110F] font-semibold">
          <ShieldCheck size={18} className="text-[#4F7A5A] mt-0.5" /> How staff should use this
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Morning/arrival → scan the green <strong>Check-In</strong> QR.</li>
          <li>Leaving for the day → scan the amber <strong>Check-Out</strong> QR.</li>
          <li>Codes rotate together so screenshots expire quickly.</li>
        </ul>
      </div>
    </div>
  )
}
