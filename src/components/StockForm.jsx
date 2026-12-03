import { useState } from 'react'
import { format } from 'date-fns'
import { Upload, Loader2 } from 'lucide-react'
import { uploadStockImage } from '../services/inventoryService'

export default function StockForm({ initial, defaultThreshold = 10, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    stock_name: initial?.stock_name || '',
    quantity: initial?.quantity ?? '',
    stock_date: initial?.stock_date || format(new Date(), 'yyyy-MM-dd'),
    low_stock_threshold: initial?.low_stock_threshold ?? defaultThreshold,
    image_url: initial?.image_url || '',
  })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(initial?.image_url || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function onFileChange(e) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.stock_name.trim()) {
      setError('Stock name is required')
      return
    }
    if (form.quantity === '' || Number.isNaN(Number(form.quantity))) {
      setError('Quantity must be a number')
      return
    }
    setLoading(true)
    try {
      let image_url = form.image_url
      if (file) {
        image_url = await uploadStockImage(file)
      }
      await onSubmit({
        ...form,
        quantity: Number(form.quantity),
        low_stock_threshold: Number(form.low_stock_threshold),
        image_url,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>
      )}
      <Field label="Stock Name">
        <input
          className="input"
          value={form.stock_name}
          onChange={(e) => update('stock_name', e.target.value)}
          placeholder="e.g. Whole Wheat Flour"
          required
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantity">
          <input
            className="input"
            type="number"
            min="0"
            step="0.01"
            value={form.quantity}
            onChange={(e) => update('quantity', e.target.value)}
            required
          />
        </Field>
        <Field label="Date">
          <input
            className="input"
            type="date"
            value={form.stock_date}
            onChange={(e) => update('stock_date', e.target.value)}
          />
        </Field>
      </div>
      <Field label="Low Stock Threshold">
        <input
          className="input"
          type="number"
          min="0"
          value={form.low_stock_threshold}
          onChange={(e) => update('low_stock_threshold', e.target.value)}
        />
      </Field>
      <Field label="Stock Image">
        <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#d4eaf5] bg-[#ffffff] px-4 py-6 cursor-pointer hover:border-[#5ba3c9] transition-colors">
          {preview ? (
            <img src={preview} alt="Preview" className="h-24 w-24 object-cover rounded-xl" />
          ) : (
            <Upload className="text-[#525252]" size={22} />
          )}
          <span className="text-xs text-[#525252]">Click to upload image</span>
          <input type="file" accept="image/*" className="hidden" onChange={onFileChange} />
        </label>
      </Field>
      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-ghost flex-1">
          Cancel
        </button>
        <button type="submit" disabled={loading} className="btn-primary flex-1 disabled:opacity-60">
          {loading ? <Loader2 className="animate-spin mx-auto" size={18} /> : initial ? 'Update Stock' : 'Add Stock'}
        </button>
      </div>
      <style>{`
        .input {
          width: 100%;
          border-radius: 0.9rem;
          border: 1px solid #e5e5e5;
          background: #ffffff;
          padding: 0.625rem 0.875rem;
          font-size: 0.875rem;
          outline: none;
          color: #4a90b0;
        }
        .input:focus { border-color: #5ba3c9; box-shadow: 0 0 0 3px rgba(198,161,91,0.2); }
      `}</style>
    </form>
  )
}

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[11px] font-bold text-[#525252] uppercase tracking-[0.12em]">{label}</span>
      {children}
    </label>
  )
}
