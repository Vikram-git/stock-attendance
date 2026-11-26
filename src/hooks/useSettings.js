import { useEffect, useState } from 'react'
import { fetchSettings, fetchHolidays } from '../services/settingsService'

export function useSettings() {
  const [settings, setSettings] = useState(null)
  const [holidays, setHolidays] = useState([])
  const [loading, setLoading] = useState(true)

  async function reload() {
    setLoading(true)
    try {
      const [s, h] = await Promise.all([fetchSettings(), fetchHolidays()])
      setSettings(s.settings)
      setHolidays(h.holidays || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    reload()
  }, [])

  return { settings, holidays, loading, reload, setSettings }
}
