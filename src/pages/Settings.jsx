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
        bakery_latitude: settings.bakery_latitude ?? '',
        bakery_longitude: settings.bakery_longitude ?? '',
        geofence_radius_meters: settings.geofence_radius_meters ?? 100,
        require_geofence: Boolean(settings.require_geofence),
        require_qr_checkin: settings.require_qr_checkin !== false,
        qr_rotate_seconds: settings.qr_rotate_seconds ?? 45,
      })
    }
  }, [settings])

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError('Geolocation not supported on this device')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          bakery_latitude: Number(pos.coords.latitude.toFixed(6)),
          bakery_longitude: Number(pos.coords.longitude.toFixed(6)),
        }))
        setMessage('Bakery coordinates captured from this device')
      },
      (err) => setError(err.message || 'Unable to read location')
    )
  }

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
      await updateSettings({
        ...form,
        bakery_latitude: form.bakery_latitude === '' ? null : Number(form.bakery_latitude),
        bakery_longitude: form.bakery_longitude === '' ? null : Number(form.bakery_longitude),
        geofence_radius_meters: Number(form.geofence_radius_meters),
        qr_rotate_seconds: Number(form.qr_rotate_seconds),
      })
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

  if (!form) return <p className="text-[#737373]">Loading settings…</p>

  return (
    <div className="space-y-6 max-w-3xl">
      {message && <div className="rounded-xl bg-emerald-50 text-emerald-700 text-sm px-3 py-2">{message}</div>}
      {error && <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>}

      <form onSubmit={handleSave} className="rounded-2xl border border-[#f4c9d4]/80 bg-white p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#4a90b0]">Bakery & Inventory</h3>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#4a90b0] uppercase">Bakery Name</span>
          <input className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm" value={form.bakery_name} onChange={(e) => setForm({ ...form, bakery_name: e.target.value })} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#4a90b0] uppercase">Default Low-Stock Threshold</span>
          <input type="number" min="0" className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm" value={form.default_low_stock_threshold} onChange={(e) => setForm({ ...form, default_low_stock_threshold: Number(e.target.value) })} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#4a90b0] uppercase">Manager Notification Email</span>
          <input type="email" className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm" value={form.manager_notification_email} onChange={(e) => setForm({ ...form, manager_notification_email: e.target.value })} />
        </label>

        <div>
          <p className="text-xs font-semibold text-[#4a90b0] uppercase mb-2">Working Days</p>
          <div className="flex flex-wrap gap-2">
            {DAY_LABELS.map((label, day) => (
              <button
                key={label}
                type="button"
                onClick={() => toggleDay(day, 'working_days')}
                className={`rounded-xl px-3 py-2 text-sm font-medium border ${
                  form.working_days.includes(day)
                    ? 'bg-[#f4a6b8] text-[#4a90b0] border-[#4a90b0]'
                    : 'bg-white text-[#4a90b0] border-[#f4c9d4]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#4a90b0] uppercase mb-2">Weekly Offs</p>
          <div className="flex flex-wrap gap-2">
            {DAY_LABELS.map((label, day) => (
              <button
                key={label}
                type="button"
                onClick={() => toggleDay(day, 'weekly_offs')}
                className={`rounded-xl px-3 py-2 text-sm font-medium border ${
                  form.weekly_offs.includes(day)
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-[#4a90b0] border-[#f4c9d4]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-[#f4c9d4] pt-4 space-y-3">
          <h4 className="font-display text-base font-semibold text-[#4a90b0]">Anti-cheat check-in</h4>
          <label className="flex items-center gap-2 text-sm text-[#4a90b0]">
            <input
              type="checkbox"
              checked={form.require_qr_checkin}
              onChange={(e) => setForm({ ...form, require_qr_checkin: e.target.checked })}
            />
            Require bakery QR for employee check-in
          </label>
          <label className="flex items-center gap-2 text-sm text-[#4a90b0]">
            <input
              type="checkbox"
              checked={form.require_geofence}
              onChange={(e) => setForm({ ...form, require_geofence: e.target.checked })}
            />
            Require GPS near bakery (geofence)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#4a90b0] uppercase">Bakery Latitude</span>
              <input
                type="number"
                step="any"
                className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
                value={form.bakery_latitude}
                onChange={(e) => setForm({ ...form, bakery_latitude: e.target.value })}
                placeholder="e.g. 28.6139"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#4a90b0] uppercase">Bakery Longitude</span>
              <input
                type="number"
                step="any"
                className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
                value={form.bakery_longitude}
                onChange={(e) => setForm({ ...form, bakery_longitude: e.target.value })}
                placeholder="e.g. 77.2090"
              />
            </label>
          </div>
          <button type="button" onClick={useMyLocation} className="btn-ghost text-xs">
            Use this device location as bakery
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#4a90b0] uppercase">Geofence radius (meters)</span>
              <input
                type="number"
                min="20"
                className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
                value={form.geofence_radius_meters}
                onChange={(e) => setForm({ ...form, geofence_radius_meters: e.target.value })}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#4a90b0] uppercase">QR rotate every (seconds)</span>
              <input
                type="number"
                min="20"
                max="300"
                className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
                value={form.qr_rotate_seconds}
                onChange={(e) => setForm({ ...form, qr_rotate_seconds: e.target.value })}
              />
            </label>
          </div>
        </div>

        <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#f4a6b8] px-4 py-2.5 text-sm font-semibold text-[#4a90b0]">
          <Save size={16} /> Save Settings
        </button>
      </form>

      <div className="rounded-2xl border border-[#f4c9d4]/80 bg-white p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#4a90b0]">Holidays</h3>
        <form onSubmit={handleAddHoliday} className="flex flex-wrap gap-2">
          <input type="date" required className="rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" value={holidayForm.holiday_date} onChange={(e) => setHolidayForm({ ...holidayForm, holiday_date: e.target.value })} />
          <input placeholder="Holiday title" required className="flex-1 min-w-[160px] rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" value={holidayForm.title} onChange={(e) => setHolidayForm({ ...holidayForm, title: e.target.value })} />
          <button type="submit" className="inline-flex items-center gap-1 rounded-xl bg-[#f4a6b8] text-[#4a90b0] px-3 py-2 text-sm font-semibold">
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
          {!holidays.length && <li className="text-sm text-[#737373]">No holidays configured.</li>}
        </ul>
      </div>
    </div>
  )
}
