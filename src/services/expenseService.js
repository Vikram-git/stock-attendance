import { api } from './api'

export function fetchExpenseProducts() {
  return api('/api/expenses/products')
}

export function createExpenseProduct(payload) {
  return api('/api/expenses/products', { method: 'POST', body: payload })
}

export function updateExpenseProduct(id, payload) {
  return api(`/api/expenses/products/${id}`, { method: 'PATCH', body: payload })
}

export function deleteExpenseProduct(id) {
  return api(`/api/expenses/products/${id}`, { method: 'DELETE' })
}

export function fetchExpenseEntries(params = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, v)
  })
  const q = qs.toString()
  return api(`/api/expenses/entries${q ? `?${q}` : ''}`)
}

export function createExpenseEntry(payload) {
  return api('/api/expenses/entries', { method: 'POST', body: payload })
}

export function updateExpenseEntry(id, payload) {
  return api(`/api/expenses/entries/${id}`, { method: 'PATCH', body: payload })
}

export function deleteExpenseEntry(id) {
  return api(`/api/expenses/entries/${id}`, { method: 'DELETE' })
}
