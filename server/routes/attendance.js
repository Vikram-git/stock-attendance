import { Router } from 'express'
import { requireAuth, requireManager } from '../middleware/auth.js'
import { recordCheckIn } from '../services/attendanceService.js'
import { sendAttendanceNotification } from '../services/emailService.js'
import { supabaseAdmin } from '../config/supabase.js'

const router = Router()

/** Employee (or manager) check-in — records attendance once per day */
router.post('/check-in', requireAuth, async (req, res) => {
  try {
    const db = req.db
    const result = await recordCheckIn(db, req.profile)

    let emailResult = null
    if (result.isNew && req.profile.role === 'employee') {
      try {
        emailResult = await sendAttendanceNotification({
          employee: req.profile,
          checkInTime: result.attendance.check_in_time,
          attendanceDate: result.attendance.attendance_date,
        })
      } catch (emailErr) {
        console.error('Attendance email failed:', emailErr)
        emailResult = { sent: false, error: emailErr.message }
      }
    }

    res.json({
      ...result,
      email: emailResult,
    })
  } catch (err) {
    console.error('Check-in error:', err)
    res.status(500).json({ error: err.message || 'Failed to record attendance' })
  }
})

/** Manager: correct attendance with audit trail */
router.post('/correct', requireAuth, requireManager, async (req, res) => {
  try {
    const { employee_id, attendance_date, new_status, check_in_time, reason } = req.body
    if (!employee_id || !attendance_date || !new_status || !reason) {
      return res.status(400).json({ error: 'employee_id, attendance_date, new_status, and reason are required' })
    }

    const db = req.db
    const { data: existing } = await db
      .from('attendance')
      .select('*')
      .eq('employee_id', employee_id)
      .eq('attendance_date', attendance_date)
      .maybeSingle()

    const previousStatus = existing?.status || null
    let attendance

    if (existing) {
      const { data, error } = await db
        .from('attendance')
        .update({
          status: new_status,
          check_in_time: check_in_time || existing.check_in_time,
          notes: reason,
        })
        .eq('id', existing.id)
        .select()
        .single()
      if (error) throw error
      attendance = data
    } else {
      const { data, error } = await db
        .from('attendance')
        .insert({
          employee_id,
          attendance_date,
          status: new_status,
          check_in_time: check_in_time || null,
          notes: reason,
        })
        .select()
        .single()
      if (error) throw error
      attendance = data
    }

    await db.from('attendance_audit_logs').insert({
      employee_id,
      attendance_date,
      previous_status: previousStatus,
      new_status,
      changed_by: req.profile.id,
      reason,
    })

    res.json({ attendance })
  } catch (err) {
    console.error('Correct attendance error:', err)
    res.status(500).json({ error: err.message || 'Failed to correct attendance' })
  }
})

/** Manager: manual attendance entry */
router.post('/manual', requireAuth, requireManager, async (req, res) => {
  try {
    const { employee_id, attendance_date, status, check_in_time, reason } = req.body
    if (!employee_id || !attendance_date || !status || !reason) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    const db = req.db
    const { data: existing } = await db
      .from('attendance')
      .select('*')
      .eq('employee_id', employee_id)
      .eq('attendance_date', attendance_date)
      .maybeSingle()

    if (existing) {
      return res.status(409).json({ error: 'Attendance already exists for this date. Use correct endpoint.' })
    }

    const { data, error } = await db
      .from('attendance')
      .insert({
        employee_id,
        attendance_date,
        status,
        check_in_time: check_in_time || new Date().toISOString(),
        notes: reason,
      })
      .select()
      .single()

    if (error) throw error

    await db.from('attendance_audit_logs').insert({
      employee_id,
      attendance_date,
      previous_status: null,
      new_status: status,
      changed_by: req.profile.id,
      reason: `Manual entry: ${reason}`,
    })

    res.status(201).json({ attendance: data })
  } catch (err) {
    console.error('Manual attendance error:', err)
    res.status(500).json({ error: err.message || 'Failed to add attendance' })
  }
})

/** Get attendance for employee (self or manager) */
router.get('/employee/:id', requireAuth, async (req, res) => {
  try {
    const targetId = req.params.id
    if (req.profile.role !== 'manager' && req.profile.id !== targetId) {
      return res.status(403).json({ error: 'Access denied' })
    }

    const { month, year } = req.query
    let query = req.db
      .from('attendance')
      .select('*')
      .eq('employee_id', targetId)
      .order('attendance_date', { ascending: true })

    if (month && year) {
      const start = `${year}-${String(month).padStart(2, '0')}-01`
      const endMonth = Number(month) === 12 ? 1 : Number(month) + 1
      const endYear = Number(month) === 12 ? Number(year) + 1 : Number(year)
      const end = `${endYear}-${String(endMonth).padStart(2, '0')}-01`
      query = query.gte('attendance_date', start).lt('attendance_date', end)
    }

    const { data, error } = await query
    if (error) throw error
    res.json({ attendance: data || [] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/** Manager overview for today */
router.get('/overview/today', requireAuth, requireManager, async (req, res) => {
  try {
    const today = new Date()
    const y = today.getFullYear()
    const m = String(today.getMonth() + 1).padStart(2, '0')
    const d = String(today.getDate()).padStart(2, '0')
    const todayStr = `${y}-${m}-${d}`

    const { data: employees } = await req.db
      .from('profiles')
      .select('*')
      .eq('role', 'employee')
      .eq('account_status', 'active')

    const { data: todayAttendance } = await req.db
      .from('attendance')
      .select('*')
      .eq('attendance_date', todayStr)

    const { data: leaves } = await req.db
      .from('leave_requests')
      .select('*')
      .eq('leave_date', todayStr)
      .eq('status', 'approved')

    const present = (todayAttendance || []).filter((a) => a.status === 'present')
    const onLeave = leaves || []
    const presentIds = new Set(present.map((a) => a.employee_id))
    const leaveIds = new Set(onLeave.map((l) => l.employee_id))
    const absentCount = (employees || []).filter(
      (e) => !presentIds.has(e.id) && !leaveIds.has(e.id)
    ).length

    const total = (employees || []).length || 1
    const percentage = Math.round((present.length / total) * 100)

    const { data: recent } = await req.db
      .from('attendance')
      .select('*, profiles:employee_id(full_name, employee_id, email)')
      .eq('status', 'present')
      .order('check_in_time', { ascending: false })
      .limit(10)

    res.json({
      totalEmployees: employees?.length || 0,
      presentToday: present.length,
      absentToday: absentCount,
      onLeaveToday: onLeave.length,
      attendancePercentage: percentage,
      recentLogins: recent || [],
      todayAttendance: todayAttendance || [],
      employees: employees || [],
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message })
  }
})

export default router
