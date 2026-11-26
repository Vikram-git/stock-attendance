import { supabase } from './supabase'
import { api } from './api'
import { v4 as uuidv4 } from './uuid'

export async function fetchInventory(params = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, v)
  })
  return api(`/api/inventory?${qs.toString()}`)
}

export async function fetchInventoryStats() {
  return api('/api/inventory/stats')
}

export async function createStock(payload) {
  return api('/api/inventory', { method: 'POST', body: payload })
}

export async function updateStock(id, payload) {
  return api(`/api/inventory/${id}`, { method: 'PATCH', body: payload })
}

export async function deleteStock(id) {
  return api(`/api/inventory/${id}`, { method: 'DELETE' })
}

export async function uploadStockImage(file) {
  const ext = file.name.split('.').pop()
  const path = `${Date.now()}-${uuidv4()}.${ext}`
  const { error } = await supabase.storage.from('stock-images').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  })
  if (error) throw error
  const { data } = supabase.storage.from('stock-images').getPublicUrl(path)
  return data.publicUrl
}
