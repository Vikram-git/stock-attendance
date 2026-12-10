import { Router } from 'express'
import { requireAuth, requireManager } from '../middleware/auth.js'
import { supabaseAdmin, hasServiceRole } from '../config/supabase.js'

const router = Router()

function rpcErrorMessage(err) {
  const msg = err?.message || String(err)
  // PostgREST wraps raise exception as "..."
  return msg.replace(/^.*ERROR:\s*/i, '').split('\n')[0]
}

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
    const { full_name, email, password, employee_id, account_status = 'active' } = req.body
    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'full_name, email, and password are required' })
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    // Prefer Admin API when service role is configured; otherwise use manager RPC.
    if (hasServiceRole() && supabaseAdmin) {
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

      return res.status(201).json({ employee: profile })
    }

    const { data: profile, error } = await req.supabase.rpc('manager_create_employee', {
      p_full_name: full_name,
      p_email: email,
      p_password: password,
      p_employee_id: employee_id || null,
      p_account_status: account_status,
    })

    if (error) {
      return res.status(400).json({ error: rpcErrorMessage(error) })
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
    if (email !== undefined) updates.email = String(email).trim().toLowerCase()

    // Keep Auth login email in sync when service role is available
    if (updates.email && hasServiceRole() && supabaseAdmin) {
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(req.params.id, {
        email: updates.email,
        email_confirm: true,
      })
      if (authError) {
        return res.status(400).json({ error: authError.message })
      }
    }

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
    const { password } = req.body
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    if (hasServiceRole() && supabaseAdmin) {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(req.params.id, {
        password,
      })
      if (error) throw error
      return res.json({ success: true, message: 'Password reset successfully' })
    }

    const { error } = await req.supabase.rpc('manager_reset_employee_password', {
      p_user_id: req.params.id,
      p_password: password,
    })
    if (error) {
      return res.status(400).json({ error: rpcErrorMessage(error) })
    }

    res.json({ success: true, message: 'Password reset successfully' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', requireAuth, requireManager, async (req, res) => {
  try {
    const employeeId = req.params.id

    // Prefer Admin API when service role is configured
    if (hasServiceRole() && supabaseAdmin) {
      // Clear blocking FKs, then remove profile + auth user
      await supabaseAdmin.from('leave_requests').update({ approved_by: null }).eq('approved_by', employeeId)
      await supabaseAdmin.from('inventory').update({ created_by: null }).eq('created_by', employeeId)
      await supabaseAdmin.from('checkin_tokens').update({ created_by: null }).eq('created_by', employeeId)
      await supabaseAdmin.from('attendance_audit_logs').update({ changed_by: null }).eq('changed_by', employeeId)
      await supabaseAdmin.from('profiles').delete().eq('id', employeeId).eq('role', 'employee')
      const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(employeeId)
      if (authError && !/not found|User not found/i.test(authError.message || '')) {
        throw authError
      }
      return res.json({ success: true, deleted: true })
    }

    // No service role: use manager RPC (security definer)
    const { error } = await req.supabase.rpc('manager_delete_employee', {
      p_user_id: employeeId,
    })
    if (error) {
      return res.status(400).json({ error: rpcErrorMessage(error) })
    }

    res.json({ success: true, deleted: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
