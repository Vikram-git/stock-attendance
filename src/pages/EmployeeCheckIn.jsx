import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { format } from 'date-fns'
import { Camera, Keyboard, Loader2, MapPin, ShieldCheck, CheckCircle2 } from 'lucide-react'
import {
  fetchCheckinStatus,
  getCurrentPosition,
  verifyCheckin,
} from '../services/checkinService'

export default function EmployeeCheckIn() {
  const [mode, setMode] = useState('scan') // scan | manual
  const [code, setCode] = useState('')
  const [status, setStatus] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [scanning, setScanning] = useState(false)
  const scannerRef = useRef(null)
  const html5Ref = useRef(null)

  async function loadStatus() {
    try {
      const data = await fetchCheckinStatus()
      setStatus(data)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadStatus()
  }, [])

  useEffect(() => {
    return () => {
      stopScanner()
    }
  }, [])

  async function stopScanner() {
    try {
      if (html5Ref.current) {
        const running = html5Ref.current.isScanning
        if (running) await html5Ref.current.stop()
        await html5Ref.current.clear()
        html5Ref.current = null
      }
    } catch {
      // ignore cleanup errors
    }
    setScanning(false)
  }

  async function startScanner() {
    setError('')
    setMessage('')
    await stopScanner()
    setScanning(true)
    try {
      const scanner = new Html5Qrcode('qr-reader')
      html5Ref.current = scanner
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 8, qrbox: { width: 240, height: 240 } },
        async (decoded) => {
          let extracted = decoded
          try {
            const parsed = JSON.parse(decoded)
            if (parsed?.code) extracted = parsed.code
          } catch {
            // plain code string
          }
          setCode(String(extracted).toUpperCase())
          await stopScanner()
          await submitCheckIn(String(extracted).toUpperCase())
        },
        () => {}
      )
    } catch (err) {
      setScanning(false)
      setError(err.message || 'Unable to open camera. Use manual code entry.')
      setMode('manual')
    }
  }

  async function submitCheckIn(overrideCode) {
    const finalCode = String(overrideCode || code || '').trim().toUpperCase()
    if (!finalCode) {
      setError('Enter or scan the bakery QR code.')
      return
    }
    if (submitting) return
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      let location = {}
      if (status?.require_geofence) {
        location = await getCurrentPosition()
      } else {
        // Best-effort location even if not required (helps audits)
        try {
          location = await getCurrentPosition({ timeout: 8000 })
        } catch {
          location = {}
        }
      }

      const result = await verifyCheckin({
        code: finalCode,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
      })

      if (result.isNew) {
        setMessage(`Checked in at ${format(new Date(result.attendance.check_in_time), 'hh:mm:ss a')}`)
      } else {
        setMessage(result.message)
      }
      await loadStatus()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const alreadyIn = status?.checkedIn

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      <div className="rounded-2xl bg-[#14110F] text-[#FFFCFA] p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C6A15B]">
          Bakery presence required
        </p>
        <h2 className="font-display text-2xl font-bold mt-2">Secure Check-In</h2>
        <p className="text-sm text-[#C9C2B8] mt-2">
          Attendance is marked only after scanning the live bakery QR
          {status?.require_geofence ? ' while you are near the bakery.' : '.'}
        </p>
      </div>

      {alreadyIn ? (
        <div className="surface-card p-5 flex items-start gap-3">
          <CheckCircle2 className="text-[#4F7A5A] shrink-0" />
          <div>
            <p className="font-semibold text-[#14110F]">Already checked in today</p>
            <p className="text-sm text-[#6F6860] mt-1">
              {status?.attendance?.check_in_time
                ? `First check-in: ${format(new Date(status.attendance.check_in_time), 'hh:mm:ss a')}`
                : 'Your presence for today is locked.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="surface-card p-5 space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { setMode('scan'); startScanner() }}
              className={`flex-1 btn-ghost text-xs ${mode === 'scan' ? '!bg-[#14110F] !text-white !border-[#14110F]' : ''}`}
            >
              <Camera size={14} /> Scan QR
            </button>
            <button
              type="button"
              onClick={async () => { await stopScanner(); setMode('manual') }}
              className={`flex-1 btn-ghost text-xs ${mode === 'manual' ? '!bg-[#14110F] !text-white !border-[#14110F]' : ''}`}
            >
              <Keyboard size={14} /> Enter code
            </button>
          </div>

          {mode === 'scan' && (
            <div>
              <div id="qr-reader" ref={scannerRef} className="overflow-hidden rounded-2xl bg-black/5 min-h-[240px]" />
              {!scanning && (
                <button type="button" onClick={startScanner} className="btn-primary w-full mt-3">
                  <Camera size={16} /> Start camera
                </button>
              )}
            </div>
          )}

          {mode === 'manual' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                submitCheckIn()
              }}
              className="space-y-3"
            >
              <label className="block space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F6860]">
                  Bakery code
                </span>
                <input
                  className="w-full rounded-xl border border-[#D9D2C8] px-3 py-3 text-center text-2xl font-bold tracking-[0.25em] uppercase"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="ABC123"
                  maxLength={8}
                  required
                />
              </label>
              <button type="submit" disabled={submitting} className="btn-primary w-full disabled:opacity-60">
                {submitting ? <Loader2 className="animate-spin" size={18} /> : 'Verify & Check In'}
              </button>
            </form>
          )}

          {status?.require_geofence && (
            <p className="text-xs text-[#6F6860] flex items-center gap-1.5">
              <MapPin size={14} /> Location access is required for bakery geofence.
            </p>
          )}
        </div>
      )}

      {message && (
        <div className="rounded-xl bg-emerald-50 text-emerald-800 text-sm px-3 py-2">{message}</div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>
      )}

      <div className="surface-card p-4 text-xs text-[#6F6860] space-y-1">
        <p className="font-semibold text-[#14110F] flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-[#4F7A5A]" /> Anti-cheat rules
        </p>
        <p>• Logging in from home does not mark you present.</p>
        <p>• Only the live bakery QR (or its short code) works.</p>
        <p>• Expired/old screenshots are rejected automatically.</p>
      </div>
    </div>
  )
}
