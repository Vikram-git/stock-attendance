import { createUserClient, supabaseAdmin } from '../config/supabase.js'

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const client = createUserClient(token)
    // Pass JWT explicitly — persistSession is off on the server, so getUser()
    // without a token cannot read Authorization from storage and returns 401.
    const { data: { user }, error } = await client.auth.getUser(token)
    if (error || !user) {
      console.error('Auth getUser failed:', error?.message || 'no user')
      return res.status(401).json({ error: 'Invalid or expired session' })
    }

    const db = supabaseAdmin || client
    const { data: profile, error: profileError } = await db
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return res.status(403).json({ error: 'Profile not found' })
    }

    if (profile.account_status !== 'active') {
      return res.status(403).json({ error: 'Account is inactive' })
    }

    req.user = user
    req.profile = profile
    req.accessToken = token
    req.supabase = client
    req.db = db
    next()
  } catch (err) {
    console.error('Auth middleware error:', err)
    return res.status(500).json({ error: 'Authentication failed' })
  }
}

export function requireManager(req, res, next) {
  if (!req.profile || req.profile.role !== 'manager') {
    return res.status(403).json({ error: 'Manager access required' })
  }
  next()
}

export function requireEmployee(req, res, next) {
  if (!req.profile || req.profile.role !== 'employee') {
    return res.status(403).json({ error: 'Employee access required' })
  }
  next()
}
