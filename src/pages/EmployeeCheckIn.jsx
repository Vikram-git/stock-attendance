import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { format } from 'date-fns'
import { Camera, Keyboard, Loader2, MapPin, ShieldCheck, CheckCircle2, LogIn, LogOut } from 'lucide-react'
import {
  fetchCheckinStatus,
  getCurrentPosition,
  verifyCheckin,
} from '../services/checkinService'

function extractCode(decoded) {
  const raw = String(decoded || '').trim()
  if (!raw) return ''
  try {
    const parsed = JSON.parse(raw)
    if (parsed?.code) return String(parsed.code).trim().toUpperCase()
  } catch {
    // plain code
  }
  const match = raw.toUpperCase().match(/[A-Z0-9]{4,8}/)
  return (match ? match[0] : raw).toUpperCase()
}

export default function EmployeeCheckIn() {
  const [mode, setMode] = useState('scan') // scan | manual
  const [code, setCode] = useState('')
  const [status, setStatus] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [scanning, setScanning] = useState(false)
  const html5Ref = useRef(null)
  const submittingRef = useRef(false)
  const readerId = 'qr-reader'

  const checkedIn = Boolean(status?.checkedIn)
  const checkedOut = Boolean(status?.checkedOut)
  const needsAction = !checkedIn || (checkedIn && !checkedOut)
  const nextAction = !checkedIn ? 'checkin' : 'checkout'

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

  useEffect(() => {
    if (mode === 'scan' && status && needsAction) {
      const t = setTimeout(() => startScanner(), 250)
      return () => clearTimeout(t)
    }
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, status?.checkedIn, status?.checkedOut])

  async function stopScanner() {
    try {
      if (html5Ref.current) {
        const scanner = html5Ref.current
        html5Ref.current = null
        if (scanner.isScanning) await scanner.stop()
        await scanner.clear()
      }
    } catch {
      // ignore
    }
    setScanning(false)
  }

  async function startScanner() {
    setError('')
    await stopScanner()
    const el = document.getElementById(readerId)
    if (!el) return

    setScanning(true)
    try {
      const scanner = new Html5Qrcode(readerId)
      html5Ref.current = scanner
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1 },
        async (decoded) => {
          if (submittingRef.current) return
          const extracted = extractCode(decoded)
          if (!extracted) return
          setCode(extracted)
          await stopScanner()
          await submitCheck(extracted)
        },
        () => {}
      )
    } catch (err) {
      setScanning(false)
      const msg = String(err?.message || err || '')
      if (/NotAllowedError|Permission|denied/i.test(msg)) {
        setError('Camera permission denied. Allow camera access, or enter the live code manually.')
      } else if (/NotFoundError|Requested device not found/i.test(msg)) {
        setError('No camera found on this device. Enter the live bakery code instead.')
      } else {
        setError(msg || 'Unable to open camera. Use manual code entry.')
      }
      setMode('manual')
    }
  }

  async function submitCheck(overrideCode) {
    const finalCode = extractCode(overrideCode || code)
    if (!finalCode) {
      setError('Enter or scan the bakery QR code.')
      return
    }
    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      let location = {}
      if (status?.require_geofence) {
        location = await getCurrentPosition()
      } else {
        try {
          location = await getCurrentPosition({ timeout: 5000 })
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

      if (result.action === 'checkout') {
        if (result.isNew) {
          setMessage(`Checked out at ${format(new Date(result.attendance.check_out_time), 'hh:mm:ss a')}`)
        } else {
          setMessage(result.message)
        }
      } else if (result.isNew) {
        setMessage(`Checked in at ${format(new Date(result.attendance.check_in_time), 'hh:mm:ss a')}`)
      } else {
        setMessage(result.message)
      }
      await loadStatus()
    } catch (err) {
      setError(err.message)
      if (mode === 'scan') setTimeout(() => startScanner(), 600)
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      <div className="rounded-2xl bg-white text-[#4a90b0] border border-[#eee] p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f497ba]">
          Bakery presence required
        </p>
        <h2 className="font-display text-2xl font-bold mt-2">Secure Check-In / Out</h2>
        <p className="text-sm text-[#6b6b6b] mt-2">
          Scan the bakery <strong>Check-In</strong> QR when you arrive and the <strong>Check-Out</strong> QR when you leave.
          {status?.require_geofence ? ' You must be near the bakery.' : ''}
        </p>
      </div>

      {(checkedIn || checkedOut) && (
        <div className="surface-card p-5 space-y-3">
          {checkedIn && (
            <div className="flex items-start gap-3">
              <CheckCircle2 className="text-[#4a90b0] shrink-0" />
              <div>
                <p className="font-semibold text-[#4a90b0] flex items-center gap-1.5">
                  <LogIn size={14} /> Checked in
                </p>
                <p className="text-sm text-[#525252] mt-1">
                  {status?.attendance?.check_in_time
                    ? format(new Date(status.attendance.check_in_time), 'hh:mm:ss a')
                    : 'Present'}
                </p>
              </div>
            </div>
          )}
          {checkedOut ? (
            <div className="flex items-start gap-3">
              <CheckCircle2 className="text-[#4a90b0] shrink-0" />
              <div>
                <p className="font-semibold text-[#4a90b0] flex items-center gap-1.5">
                  <LogOut size={14} /> Checked out
                </p>
                <p className="text-sm text-[#525252] mt-1">
                  {format(new Date(status.attendance.check_out_time), 'hh:mm:ss a')}
                </p>
              </div>
            </div>
          ) : checkedIn ? (
            <p className="text-sm text-[#525252]">
              Next: scan the amber <strong>Check-Out</strong> QR before you leave.
            </p>
          ) : null}
        </div>
      )}

      {needsAction && (
        <div className="surface-card p-5 space-y-4">
          <div className={`rounded-xl px-3 py-2 text-sm font-medium ${
            nextAction === 'checkin' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'
          }`}>
            {nextAction === 'checkin'
              ? 'Scan the green Check-In QR (or enter its live code).'
              : 'Scan the amber Check-Out QR (or enter its live code).'}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('scan')}
              className={`flex-1 btn-ghost text-xs ${mode === 'scan' ? '!bg-white !text-white !border-[#4a90b0]' : ''}`}
            >
              <Camera size={14} /> Scan QR
            </button>
            <button
              type="button"
              onClick={async () => { await stopScanner(); setMode('manual') }}
              className={`flex-1 btn-ghost text-xs ${mode === 'manual' ? '!bg-white !text-white !border-[#4a90b0]' : ''}`}
            >
              <Keyboard size={14} /> Enter code
            </button>
          </div>

          {mode === 'scan' && (
            <div>
              <div id={readerId} className="overflow-hidden rounded-2xl bg-black/5 min-h-[240px]" />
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
                submitCheck()
              }}
              className="space-y-3"
            >
              <label className="block space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#525252]">
                  {nextAction === 'checkin' ? 'Check-In code' : 'Check-Out code'}
                </span>
                <input
                  className="w-full rounded-xl border border-[#d4eaf5] px-3 py-3 text-center text-2xl font-bold tracking-[0.25em] uppercase"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="ABC123"
                  maxLength={8}
                  autoComplete="off"
                  required
                />
              </label>
              <button type="submit" disabled={submitting} className="btn-primary w-full disabled:opacity-60">
                {submitting ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : nextAction === 'checkin' ? (
                  'Verify & Check In'
                ) : (
                  'Verify & Check Out'
                )}
              </button>
            </form>
          )}

          {status?.require_geofence && (
            <p className="text-xs text-[#525252] flex items-center gap-1.5">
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

      <div className="surface-card p-4 text-xs text-[#525252] space-y-1">
        <p className="font-semibold text-[#4a90b0] flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-[#4a90b0]" /> Anti-cheat rules
        </p>
        <p>• Login alone does not mark you present.</p>
        <p>• Use Check-In QR on arrival and Check-Out QR when leaving.</p>
        <p>• Expired/old screenshots are rejected automatically.</p>
      </div>
    </div>
  )
}
