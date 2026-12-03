import { useCallback, useEffect, useMemo, useState } from 'react'
import { format, startOfWeek, endOfWeek } from 'date-fns'
import {
  Plus,
  Pencil,
  Trash2,
  Wallet,
  Package,
  FileSpreadsheet,
  FileText,
  Loader2,
} from 'lucide-react'
import Modal from '../components/Modal'
import DataTable from '../components/DataTable'
import StatCard from '../components/StatCard'
import {
  fetchExpenseProducts,
  createExpenseProduct,
  updateExpenseProduct,
  deleteExpenseProduct,
  fetchExpenseEntries,
  createExpenseEntry,
  updateExpenseEntry,
  deleteExpenseEntry,
} from '../services/expenseService'
import { exportExpenseExcel, exportExpensePDF } from '../services/reportService'
import { BAKERY_NAME } from '../services/supabase'

const emptyEntry = {
  expense_date: format(new Date(), 'yyyy-MM-dd'),
  product_id: '',
  product_name: '',
  nos: 1,
  qty: 1,
  amount: 0,
  notes: '',
}

const emptyProduct = {
  name: '',
  unit: 'pcs',
  notes: '',
  is_active: true,
}

function money(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function ExpenseTracker() {
  const [tab, setTab] = useState('tracker') // tracker | products
  const [filter, setFilter] = useState('day') // day | week | month
  const [anchorDate, setAnchorDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [search, setSearch] = useState('')
  const [entries, setEntries] = useState([])
  const [summary, setSummary] = useState({ count: 0, totalAmount: 0, totalQty: 0, totalNos: 0 })
  const [range, setRange] = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [entryModal, setEntryModal] = useState(null) // 'add' | entry
  const [entryForm, setEntryForm] = useState(emptyEntry)
  const [productModal, setProductModal] = useState(null) // 'add' | product
  const [productForm, setProductForm] = useState(emptyProduct)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const periodLabel = useMemo(() => {
    const d = new Date(`${anchorDate}T00:00:00`)
    if (filter === 'week') {
      const from = startOfWeek(d, { weekStartsOn: 1 })
      const to = endOfWeek(d, { weekStartsOn: 1 })
      return `${format(from, 'dd MMM')} – ${format(to, 'dd MMM yyyy')}`
    }
    if (filter === 'month') {
      return format(d, 'MMMM yyyy')
    }
    return format(d, 'dd MMM yyyy')
  }, [filter, anchorDate])

  const exportLabel = useMemo(() => {
    if (filter === 'week') return `week-${anchorDate}`
    if (filter === 'month') return format(new Date(`${anchorDate}T00:00:00`), 'yyyy-MM')
    return anchorDate
  }, [filter, anchorDate])

  const loadProducts = useCallback(async () => {
    const data = await fetchExpenseProducts()
    setProducts(data.products || [])
  }, [])

  const loadEntries = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchExpenseEntries({
        filter,
        date: anchorDate,
        search,
      })
      setEntries(data.entries || [])
      setSummary(data.summary || { count: 0, totalAmount: 0, totalQty: 0, totalNos: 0 })
      setRange(data.range || null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [filter, anchorDate, search])

  useEffect(() => {
    loadProducts().catch((err) => setError(err.message))
  }, [loadProducts])

  useEffect(() => {
    loadEntries()
  }, [loadEntries])

  function openAddEntry() {
    setEntryForm({ ...emptyEntry, expense_date: anchorDate })
    setEntryModal('add')
  }

  function openEditEntry(row) {
    setEntryForm({
      expense_date: row.expense_date,
      product_id: row.product_id || '',
      product_name: row.product_name || '',
      nos: row.nos,
      qty: row.qty,
      amount: row.amount,
      notes: row.notes || '',
    })
    setEntryModal(row)
  }

  function onPickProduct(productId) {
    const product = products.find((p) => p.id === productId)
    setEntryForm((f) => ({
      ...f,
      product_id: productId,
      product_name: product?.name || f.product_name,
    }))
  }

  async function saveEntry(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        ...entryForm,
        product_id: entryForm.product_id || null,
        nos: Number(entryForm.nos),
        qty: Number(entryForm.qty),
        amount: Number(entryForm.amount),
      }
      if (entryModal && entryModal !== 'add') {
        await updateExpenseEntry(entryModal.id, payload)
        setMessage('Expense updated')
      } else {
        await createExpenseEntry(payload)
        setMessage('Expense added')
      }
      setEntryModal(null)
      await loadEntries()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function saveProduct(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (productModal && productModal !== 'add') {
        await updateExpenseProduct(productModal.id, productForm)
        setMessage('Product updated')
      } else {
        await createExpenseProduct(productForm)
        setMessage('Product created')
      }
      setProductModal(null)
      await loadProducts()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setSaving(true)
    try {
      if (deleteTarget.type === 'entry') {
        await deleteExpenseEntry(deleteTarget.row.id)
        setMessage('Expense deleted')
        await loadEntries()
      } else {
        await deleteExpenseProduct(deleteTarget.row.id)
        setMessage('Product deleted')
        await loadProducts()
      }
      setDeleteTarget(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const entryColumns = [
    { key: 'sno', label: 'S.No', render: (_r, i) => i + 1 },
    { key: 'expense_date', label: 'Date' },
    { key: 'product_name', label: 'Product Name' },
    { key: 'nos', label: 'Nos' },
    { key: 'qty', label: 'Qty' },
    {
      key: 'amount',
      label: 'Amount',
      render: (row) => money(row.amount),
    },
    {
      key: 'notes',
      label: 'Notes',
      render: (row) => row.notes || '—',
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          <button type="button" className="rounded-lg border border-[#f4c9d4] p-1.5" onClick={() => openEditEntry(row)} title="Edit">
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="rounded-lg border border-red-200 p-1.5 text-red-600"
            onClick={() => setDeleteTarget({ type: 'entry', row })}
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ]

  const productColumns = [
    { key: 'sno', label: 'S.No', render: (_r, i) => i + 1 },
    { key: 'name', label: 'Product Name' },
    { key: 'unit', label: 'Unit' },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) => (
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${row.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'}`}>
          {row.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'notes',
      label: 'Notes',
      render: (row) => row.notes || '—',
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-lg border border-[#f4c9d4] p-1.5"
            onClick={() => {
              setProductForm({
                name: row.name,
                unit: row.unit,
                notes: row.notes || '',
                is_active: row.is_active,
              })
              setProductModal(row)
            }}
            title="Edit"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="rounded-lg border border-red-200 p-1.5 text-red-600"
            onClick={() => setDeleteTarget({ type: 'product', row })}
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ]

  const activeProducts = products.filter((p) => p.is_active)

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl sm:rounded-[1.75rem] bg-white text-[#4a90b0] border border-[#eee] p-5 sm:p-8">
        <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#5ba3c9]/25 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f497ba]">
              Manager finance
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold mt-2">Expense Tracker</h2>
            <p className="mt-2 text-sm text-[#6b6b6b] max-w-xl">
              Log daily bakery spends, manage products, and export day / week / month financial reports.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            {tab === 'tracker' ? (
              <button type="button" onClick={openAddEntry} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f4a6b8] px-4 py-3 text-sm font-bold text-[#4a90b0]">
                <Plus size={16} /> Add expense
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setProductForm(emptyProduct)
                  setProductModal('add')
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f4a6b8] px-4 py-3 text-sm font-bold text-[#4a90b0]"
              >
                <Plus size={16} /> Add product
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('tracker')}
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold border ${tab === 'tracker' ? 'bg-[#f4a6b8] text-[#4a90b0] border-[#f4a6b8]' : 'bg-white border-[#eee] text-[#4a90b0]'}`}
        >
          <Wallet size={14} className="inline mr-1.5" /> Daily tracker
        </button>
        <button
          type="button"
          onClick={() => setTab('products')}
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold border ${tab === 'products' ? 'bg-[#f4a6b8] text-[#4a90b0] border-[#f4a6b8]' : 'bg-white border-[#eee] text-[#4a90b0]'}`}
        >
          <Package size={14} className="inline mr-1.5" /> Products
        </button>
      </div>

      {message && <div className="rounded-xl bg-emerald-50 text-emerald-800 text-sm px-3 py-2">{message}</div>}
      {error && <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>}

      {tab === 'tracker' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Entries" value={summary.count} icon={Wallet} accent="ink" />
            <StatCard title="Total Amount" value={money(summary.totalAmount)} accent="gold" delay={0.05} />
            <StatCard title="Total Nos" value={summary.totalNos} accent="sage" delay={0.1} />
            <StatCard title="Total Qty" value={summary.totalQty} accent="berry" delay={0.15} />
          </div>

          <div className="surface-card p-3 sm:p-4 space-y-3">
            <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2">
                {['day', 'week', 'month'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold uppercase tracking-wide border ${
                      filter === f ? 'bg-[#a7d8f0] text-[#4a90b0] border-[#a7d8f0]' : 'bg-white border-[#eee] text-[#6b6b6b]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
                <input
                  type="date"
                  className="rounded-xl border border-[#d4eaf5] bg-[#ffffff] px-3 py-2 text-sm"
                  value={anchorDate}
                  onChange={(e) => setAnchorDate(e.target.value)}
                />
                <input
                  className="rounded-xl border border-[#d4eaf5] bg-[#ffffff] px-3 py-2 text-sm min-w-[160px]"
                  placeholder="Search product…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!entries.length}
                  onClick={() => exportExpenseExcel(entries, { label: exportLabel })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#f4c9d4] bg-white px-3 py-2 text-sm font-medium disabled:opacity-50"
                >
                  <FileSpreadsheet size={15} /> Excel
                </button>
                <button
                  type="button"
                  disabled={!entries.length}
                  onClick={() =>
                    exportExpensePDF(entries, {
                      label: exportLabel,
                      periodLabel: range ? `${range.start} to ${range.end}` : periodLabel,
                    }, BAKERY_NAME)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#f4c9d4] bg-white px-3 py-2 text-sm font-medium disabled:opacity-50"
                >
                  <FileText size={15} /> PDF
                </button>
              </div>
            </div>
            <p className="text-xs text-[#525252]">
              Showing <strong className="text-[#4a90b0]">{periodLabel}</strong>
              {range ? ` (${range.start} to ${range.end})` : ''}
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="animate-spin text-[#4a90b0]" />
            </div>
          ) : (
            <DataTable columns={entryColumns} rows={entries} empty="No expenses in this period. Add your first entry." />
          )}
        </>
      )}

      {tab === 'products' && (
        <div className="space-y-4">
          <p className="text-sm text-[#525252]">
            Manage bakery expense products. These appear in the expense form for quick selection.
          </p>
          <DataTable columns={productColumns} rows={products} empty="No products yet." />
        </div>
      )}

      <Modal open={!!entryModal} onClose={() => setEntryModal(null)} title={entryModal && entryModal !== 'add' ? 'Edit expense' : 'Add expense'}>
        <form onSubmit={saveEntry} className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#4a90b0] uppercase tracking-wide">Date</span>
            <input
              type="date"
              required
              className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
              value={entryForm.expense_date}
              onChange={(e) => setEntryForm({ ...entryForm, expense_date: e.target.value })}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#4a90b0] uppercase tracking-wide">Product</span>
            <select
              className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
              value={entryForm.product_id}
              onChange={(e) => onPickProduct(e.target.value)}
            >
              <option value="">Custom / type below</option>
              {activeProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.unit})
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#4a90b0] uppercase tracking-wide">Product name</span>
            <input
              required
              className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
              value={entryForm.product_name}
              onChange={(e) => setEntryForm({ ...entryForm, product_name: e.target.value })}
            />
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#4a90b0] uppercase tracking-wide">Nos</span>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
                value={entryForm.nos}
                onChange={(e) => setEntryForm({ ...entryForm, nos: e.target.value })}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#4a90b0] uppercase tracking-wide">Qty</span>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
                value={entryForm.qty}
                onChange={(e) => setEntryForm({ ...entryForm, qty: e.target.value })}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#4a90b0] uppercase tracking-wide">Amount</span>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
                value={entryForm.amount}
                onChange={(e) => setEntryForm({ ...entryForm, amount: e.target.value })}
              />
            </label>
          </div>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#4a90b0] uppercase tracking-wide">Notes</span>
            <textarea
              rows={2}
              className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
              value={entryForm.notes}
              onChange={(e) => setEntryForm({ ...entryForm, notes: e.target.value })}
            />
          </label>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => setEntryModal(null)} className="flex-1 rounded-xl border border-[#f4c9d4] py-2.5 text-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 rounded-xl bg-[#f4a6b8] text-[#4a90b0] py-2.5 text-sm font-semibold disabled:opacity-60">
              {saving ? <Loader2 className="animate-spin mx-auto" size={16} /> : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!productModal} onClose={() => setProductModal(null)} title={productModal && productModal !== 'add' ? 'Edit product' : 'Add product'}>
        <form onSubmit={saveProduct} className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#4a90b0] uppercase tracking-wide">Product name</span>
            <input
              required
              className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
              value={productForm.name}
              onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#4a90b0] uppercase tracking-wide">Unit</span>
            <input
              required
              className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
              value={productForm.unit}
              onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
              placeholder="kg / L / pcs"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#4a90b0] uppercase tracking-wide">Notes</span>
            <textarea
              rows={2}
              className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
              value={productForm.notes}
              onChange={(e) => setProductForm({ ...productForm, notes: e.target.value })}
            />
          </label>
          {productModal !== 'add' && (
            <label className="flex items-center gap-2 text-sm text-[#4a90b0]">
              <input
                type="checkbox"
                checked={productForm.is_active}
                onChange={(e) => setProductForm({ ...productForm, is_active: e.target.checked })}
              />
              Active
            </label>
          )}
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => setProductModal(null)} className="flex-1 rounded-xl border border-[#f4c9d4] py-2.5 text-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 rounded-xl bg-[#f4a6b8] text-[#4a90b0] py-2.5 text-sm font-semibold disabled:opacity-60">
              {saving ? <Loader2 className="animate-spin mx-auto" size={16} /> : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Confirm delete">
        <p className="text-sm text-[#525252] mb-4">
          Delete {deleteTarget?.type === 'product' ? 'product' : 'expense'}{' '}
          <strong>{deleteTarget?.row?.name || deleteTarget?.row?.product_name}</strong>?
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setDeleteTarget(null)} className="flex-1 rounded-xl border border-[#f4c9d4] py-2.5 text-sm">
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={confirmDelete}
            className="flex-1 rounded-xl bg-red-700 text-white py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {saving ? <Loader2 className="animate-spin mx-auto" size={16} /> : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
