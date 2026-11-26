import { Router } from 'express'
import { requireAuth, requireManager } from '../middleware/auth.js'
import { supabaseAdmin, hasServiceRole, createUserClient } from '../config/supabase.js'

const router = Router()

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user, profile: req.profile })
})

/** Bootstrap first manager account (only when no managers exist) */
router.post('/bootstrap-manager', async (req, res) => {
  try {
    if (!hasServiceRole() || !supabaseAdmin) {
      return res.status(503).json({
        error: 'SUPABASE_SERVICE_ROLE_KEY required to bootstrap manager. Add it to .env',
      })
    }

    const { data: existingManagers } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('role', 'manager')
      .limit(1)

    if (existingManagers && existingManagers.length > 0) {
      return res.status(403).json({ error: 'Manager already exists. Use login instead.' })
    }

    const { full_name, email, password } = req.body
    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'full_name, email, and password required' })
    }

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name,
        role: 'manager',
        employee_id: 'MGR001',
        account_status: 'active',
      },
    })

    if (authError) return res.status(400).json({ error: authError.message })

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert({
        id: authData.user.id,
        full_name,
        email,
        role: 'manager',
        employee_id: 'MGR001',
        account_status: 'active',
      })
      .select()
      .single()

    if (profileError) return res.status(500).json({ error: profileError.message })

    res.status(201).json({
      message: 'Manager account created. You can now log in.',
      profile,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message })
  }
})

router.get('/bootstrap-status', async (_req, res) => {
  try {
    // Public check using anon — may fail under RLS; use service role if available
    if (hasServiceRole() && supabaseAdmin) {
      const { data } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('role', 'manager')
        .limit(1)
      return res.json({ needsBootstrap: !data || data.length === 0 })
    }
    res.json({ needsBootstrap: false, note: 'Cannot determine without service role key' })
  } catch (err) {
    res.json({ needsBootstrap: false })
  }
})

export default router
