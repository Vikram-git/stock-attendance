import { Router } from 'express'
import { requireAuth, requireManager } from '../middleware/auth.js'
import { recordCheckIn, recordCheckOut } from '../services/attendanceService.js'
import { sendAttendanceNotification } from '../services/emailService.js'
import {
  ensureGateTokens,
  getAppSettings,
  rotateGateTokens,
  serializeToken,
  validateGeofence,
  validateToken,
} from '../services/checkinService.js'

const router = Router()

function clientIp(req) {
  const xf = req.headers['x-forwarded-for']
  if (typeof xf === 'string' && xf.length) return xf.split(',')[0].trim()
  return req.socket?.remoteAddress || null
}

function rpcErrorMessage(err) {
  const msg = err?.message || String(err)
  return msg.replace(/^.*ERROR:\s*/i, '').split('\n')[0]
}

/** Manager: get current active check-in + check-out QR tokens */
router.get('/qr/current', requireAuth, requireManager, async (req, res) => {
  try {
    const settings = await getAppSettings(req.db)
    const rotateSeconds = settings?.qr_rotate_seconds || 45
    const tokens = await ensureGateTokens(req.db, req.profile.id, rotateSeconds)

    res.json({
      checkin: serializeToken(tokens.checkin),
      checkout: serializeToken(tokens.checkout),
      // backward compatible
      token: serializeToken(tokens.checkin),
      rotate_seconds: rotateSeconds,
      require_geofence: Boolean(settings?.require_geofence),
      bakery_name: settings?.bakery_name || 'La Patisserie Madras',
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message || 'Failed to load QR tokens' })
  }
})

/** Manager: force rotate both gate QRs */
router.post('/qr/rotate', requireAuth, requireManager, async (req, res) => {
  try {
    const settings = await getAppSettings(req.db)
    const tokens = await rotateGateTokens(
      req.db,
      req.profile.id,
      settings?.qr_rotate_seconds || 45
    )
    res.json({
      checkin: serializeToken(tokens.checkin),
      checkout: serializeToken(tokens.checkout),
      token: serializeToken(tokens.checkin),
      rotate_seconds: settings?.qr_rotate_seconds || 45,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/** Employee: secure bakery check-in / check-out with QR (+ optional geofence) */
router.post('/verify', requireAuth, async (req, res) => {
  try {
    if (req.profile.role !== 'employee') {
      return res.status(403).json({ error: 'Only employees use bakery QR check-in/out.' })
    }
    if (req.profile.account_status !== 'active') {
      return res.status(403).json({ error: 'Account is inactive' })
    }

    const { code, latitude, longitude, accuracy, action } = req.body || {}
    const settings = await getAppSettings(req.db)

    let purpose = null
    let tokenId = null

    if (settings?.require_qr_checkin !== false) {
      const tokenResult = await validateToken(req.db, code)
      if (!tokenResult.ok) {
        return res.status(400).json({ error: tokenResult.error })
      }
      purpose = tokenResult.token.purpose || 'checkin'
      tokenId = tokenResult.token.id

      // If client asked for a specific action, enforce matching QR
      if (action === 'checkout' || action === 'checkin') {
        const expected = action === 'checkout' ? 'checkout' : 'checkin'
        if (purpose !== expected) {
          return res.status(400).json({
            error:
              expected === 'checkout'
                ? 'Scan the Check-Out QR to leave.'
                : 'Scan the Check-In QR to mark present.',
          })
        }
      }
    } else {
      purpose = action === 'checkout' ? 'checkout' : 'checkin'
    }

    const geo = validateGeofence(settings, latitude, longitude)
    if (!geo.ok) {
      return res.status(403).json({ error: geo.error, distance: geo.distance })
    }

    if (purpose === 'checkout') {
      const result = await recordCheckOut(req.db, req.profile, {
        checkout_method: 'qr',
        latitude,
        longitude,
        accuracy,
        token_id: tokenId,
        client_ip: clientIp(req),
        userClient: req.supabase,
      })

      if (result.ok === false) {
        return res.status(400).json({ error: result.error })
      }

      if (result.isNew && tokenId) {
        try {
          await req.db.rpc('bump_checkin_token_use', { p_id: tokenId })
        } catch (bumpErr) {
          console.error('Token use bump failed:', bumpErr)
        }
      }

      return res.json({
        ...result,
        geo: geo.skipped ? { enforced: false } : { enforced: true, distance_m: Math.round(geo.distance || 0) },
      })
    }

    const result = await recordCheckIn(req.db, req.profile, {
      checkin_method: 'qr',
      latitude,
      longitude,
      accuracy,
      token_id: tokenId,
      client_ip: clientIp(req),
    })

    if (result.isNew && tokenId) {
      try {
        await req.db.rpc('bump_checkin_token_use', { p_id: tokenId })
      } catch (bumpErr) {
        console.error('Token use bump failed:', bumpErr)
      }

      try {
        await sendAttendanceNotification({
          employee: req.profile,
          checkInTime: result.attendance.check_in_time,
          attendanceDate: result.attendance.attendance_date,
        })
      } catch (emailErr) {
        console.error('Attendance email failed:', emailErr)
      }
    }

    return res.json({
      ...result,
      geo: geo.skipped ? { enforced: false } : { enforced: true, distance_m: Math.round(geo.distance || 0) },
    })
  } catch (err) {
    console.error('Secure check-in/out error:', err)
    res.status(500).json({ error: rpcErrorMessage(err) || 'Check-in failed' })
  }
})

/** Employee: today's attendance status */
router.get('/status', requireAuth, async (req, res) => {
  try {
    const today = new Date()
    const y = today.getFullYear()
    const m = String(today.getMonth() + 1).padStart(2, '0')
    const d = String(today.getDate()).padStart(2, '0')
    const todayStr = `${y}-${m}-${d}`

    const { data } = await req.db
      .from('attendance')
      .select('*')
      .eq('employee_id', req.profile.id)
      .eq('attendance_date', todayStr)
      .maybeSingle()

    const settings = await getAppSettings(req.db)
    const checkedIn = Boolean(data && data.status === 'present' && data.check_in_time)
    const checkedOut = Boolean(data?.check_out_time)
    res.json({
      today: todayStr,
      checkedIn,
      checkedOut,
      attendance: data,
      require_qr_checkin: settings?.require_qr_checkin !== false,
      require_geofence: Boolean(settings?.require_geofence),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
