import { Router } from 'express'
import { requireAuth, requireManager } from '../middleware/auth.js'
import { recordCheckIn } from '../services/attendanceService.js'
import { sendAttendanceNotification } from '../services/emailService.js'
import {
  getActiveToken,
  getAppSettings,
  rotateCheckinToken,
  validateGeofence,
  validateToken,
} from '../services/checkinService.js'

const router = Router()

function clientIp(req) {
  const xf = req.headers['x-forwarded-for']
  if (typeof xf === 'string' && xf.length) return xf.split(',')[0].trim()
  return req.socket?.remoteAddress || null
}

/** Manager: get current active QR token (or create one) */
router.get('/qr/current', requireAuth, requireManager, async (req, res) => {
  try {
    const settings = await getAppSettings(req.db)
    let token = await getActiveToken(req.db)
    const rotateSeconds = settings?.qr_rotate_seconds || 45

    // If missing or close to expiry (< 8s), rotate
    const needsRotate =
      !token ||
      new Date(token.expires_at).getTime() - Date.now() < 8000

    if (needsRotate) {
      token = await rotateCheckinToken(req.db, req.profile.id, rotateSeconds)
    }

    res.json({
      token: {
        id: token.id,
        code: token.code,
        expires_at: token.expires_at,
        created_at: token.created_at,
      },
      rotate_seconds: rotateSeconds,
      require_geofence: Boolean(settings?.require_geofence),
      bakery_name: settings?.bakery_name || 'Sweet Crumb Bakery',
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message || 'Failed to load QR token' })
  }
})

/** Manager: force rotate now */
router.post('/qr/rotate', requireAuth, requireManager, async (req, res) => {
  try {
    const settings = await getAppSettings(req.db)
    const token = await rotateCheckinToken(
      req.db,
      req.profile.id,
      settings?.qr_rotate_seconds || 45
    )
    res.json({
      token: {
        id: token.id,
        code: token.code,
        expires_at: token.expires_at,
        created_at: token.created_at,
      },
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/** Employee: secure bakery check-in with QR (+ optional geofence) */
router.post('/verify', requireAuth, async (req, res) => {
  try {
    if (req.profile.role !== 'employee') {
      return res.status(403).json({ error: 'Only employees use bakery QR check-in.' })
    }
    if (req.profile.account_status !== 'active') {
      return res.status(403).json({ error: 'Account is inactive' })
    }

    const { code, latitude, longitude, accuracy } = req.body || {}
    const settings = await getAppSettings(req.db)

    if (settings?.require_qr_checkin !== false) {
      const tokenResult = await validateToken(req.db, code)
      if (!tokenResult.ok) {
        return res.status(400).json({ error: tokenResult.error })
      }

      const geo = validateGeofence(settings, latitude, longitude)
      if (!geo.ok) {
        return res.status(403).json({ error: geo.error, distance: geo.distance })
      }

      const result = await recordCheckIn(req.db, req.profile, {
        checkin_method: 'qr',
        latitude,
        longitude,
        accuracy,
        token_id: tokenResult.token.id,
        client_ip: clientIp(req),
      })

      if (result.isNew) {
        try {
          await req.db.rpc('bump_checkin_token_use', { p_id: tokenResult.token.id })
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
    }

    // Fallback if QR requirement disabled by manager
    const geo = validateGeofence(settings, latitude, longitude)
    if (!geo.ok) return res.status(403).json({ error: geo.error })

    const result = await recordCheckIn(req.db, req.profile, {
      checkin_method: 'qr',
      latitude,
      longitude,
      accuracy,
      client_ip: clientIp(req),
    })
    res.json(result)
  } catch (err) {
    console.error('Secure check-in error:', err)
    res.status(500).json({ error: err.message || 'Check-in failed' })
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
    res.json({
      today: todayStr,
      checkedIn: Boolean(data && data.status === 'present'),
      attendance: data,
      require_qr_checkin: settings?.require_qr_checkin !== false,
      require_geofence: Boolean(settings?.require_geofence),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
