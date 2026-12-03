import { useCallback, useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { RefreshCw, ShieldCheck, Loader2, LogIn, LogOut } from 'lucide-react'
import { fetchCurrentQr, rotateQr } from '../services/checkinService'

export default function ManagerCheckinQr() {
  const [mode, setMode] = useState('checkin') // checkin | checkout
  const [checkin, setCheckin] = useState(null)
  const [checkout, setCheckout] = useState(null)
  const [rotateSeconds, setRotateSeconds] = useState(45)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const rotatingRef = useRef(false)

  const activeToken = mode === 'checkout' ? checkout : checkin

  const applyTokens = useCallback((data, selectedMode = mode) => {
    const inToken = data.checkin || data.token
    const outToken = data.checkout
    setCheckin(inToken)
    setCheckout(outToken)
    if (data.rotate_seconds) setRotateSeconds(data.rotate_seconds)
    const active = selectedMode === 'checkout' ? outToken : inToken
    setSecondsLeft(
      active?.expires_at
        ? Math.max(0, Math.floor((new Date(active.expires_at).getTime() - Date.now()) / 1000))
        : 0
    )
  }, [mode])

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
    if (!activeToken?.expires_at) return undefined
    const tick = setInterval(() => {
      const left = Math.max(
        0,
        Math.floor((new Date(activeToken.expires_at).getTime() - Date.now()) / 1000)
      )
      setSecondsLeft(left)
      if (left <= 0) load(true)
    }, 1000)
    return () => clearInterval(tick)
  }, [activeToken, load])

  useEffect(() => {
    if (!activeToken?.expires_at) return
    setSecondsLeft(
      Math.max(0, Math.floor((new Date(activeToken.expires_at).getTime() - Date.now()) / 1000))
    )
  }, [mode, activeToken?.expires_at])

  const qrSize = Math.min(280, typeof window !== 'undefined' ? window.innerWidth - 96 : 280)
  const isCheckIn = mode === 'checkin'

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="rounded-2xl sm:rounded-[1.75rem] bg-white text-[#4a90b0] border border-[#eee] p-5 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f497ba]">
          Anti-cheat gate
        </p>
        <h2 className="font-display text-2xl sm:text-4xl font-bold mt-2">Bakery QR Gate</h2>
        <p className="mt-2 text-sm text-[#6b6b6b] max-w-xl">
          Choose Check-In or Check-Out, then display that live QR on the bakery tablet/TV.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>
      )}

      <div className="surface-card p-4 sm:p-8">
        <div className="grid grid-cols-2 gap-2 mb-6">
          <button
            type="button"
            onClick={() => setMode('checkin')}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold border transition ${
              isCheckIn
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-[#4a90b0] border-[#d4eaf5]'
            }`}
          >
            <LogIn size={16} /> Check-In
          </button>
          <button
            type="button"
            onClick={() => setMode('checkout')}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold border transition ${
              !isCheckIn
                ? 'bg-amber-700 text-white border-amber-700'
                : 'bg-white text-[#4a90b0] border-[#d4eaf5]'
            }`}
          >
            <LogOut size={16} /> Check-Out
          </button>
        </div>

        {loading && !activeToken ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-[#4a90b0]" size={28} />
          </div>
        ) : (
          <div className="flex flex-col items-center text-center">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${
                isCheckIn ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
              }`}
            >
              {isCheckIn ? <LogIn size={14} /> : <LogOut size={14} />}
              {isCheckIn ? 'Check-In QR' : 'Check-Out QR'}
            </div>
            <p className="mt-2 text-sm text-[#525252]">
              {isCheckIn
                ? 'Employees scan this to mark present and save check-in time.'
                : 'Employees scan this to save check-out time (after check-in).'}
            </p>

            <div className="mt-5 rounded-3xl bg-white p-4 sm:p-6 border border-[#d4eaf5] shadow-sm">
              {activeToken ? (
                <QRCodeSVG value={activeToken.code} size={qrSize} level="M" includeMargin />
              ) : (
                <div className="h-[220px] w-[220px] flex items-center justify-center text-[#525252]">—</div>
              )}
            </div>

            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#525252]">
              Live code
            </p>
            <p className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-[0.2em] text-[#4a90b0]">
              {activeToken?.code || '------'}
            </p>
            <p className="mt-3 text-sm text-[#525252]">
              Refreshes in <strong className="text-[#4a90b0]">{secondsLeft}s</strong>
              <span className="mx-2">·</span>
              Cycle every {rotateSeconds}s
            </p>
            <button type="button" onClick={() => load(true)} className="btn-primary mt-5">
              <RefreshCw size={16} /> Refresh now
            </button>
          </div>
        )}
      </div>

      <div className="surface-card p-5 text-sm text-[#525252] space-y-2">
        <p className="flex items-start gap-2 text-[#4a90b0] font-semibold">
          <ShieldCheck size={18} className="text-[#4a90b0] mt-0.5" /> How to use
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Select <strong>Check-In</strong> in the morning / arrival period.</li>
          <li>Switch to <strong>Check-Out</strong> when staff are leaving.</li>
          <li>Only one QR is shown at a time so the wrong code isn’t scanned by mistake.</li>
        </ul>
      </div>
    </div>
  )
}
