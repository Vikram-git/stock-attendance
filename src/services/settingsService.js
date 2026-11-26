import { api } from './api'

export async function fetchSettings() {
  return api('/api/settings')
}

export async function updateSettings(payload) {
  return api('/api/settings', { method: 'PATCH', body: payload })
}

export async function fetchHolidays() {
  return api('/api/settings/holidays')
}

export async function addHoliday(payload) {
  return api('/api/settings/holidays', { method: 'POST', body: payload })
}

export async function deleteHoliday(id) {
  return api(`/api/settings/holidays/${id}`, { method: 'DELETE' })
}
