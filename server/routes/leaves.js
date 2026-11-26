import { Router } from 'express'
import { requireAuth, requireManager } from '../middleware/auth.js'

const router = Router()
const VALID_TYPES = ['casual', 'sick', 'personal', 'emergency']

router.get('/', requireAuth, async (req, res) => {
  try {
    let query = req.db
      .from('leave_requests')
      .select('*, profiles:employee_id(full_name, employee_id, email)')
      .order('created_at', { ascending: false })

    if (req.profile.role !== 'manager') {
      query = query.eq('employee_id', req.profile.id)
    }

    const { status } = req.query
    if (status) query = query.eq('status', status)

    const { data, error } = await query
    if (error) throw error
    res.json({ leaves: data || [] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', requireAuth, async (req, res) => {
  try {
    const { leave_date, leave_type, reason, additional_notes } = req.body
    if (!leave_date || !leave_type || !reason) {
      return res.status(400).json({ error: 'leave_date, leave_type, and reason are required' })
    }
    if (!VALID_TYPES.includes(leave_type)) {
      return res.status(400).json({ error: 'Invalid leave type' })
    }

    // Block duplicate pending request for same day
    const { data: existing } = await req.db
      .from('leave_requests')
      .select('id')
      .eq('employee_id', req.profile.id)
      .eq('leave_date', leave_date)
      .eq('status', 'pending')
      .maybeSingle()

    if (existing) {
      return res.status(409).json({
        error: 'You already have a pending leave request for this date. Edit or cancel it instead.',
      })
    }

    const { data, error } = await req.db
      .from('leave_requests')
      .insert({
        employee_id: req.profile.id,
        leave_date,
        leave_type,
        reason,
        additional_notes: additional_notes || null,
        status: 'pending',
      })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({
          error: 'You already have a pending leave request for this date.',
        })
      }
      throw error
    }
    res.status(201).json({ leave: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/** Employee edits own pending leave */
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { data: leave, error: fetchError } = await req.db
      .from('leave_requests')
      .select('*')
      .eq('id', req.params.id)
      .single()

    if (fetchError || !leave) {
      return res.status(404).json({ error: 'Leave request not found' })
    }

    const isOwner = leave.employee_id === req.profile.id
    const isManager = req.profile.role === 'manager'
    if (!isOwner && !isManager) {
      return res.status(403).json({ error: 'Access denied' })
    }
    if (leave.status !== 'pending' && !isManager) {
      return res.status(400).json({ error: 'Only pending leave requests can be edited' })
    }

    const { leave_date, leave_type, reason, additional_notes } = req.body
    if (leave_type && !VALID_TYPES.includes(leave_type)) {
      return res.status(400).json({ error: 'Invalid leave type' })
    }

    const updates = {}
    if (leave_date !== undefined) updates.leave_date = leave_date
    if (leave_type !== undefined) updates.leave_type = leave_type
    if (reason !== undefined) updates.reason = reason
    if (additional_notes !== undefined) updates.additional_notes = additional_notes

    if (leave_date && leave_date !== leave.leave_date) {
      const { data: clash } = await req.db
        .from('leave_requests')
        .select('id')
        .eq('employee_id', leave.employee_id)
        .eq('leave_date', leave_date)
        .eq('status', 'pending')
        .neq('id', leave.id)
        .maybeSingle()
      if (clash) {
        return res.status(409).json({ error: 'Another pending leave already exists for that date.' })
      }
    }

    const { data, error } = await req.db
      .from('leave_requests')
      .update(updates)
      .eq('id', req.params.id)
      .select('*, profiles:employee_id(full_name, employee_id, email)')
      .single()

    if (error) throw error
    res.json({ leave: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/** Employee cancels own pending leave */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { data: leave, error: fetchError } = await req.db
      .from('leave_requests')
      .select('*')
      .eq('id', req.params.id)
      .single()

    if (fetchError || !leave) {
      return res.status(404).json({ error: 'Leave request not found' })
    }

    const isOwner = leave.employee_id === req.profile.id
    const isManager = req.profile.role === 'manager'
    if (!isOwner && !isManager) {
      return res.status(403).json({ error: 'Access denied' })
    }
    if (leave.status !== 'pending' && !isManager) {
      return res.status(400).json({ error: 'Only pending leave requests can be cancelled' })
    }

    const { error } = await req.db.from('leave_requests').delete().eq('id', req.params.id)
    if (error) throw error
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/** Manager approve / reject */
router.patch('/:id', requireAuth, requireManager, async (req, res) => {
  try {
    const { status, manager_notes } = req.body
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'status must be approved or rejected' })
    }

    const { data: leave, error: fetchError } = await req.db
      .from('leave_requests')
      .select('*')
      .eq('id', req.params.id)
      .single()

    if (fetchError || !leave) {
      return res.status(404).json({ error: 'Leave request not found' })
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({ error: 'This leave request was already reviewed' })
    }

    const { data, error } = await req.db
      .from('leave_requests')
      .update({
        status,
        approved_by: req.profile.id,
        manager_notes: manager_notes || null,
      })
      .eq('id', req.params.id)
      .eq('status', 'pending')
      .select('*, profiles:employee_id(full_name, employee_id, email)')
      .single()

    if (error) throw error

    if (status === 'approved') {
      const { data: existing } = await req.db
        .from('attendance')
        .select('*')
        .eq('employee_id', leave.employee_id)
        .eq('attendance_date', leave.leave_date)
        .maybeSingle()

      if (existing) {
        await req.db
          .from('attendance')
          .update({ status: 'leave', notes: `Approved leave: ${leave.leave_type}` })
          .eq('id', existing.id)

        await req.db.from('attendance_audit_logs').insert({
          employee_id: leave.employee_id,
          attendance_date: leave.leave_date,
          previous_status: existing.status,
          new_status: 'leave',
          changed_by: req.profile.id,
          reason: `Leave approved (${leave.leave_type})`,
        })
      } else {
        await req.db.from('attendance').insert({
          employee_id: leave.employee_id,
          attendance_date: leave.leave_date,
          status: 'leave',
          notes: `Approved leave: ${leave.leave_type}`,
        })

        await req.db.from('attendance_audit_logs').insert({
          employee_id: leave.employee_id,
          attendance_date: leave.leave_date,
          previous_status: null,
          new_status: 'leave',
          changed_by: req.profile.id,
          reason: `Leave approved (${leave.leave_type})`,
        })
      }
    }

    res.json({ leave: data })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message })
  }
})

export default router
