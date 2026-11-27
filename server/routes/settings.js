import { Router } from 'express'
import { requireAuth, requireManager } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, async (req, res) => {
  try {
    const { data, error } = await req.db.from('app_settings').select('*').limit(1).maybeSingle()
    if (error) throw error
    res.json({ settings: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.patch('/', requireAuth, requireManager, async (req, res) => {
  try {
    const allowed = [
      'bakery_name',
      'bakery_logo_url',
      'default_low_stock_threshold',
      'working_days',
      'weekly_offs',
      'manager_notification_email',
      'bakery_latitude',
      'bakery_longitude',
      'geofence_radius_meters',
      'require_geofence',
      'require_qr_checkin',
      'qr_rotate_seconds',
    ]
    const updates = {}
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key]
    }

    const { data: existing } = await req.db.from('app_settings').select('id').limit(1).maybeSingle()
    if (!existing) {
      const { data, error } = await req.db.from('app_settings').insert(updates).select().single()
      if (error) throw error
      return res.json({ settings: data })
    }

    const { data, error } = await req.db
      .from('app_settings')
      .update(updates)
      .eq('id', existing.id)
      .select()
      .single()
    if (error) throw error
    res.json({ settings: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/holidays', requireAuth, async (req, res) => {
  try {
    const { data, error } = await req.db.from('holidays').select('*').order('holiday_date')
    if (error) throw error
    res.json({ holidays: data || [] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/holidays', requireAuth, requireManager, async (req, res) => {
  try {
    const { holiday_date, title } = req.body
    if (!holiday_date || !title) {
      return res.status(400).json({ error: 'holiday_date and title required' })
    }
    const { data, error } = await req.db
      .from('holidays')
      .insert({ holiday_date, title })
      .select()
      .single()
    if (error) throw error
    res.status(201).json({ holiday: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/holidays/:id', requireAuth, requireManager, async (req, res) => {
  try {
    const { error } = await req.db.from('holidays').delete().eq('id', req.params.id)
    if (error) throw error
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
