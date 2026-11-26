import { useEffect, useState } from 'react'
import { Plus, Trash2, Save } from 'lucide-react'
import { useSettings } from '../hooks/useSettings'
import { updateSettings, addHoliday, deleteHoliday } from '../services/settingsService'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function Settings() {
  const { settings, holidays, reload } = useSettings()
  const [form, setForm] = useState(null)
  const [holidayForm, setHolidayForm] = useState({ holiday_date: '', title: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (settings) {
      setForm({
        bakery_name: settings.bakery_name || '',
        default_low_stock_threshold: settings.default_low_stock_threshold ?? 10,
        manager_notification_email: settings.manager_notification_email || 'vikrock516@gmail.com',
        working_days: settings.working_days || [1, 2, 3, 4, 5, 6],
        weekly_offs: settings.weekly_offs || [0],
      })
    }
  }, [settings])

  function toggleDay(day, listKey) {
    setForm((f) => {
      const set = new Set(f[listKey])
      if (set.has(day)) set.delete(day)
      else set.add(day)
      return { ...f, [listKey]: Array.from(set).sort() }
    })
  }

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    try {
      await updateSettings(form)
      setMessage('Settings saved')
      await reload()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleAddHoliday(e) {
    e.preventDefault()
    await addHoliday(holidayForm)
    setHolidayForm({ holiday_date: '', title: '' })
    await reload()
  }

  if (!form) return <p className="text-[#8B7355]">Loading settings…</p>

  return (
    <div className="space-y-6 max-w-3xl">
      {message && <div className="rounded-xl bg-emerald-50 text-emerald-700 text-sm px-3 py-2">{message}</div>}
      {error && <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>}

      <form onSubmit={handleSave} className="rounded-2xl border border-[#E8D5C4]/80 bg-white p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#2C1E14]">Bakery & Inventory</h3>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#6F4E37] uppercase">Bakery Name</span>
          <input className="w-full rounded-xl border border-[#E8D5C4] px-3 py-2.5 text-sm" value={form.bakery_name} onChange={(e) => setForm({ ...form, bakery_name: e.target.value })} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#6F4E37] uppercase">Default Low-Stock Threshold</span>
          <input type="number" min="0" className="w-full rounded-xl border border-[#E8D5C4] px-3 py-2.5 text-sm" value={form.default_low_stock_threshold} onChange={(e) => setForm({ ...form, default_low_stock_threshold: Number(e.target.value) })} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#6F4E37] uppercase">Manager Notification Email</span>
          <input type="email" className="w-full rounded-xl border border-[#E8D5C4] px-3 py-2.5 text-sm" value={form.manager_notification_email} onChange={(e) => setForm({ ...form, manager_notification_email: e.target.value })} />
        </label>

        <div>
          <p className="text-xs font-semibold text-[#6F4E37] uppercase mb-2">Working Days</p>
          <div className="flex flex-wrap gap-2">
            {DAY_LABELS.map((label, day) => (
              <button
                key={label}
                type="button"
                onClick={() => toggleDay(day, 'working_days')}
                className={`rounded-xl px-3 py-2 text-sm font-medium border ${
                  form.working_days.includes(day)
                    ? 'bg-[#6F4E37] text-white border-[#6F4E37]'
                    : 'bg-white text-[#6F4E37] border-[#E8D5C4]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#6F4E37] uppercase mb-2">Weekly Offs</p>
          <div className="flex flex-wrap gap-2">
            {DAY_LABELS.map((label, day) => (
              <button
                key={label}
                type="button"
                onClick={() => toggleDay(day, 'weekly_offs')}
                className={`rounded-xl px-3 py-2 text-sm font-medium border ${
                  form.weekly_offs.includes(day)
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-[#6F4E37] border-[#E8D5C4]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#6F4E37] px-4 py-2.5 text-sm font-semibold text-white">
          <Save size={16} /> Save Settings
        </button>
      </form>

      <div className="rounded-2xl border border-[#E8D5C4]/80 bg-white p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#2C1E14]">Holidays</h3>
        <form onSubmit={handleAddHoliday} className="flex flex-wrap gap-2">
          <input type="date" required className="rounded-xl border border-[#E8D5C4] px-3 py-2 text-sm" value={holidayForm.holiday_date} onChange={(e) => setHolidayForm({ ...holidayForm, holiday_date: e.target.value })} />
          <input placeholder="Holiday title" required className="flex-1 min-w-[160px] rounded-xl border border-[#E8D5C4] px-3 py-2 text-sm" value={holidayForm.title} onChange={(e) => setHolidayForm({ ...holidayForm, title: e.target.value })} />
          <button type="submit" className="inline-flex items-center gap-1 rounded-xl bg-[#6F4E37] text-white px-3 py-2 text-sm font-semibold">
            <Plus size={14} /> Add
          </button>
        </form>
        <ul className="space-y-2">
          {holidays.map((h) => (
            <li key={h.id} className="flex items-center justify-between rounded-xl bg-[#FBF7F2] px-3 py-2 text-sm">
              <span>
                <strong>{h.holiday_date}</strong> — {h.title}
              </span>
              <button type="button" onClick={async () => { await deleteHoliday(h.id); await reload() }} className="text-red-600 p-1">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
          {!holidays.length && <li className="text-sm text-[#8B7355]">No holidays configured.</li>}
        </ul>
      </div>
    </div>
  )
}
