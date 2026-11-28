import { Router } from 'express'
import { requireAuth, requireManager } from '../middleware/auth.js'

const router = Router()

function startOfWeek(d = new Date()) {
  const date = new Date(d)
  const day = date.getDay() // 0 Sun
  const diff = day === 0 ? -6 : 1 - day // Monday start
  date.setDate(date.getDate() + diff)
  date.setHours(0, 0, 0, 0)
  return date
}

function toISODate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function resolveRange(query) {
  const { filter = 'day', date, start, end } = query
  const base = date ? new Date(`${date}T00:00:00`) : new Date()
  if (Number.isNaN(base.getTime())) {
    throw new Error('Invalid date')
  }

  if (start && end) {
    return { start: start, end: end, filter: 'custom' }
  }

  if (filter === 'week') {
    const from = startOfWeek(base)
    const to = new Date(from)
    to.setDate(from.getDate() + 6)
    return { start: toISODate(from), end: toISODate(to), filter: 'week' }
  }

  if (filter === 'month') {
    const from = new Date(base.getFullYear(), base.getMonth(), 1)
    const to = new Date(base.getFullYear(), base.getMonth() + 1, 0)
    return { start: toISODate(from), end: toISODate(to), filter: 'month' }
  }

  // day
  const day = toISODate(base)
  return { start: day, end: day, filter: 'day' }
}

function summarize(entries) {
  const list = entries || []
  const totalAmount = list.reduce((s, e) => s + Number(e.amount || 0), 0)
  const totalQty = list.reduce((s, e) => s + Number(e.qty || 0), 0)
  const totalNos = list.reduce((s, e) => s + Number(e.nos || 0), 0)
  return {
    count: list.length,
    totalAmount: Number(totalAmount.toFixed(2)),
    totalQty: Number(totalQty.toFixed(2)),
    totalNos: Number(totalNos.toFixed(2)),
  }
}

/** ---------- Products CRUD ---------- */
router.get('/products', requireAuth, requireManager, async (req, res) => {
  try {
    const { data, error } = await req.db
      .from('expense_products')
      .select('*')
      .order('name', { ascending: true })
    if (error) throw error
    res.json({ products: data || [] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/products', requireAuth, requireManager, async (req, res) => {
  try {
    const { name, unit = 'pcs', notes = '', is_active = true } = req.body || {}
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Product name is required' })
    }
    const { data, error } = await req.db
      .from('expense_products')
      .insert({
        name: String(name).trim(),
        unit: String(unit || 'pcs').trim(),
        notes: notes || null,
        is_active: Boolean(is_active),
      })
      .select()
      .single()
    if (error) {
      if (error.code === '23505') {
        return res.status(400).json({ error: 'A product with this name already exists' })
      }
      throw error
    }
    res.status(201).json({ product: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.patch('/products/:id', requireAuth, requireManager, async (req, res) => {
  try {
    const allowed = ['name', 'unit', 'notes', 'is_active']
    const updates = { updated_at: new Date().toISOString() }
    for (const key of allowed) {
      if (req.body?.[key] !== undefined) updates[key] = req.body[key]
    }
    if (updates.name) updates.name = String(updates.name).trim()
    const { data, error } = await req.db
      .from('expense_products')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single()
    if (error) {
      if (error.code === '23505') {
        return res.status(400).json({ error: 'A product with this name already exists' })
      }
      throw error
    }
    res.json({ product: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/products/:id', requireAuth, requireManager, async (req, res) => {
  try {
    const { error } = await req.db.from('expense_products').delete().eq('id', req.params.id)
    if (error) throw error
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

/** ---------- Expense entries CRUD + report ---------- */
router.get('/entries', requireAuth, requireManager, async (req, res) => {
  try {
    const range = resolveRange(req.query)
    const { search, product_id } = req.query

    let query = req.db
      .from('expense_entries')
      .select('*')
      .gte('expense_date', range.start)
      .lte('expense_date', range.end)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })

    if (product_id) query = query.eq('product_id', product_id)
    if (search) query = query.ilike('product_name', `%${search}%`)

    const { data, error } = await query
    if (error) throw error

    const entries = data || []
    res.json({
      entries,
      range,
      summary: summarize(entries),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/entries', requireAuth, requireManager, async (req, res) => {
  try {
    const {
      expense_date,
      product_id,
      product_name,
      nos = 1,
      qty = 1,
      amount = 0,
      notes = '',
    } = req.body || {}

    let resolvedName = product_name
    let resolvedProductId = product_id || null

    if (product_id && !resolvedName) {
      const { data: product } = await req.db
        .from('expense_products')
        .select('id,name')
        .eq('id', product_id)
        .maybeSingle()
      if (!product) return res.status(400).json({ error: 'Product not found' })
      resolvedName = product.name
      resolvedProductId = product.id
    }

    if (!resolvedName || !String(resolvedName).trim()) {
      return res.status(400).json({ error: 'Product name is required' })
    }

    const { data, error } = await req.db
      .from('expense_entries')
      .insert({
        expense_date: expense_date || toISODate(new Date()),
        product_id: resolvedProductId,
        product_name: String(resolvedName).trim(),
        nos: Number(nos) || 0,
        qty: Number(qty) || 0,
        amount: Number(amount) || 0,
        notes: notes || null,
        created_by: req.profile.id,
      })
      .select()
      .single()

    if (error) throw error
    res.status(201).json({ entry: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.patch('/entries/:id', requireAuth, requireManager, async (req, res) => {
  try {
    const allowed = ['expense_date', 'product_id', 'product_name', 'nos', 'qty', 'amount', 'notes']
    const updates = { updated_at: new Date().toISOString() }
    for (const key of allowed) {
      if (req.body?.[key] !== undefined) updates[key] = req.body[key]
    }
    if (updates.product_name) updates.product_name = String(updates.product_name).trim()
    ;['nos', 'qty', 'amount'].forEach((k) => {
      if (updates[k] !== undefined) updates[k] = Number(updates[k]) || 0
    })

    const { data, error } = await req.db
      .from('expense_entries')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single()
    if (error) throw error
    res.json({ entry: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/entries/:id', requireAuth, requireManager, async (req, res) => {
  try {
    const { error } = await req.db.from('expense_entries').delete().eq('id', req.params.id)
    if (error) throw error
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
