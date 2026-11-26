import { useCallback, useEffect, useState } from 'react'
import { Plus, Search, FileDown, Pencil, Trash2, AlertTriangle, Package } from 'lucide-react'
import { motion } from 'framer-motion'
import StatCard from '../components/StatCard'
import Modal from '../components/Modal'
import StockForm from '../components/StockForm'
import {
  fetchInventory,
  fetchInventoryStats,
  createStock,
  updateStock,
  deleteStock,
} from '../services/inventoryService'
import { exportStockCSV, exportStockPDF } from '../services/reportService'
import { useSettings } from '../hooks/useSettings'
import { BAKERY_NAME } from '../services/supabase'

export default function Inventory() {
  const { settings } = useSettings()
  const [items, setItems] = useState([])
  const [stats, setStats] = useState(null)
  const [search, setSearch] = useState('')
  const [date, setDate] = useState('')
  const [sort, setSort] = useState('stock_date')
  const [order, setOrder] = useState('desc')
  const [modal, setModal] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('grid')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [inv, st] = await Promise.all([
        fetchInventory({ search, date, sort, order }),
        fetchInventoryStats(),
      ])
      setItems(inv.inventory || [])
      setStats(st)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [search, date, sort, order])

  useEffect(() => {
    load()
  }, [load])

  async function handleSave(payload) {
    if (modal && modal !== 'add') {
      await updateStock(modal.id, payload)
    } else {
      await createStock(payload)
    }
    setModal(null)
    await load()
  }

  async function handleDelete() {
    await deleteStock(confirmDelete.id)
    setConfirmDelete(null)
    await load()
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl sm:rounded-[1.75rem] bg-[#14110F] text-[#FFFCFA] p-5 sm:p-8"
      >
        <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#C6A15B]/25 blur-3xl" />
        <div className="absolute bottom-0 right-10 h-28 w-28 rounded-full bg-[#A63D40]/20 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C6A15B]">
              Pantry & ingredients
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold mt-2">Stock atelier</h2>
            <p className="mt-2 text-sm text-[#C9C2B8] max-w-lg hidden sm:block">
              Track flours, dairy, chocolates, and pastry essentials with live low-stock alerts.
            </p>
          </div>
          <button type="button" onClick={() => setModal('add')} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6A15B] px-4 py-3 text-sm font-bold text-[#14110F] w-full sm:w-auto min-h-11">
            <Plus size={16} /> Add stock
          </button>
        </div>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Items" value={stats?.totalItems ?? 0} icon={Package} accent="ink" />
        <StatCard title="Total Quantity" value={stats?.totalQuantity ?? 0} accent="gold" delay={0.05} />
        <StatCard title="Low Stock" value={stats?.lowStockCount ?? 0} accent="berry" delay={0.1} />
        <StatCard title="Threshold" value={settings?.default_low_stock_threshold ?? 10} accent="sage" delay={0.15} />
      </div>

      <div className="surface-card p-3 sm:p-4 flex flex-col xl:flex-row xl:items-center gap-3 justify-between">
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 flex-1 w-full">
          <div className="relative flex-1 min-w-0 sm:min-w-[180px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6F6860]" />
            <input
              className="w-full rounded-xl border border-[#D9D2C8] bg-[#FFFCFA] pl-9 pr-3 py-3 sm:py-2.5 text-sm outline-none focus:border-[#C6A15B] min-h-11"
              placeholder="Search ingredients…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:contents">
            <input type="date" className="rounded-xl border border-[#D9D2C8] bg-[#FFFCFA] px-3 py-3 sm:py-2.5 text-sm min-h-11 w-full" value={date} onChange={(e) => setDate(e.target.value)} />
            <select
              className="rounded-xl border border-[#D9D2C8] bg-[#FFFCFA] px-3 py-3 sm:py-2.5 text-sm min-h-11 w-full"
              value={`${sort}:${order}`}
              onChange={(e) => {
                const [s, o] = e.target.value.split(':')
                setSort(s)
                setOrder(o)
              }}
            >
              <option value="stock_date:desc">Newest date</option>
              <option value="stock_name:asc">Name A–Z</option>
              <option value="quantity:asc">Lowest qty</option>
              <option value="quantity:desc">Highest qty</option>
            </select>
          </div>
          <div className="flex rounded-xl border border-[#D9D2C8] overflow-hidden w-full sm:w-auto">
            <button type="button" onClick={() => setView('grid')} className={`flex-1 sm:flex-none px-3 py-3 sm:py-2 text-xs font-semibold min-h-11 ${view === 'grid' ? 'bg-[#14110F] text-white' : 'bg-[#FFFCFA] text-[#6F6860]'}`}>Grid</button>
            <button type="button" onClick={() => setView('table')} className={`flex-1 sm:flex-none px-3 py-3 sm:py-2 text-xs font-semibold min-h-11 ${view === 'table' ? 'bg-[#14110F] text-white' : 'bg-[#FFFCFA] text-[#6F6860]'}`}>Table</button>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => exportStockCSV(items)} className="btn-ghost"><FileDown size={16} /> CSV</button>
          <button type="button" onClick={() => exportStockPDF(items, settings?.bakery_name || BAKERY_NAME)} className="btn-ghost"><FileDown size={16} /> PDF</button>
        </div>
      </div>

      {loading ? (
        <p className="text-[#6F6860]">Loading pantry…</p>
      ) : view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {items.map((item, i) => {
            const low = Number(item.quantity) <= Number(item.low_stock_threshold)
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.3) }}
                className="surface-card overflow-hidden group"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#E8E2D8]">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.stock_name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#6F6860]">
                      <Package size={32} />
                    </div>
                  )}
                  {low && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#A63D40] px-2.5 py-1 text-[11px] font-bold text-white">
                      <AlertTriangle size={12} /> Low
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6F6860]">
                        #{item.serial_no} · {item.stock_date}
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#14110F] mt-1 leading-tight">
                        {item.stock_name}
                      </h3>
                    </div>
                    <p className={`font-display text-2xl font-bold ${low ? 'text-[#A63D40]' : 'text-[#14110F]'}`}>
                      {Number(item.quantity)}
                    </p>
                  </div>
                  <p className="mt-2 text-xs text-[#6F6860]">
                    Alert at ≤ {item.low_stock_threshold}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button type="button" onClick={() => setModal(item)} className="btn-ghost flex-1 text-xs py-2">
                      <Pencil size={14} /> Edit
                    </button>
                    <button type="button" onClick={() => setConfirmDelete(item)} className="rounded-xl border border-[#A63D40]/30 px-3 py-2 text-[#A63D40] hover:bg-[#A63D40]/8">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </motion.article>
            )
          })}
        </div>
      ) : (
        <div className="surface-card overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-[#F3EFE8] text-left">
                {['S.No', 'Date', 'Stock Name', 'Qty', 'Image', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F6860]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((row) => {
                const low = Number(row.quantity) <= Number(row.low_stock_threshold)
                return (
                  <tr key={row.id} className="border-t border-[#E8E2D8] hover:bg-[#F8F4EE]">
                    <td className="px-4 py-3">{row.serial_no}</td>
                    <td className="px-4 py-3">{row.stock_date}</td>
                    <td className="px-4 py-3 font-semibold">{row.stock_name}</td>
                    <td className={`px-4 py-3 font-bold ${low ? 'text-[#A63D40]' : ''}`}>
                      {row.quantity}{low && <AlertTriangle size={12} className="inline ml-1" />}
                    </td>
                    <td className="px-4 py-3">
                      {row.image_url ? <img src={row.image_url} alt="" className="h-11 w-11 rounded-xl object-cover" /> : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setModal(row)} className="rounded-lg border border-[#D9D2C8] p-1.5"><Pencil size={14} /></button>
                        <button type="button" onClick={() => setConfirmDelete(row)} className="rounded-lg border border-[#A63D40]/30 p-1.5 text-[#A63D40]"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal && modal !== 'add' ? 'Edit Stock' : 'Add New Stock'}>
        <StockForm
          initial={modal && modal !== 'add' ? modal : null}
          defaultThreshold={settings?.default_low_stock_threshold ?? 10}
          onSubmit={handleSave}
          onCancel={() => setModal(null)}
        />
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete Stock Item">
        <p className="text-sm text-[#6F6860] mb-4">
          Delete <strong className="text-[#14110F]">{confirmDelete?.stock_name}</strong>? This cannot be undone.
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setConfirmDelete(null)} className="btn-ghost flex-1">Cancel</button>
          <button type="button" onClick={handleDelete} className="flex-1 rounded-xl bg-[#A63D40] text-white py-2.5 text-sm font-semibold">Delete</button>
        </div>
      </Modal>
    </div>
  )
}
