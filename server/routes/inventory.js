import { Router } from 'express'
import { requireAuth, requireManager } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAuth, requireManager, async (req, res) => {
  try {
    const { search, date, sort = 'stock_date', order = 'desc' } = req.query
    let query = req.db.from('inventory').select('*')

    if (search) query = query.ilike('stock_name', `%${search}%`)
    if (date) query = query.eq('stock_date', date)

    const ascending = order === 'asc'
    const allowed = ['stock_name', 'stock_date', 'quantity', 'serial_no', 'created_at']
    const sortCol = allowed.includes(sort) ? sort : 'stock_date'
    query = query.order(sortCol, { ascending })

    const { data, error } = await query
    if (error) throw error
    res.json({ inventory: data || [] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/stats', requireAuth, requireManager, async (req, res) => {
  try {
    const { data, error } = await req.db.from('inventory').select('*')
    if (error) throw error
    const items = data || []
    const totalItems = items.length
    const totalQty = items.reduce((s, i) => s + Number(i.quantity || 0), 0)
    const lowStock = items.filter((i) => Number(i.quantity) <= Number(i.low_stock_threshold))
    const recent = [...items]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5)

    res.json({
      totalItems,
      totalQuantity: totalQty,
      lowStockCount: lowStock.length,
      lowStockItems: lowStock,
      recentlyAdded: recent,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', requireAuth, requireManager, async (req, res) => {
  try {
    const { stock_name, quantity, image_url, stock_date, low_stock_threshold } = req.body
    if (!stock_name || quantity === undefined || quantity === null) {
      return res.status(400).json({ error: 'stock_name and quantity are required' })
    }

    const { data, error } = await req.db
      .from('inventory')
      .insert({
        stock_name: String(stock_name).trim(),
        quantity: Number(quantity),
        image_url: image_url || null,
        stock_date: stock_date || new Date().toISOString().slice(0, 10),
        low_stock_threshold: low_stock_threshold ?? 10,
        created_by: req.profile.id,
      })
      .select()
      .single()

    if (error) throw error
    res.status(201).json({ item: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.patch('/:id', requireAuth, requireManager, async (req, res) => {
  try {
    const allowed = ['stock_name', 'quantity', 'image_url', 'stock_date', 'low_stock_threshold']
    const updates = {}
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key]
    }

    const { data, error } = await req.db
      .from('inventory')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single()

    if (error) throw error
    res.json({ item: data })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', requireAuth, requireManager, async (req, res) => {
  try {
    const { error } = await req.db.from('inventory').delete().eq('id', req.params.id)
    if (error) throw error
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router
