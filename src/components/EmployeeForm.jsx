import { useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'

export default function EmployeeForm({ initial, onSubmit, onCancel }) {
  const isEdit = Boolean(initial)
  const [form, setForm] = useState({
    full_name: initial?.full_name || '',
    email: initial?.email || '',
    employee_id: initial?.employee_id || '',
    password: '',
    account_status: initial?.account_status || 'active',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await onSubmit(form)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>}
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-[#6F4E37] uppercase tracking-wide">Full Name</span>
        <input
          className="w-full rounded-xl border border-[#E8D5C4] px-3 py-2.5 text-sm outline-none focus:border-[#F4A261] focus:ring-2 focus:ring-[#F4A261]/20"
          value={form.full_name}
          onChange={(e) => update('full_name', e.target.value)}
          required
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-[#6F4E37] uppercase tracking-wide">Email</span>
        <input
          type="email"
          className="w-full rounded-xl border border-[#E8D5C4] px-3 py-2.5 text-sm outline-none focus:border-[#F4A261] focus:ring-2 focus:ring-[#F4A261]/20"
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          required
          disabled={isEdit}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-[#6F4E37] uppercase tracking-wide">Employee ID</span>
        <input
          className="w-full rounded-xl border border-[#E8D5C4] px-3 py-2.5 text-sm outline-none focus:border-[#F4A261] focus:ring-2 focus:ring-[#F4A261]/20"
          value={form.employee_id}
          onChange={(e) => update('employee_id', e.target.value)}
          placeholder="e.g. EMP001"
        />
      </label>
      {!isEdit && (
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#6F4E37] uppercase tracking-wide">Password</span>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              className="w-full rounded-xl border border-[#E8D5C4] px-3 py-2.5 pr-10 text-sm outline-none focus:border-[#F4A261] focus:ring-2 focus:ring-[#F4A261]/20"
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              minLength={6}
              required
              autoComplete="new-password"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6F4E37]"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>
      )}
      {isEdit && (
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#6F4E37] uppercase tracking-wide">Account Status</span>
          <select
            className="w-full rounded-xl border border-[#E8D5C4] px-3 py-2.5 text-sm outline-none focus:border-[#F4A261]"
            value={form.account_status}
            onChange={(e) => update('account_status', e.target.value)}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
      )}
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-[#E8D5C4] px-4 py-2.5 text-sm font-medium text-[#6F4E37]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 rounded-xl bg-[#6F4E37] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4A3223] disabled:opacity-60"
        >
          {loading ? <Loader2 className="animate-spin mx-auto" size={18} /> : isEdit ? 'Save Changes' : 'Create Employee'}
        </button>
      </div>
    </form>
  )
}
