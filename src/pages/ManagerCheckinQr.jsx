import { useCallback, useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { RefreshCw, ShieldCheck, Loader2 } from 'lucide-react'
import { fetchCurrentQr, rotateQr } from '../services/checkinService'
import { BAKERY_NAME } from '../services/supabase'

export default function ManagerCheckinQr() {
  const [token, setToken] = useState(null)
  const [rotateSeconds, setRotateSeconds] = useState(45)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const rotatingRef = useRef(false)

  const load = useCallback(async (force = false) => {
    if (rotatingRef.current) return
    rotatingRef.current = true
    try {
      setError('')
      const data = force ? await rotateQr() : await fetchCurrentQr()
      setToken(data.token)
      if (data.rotate_seconds) setRotateSeconds(data.rotate_seconds)
      const left = Math.max(
        0,
        Math.floor((new Date(data.token.expires_at).getTime() - Date.now()) / 1000)
      )
      setSecondsLeft(left)
    } catch (err) {
      setError(err.message)
    } finally {
      rotatingRef.current = false
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(false)
  }, [load])

  useEffect(() => {
    if (!token) return undefined
    const tick = setInterval(() => {
      const left = Math.max(
        0,
        Math.floor((new Date(token.expires_at).getTime() - Date.now()) / 1000)
      )
      setSecondsLeft(left)
      if (left <= 0) load(true)
    }, 1000)
    return () => clearInterval(tick)
  }, [token, load])

  // Encode plain code so phone scanners and our app both work reliably
  const qrPayload = token?.code || ''

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="rounded-2xl sm:rounded-[1.75rem] bg-[#14110F] text-[#FFFCFA] p-5 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C6A15B]">
          Anti-cheat check-in
        </p>
        <h2 className="font-display text-2xl sm:text-4xl font-bold mt-2">Bakery QR Gate</h2>
        <p className="mt-2 text-sm text-[#C9C2B8] max-w-xl">
          Display this screen on a bakery tablet/TV. Employees must scan this rotating code on-site.
          Login alone will not mark attendance.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>
      )}

      <div className="surface-card p-5 sm:p-8 flex flex-col items-center text-center">
        {loading && !token ? (
          <Loader2 className="animate-spin text-[#14110F]" size={28} />
        ) : (
          <>
            <div className="rounded-3xl bg-white p-4 sm:p-6 border border-[#D9D2C8] shadow-sm">
              {token && (
                <QRCodeSVG
                  value={qrPayload}
                  size={Math.min(280, typeof window !== 'undefined' ? window.innerWidth - 96 : 280)}
                  level="M"
                  includeMargin
                />
              )}
            </div>
            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#6F6860]">
              Live code
            </p>
            <p className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-[0.2em] text-[#14110F]">
              {token?.code || '------'}
            </p>
            <p className="mt-3 text-sm text-[#6F6860]">
              Refreshes in <strong className="text-[#14110F]">{secondsLeft}s</strong>
              <span className="mx-2">·</span>
              Cycle every {rotateSeconds}s
            </p>
            <button
              type="button"
              onClick={() => load(true)}
              className="btn-primary mt-5"
            >
              <RefreshCw size={16} /> Refresh now
            </button>
          </>
        )}
      </div>

      <div className="surface-card p-5 text-sm text-[#6F6860] space-y-2">
        <p className="flex items-start gap-2 text-[#14110F] font-semibold">
          <ShieldCheck size={18} className="text-[#4F7A5A] mt-0.5" /> How this stops cheating
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Code expires quickly — screenshots become useless within seconds.</li>
          <li>Employees cannot mark present by only logging in from home.</li>
          <li>Optional geofence (Settings) requires GPS near the bakery as a second lock.</li>
        </ul>
      </div>
    </div>
  )
}
