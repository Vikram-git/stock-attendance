import { Router } from 'express'
import { requireAuth, requireManager } from '../middleware/auth.js'
import { supabaseAdmin, hasServiceRole } from '../config/supabase.js'

const router = Router()

router.get('/', requireAuth, requireManager, async (req, res) => {
  try {
    const { data, error } = await req.db
      .from('profiles')
      .select('*')
      .eq('role', 'employee')
      .order('created_at', { ascending: false })
    if (error) throw error
    res.json({ employees: data || [] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', requireAuth, requireManager, async (req, res) => {
  try {
    if (!hasServiceRole() || !supabaseAdmin) {
      return res.status(503).json({
        error: 'SUPABASE_SERVICE_ROLE_KEY is required on the server to create employee accounts. Add it to your .env file.',
      })
    }

    const { full_name, email, password, employee_id, account_status = 'active' } = req.body
    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'full_name, email, and password are required' })
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name,
        role: 'employee',
        employee_id: employee_id || null,
        account_status,
      },
    })

    if (authError) {
      return res.status(400).json({ error: authError.message })
    }

    // Ensure profile fields are correct (trigger may have created stub)
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert({
        id: authData.user.id,
        full_name,
        email,
        role: 'employee',
        employee_id: employee_id || null,
        account_status,
      })
      .select()
      .single()

    if (profileError) {
      return res.status(500).json({ error: profileError.message })
    }

    res.status(201).json({ employee: profile })
  } catch (err) {
    console.error('Create employee error:', err)
    res.status(500).json({ error: err.message })
  }
})

router.patch('/:id', requireAuth, requireManager, async (req, res) => {
  try {
    const { full_name, employee_id, account_status, email } = req.body
    const updates = {}
    if (full_name !== undefined) updates.full_name = full_name
    if (employee_id !== undefined) updates.employee_id = employee_id
    if (account_status !== undefined) updates.account_status = account_status
    if (email !== undefined) updates.email = email

    const { data, error } = await req.db
      .from('profiles')
      .update(updates)
      .eq('id', req.params.id)
      .eq('role', 'employee')
      .select()
      .single()

    if (error) throw error
    res.json({ employee: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/:id/reset-password', requireAuth, requireManager, async (req, res) => {
  try {
    if (!hasServiceRole() || !supabaseAdmin) {
      return res.status(503).json({
        error: 'SUPABASE_SERVICE_ROLE_KEY is required to reset passwords.',
      })
    }

    const { password } = req.body
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    const { error } = await supabaseAdmin.auth.admin.updateUserById(req.params.id, {
      password,
    })
    if (error) throw error
    res.json({ success: true, message: 'Password reset successfully' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', requireAuth, requireManager, async (req, res) => {
  try {
    // Soft-deactivate by default
    const { hard } = req.query
    if (hard === 'true' && hasServiceRole() && supabaseAdmin) {
      await supabaseAdmin.auth.admin.deleteUser(req.params.id)
      return res.json({ success: true, deleted: true })
    }

    const { data, error } = await req.db
      .from('profiles')
      .update({ account_status: 'inactive' })
      .eq('id', req.params.id)
      .select()
      .single()
    if (error) throw error
    res.json({ employee: data, deactivated: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
