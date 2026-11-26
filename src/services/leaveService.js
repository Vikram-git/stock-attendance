import { api } from './api'

export async function fetchLeaves(status) {
  const qs = status ? `?status=${status}` : ''
  return api(`/api/leaves${qs}`)
}

export async function submitLeave(payload) {
  return api('/api/leaves', { method: 'POST', body: payload })
}

export async function updateLeave(id, payload) {
  return api(`/api/leaves/${id}`, { method: 'PUT', body: payload })
}

export async function cancelLeave(id) {
  return api(`/api/leaves/${id}`, { method: 'DELETE' })
}

export async function reviewLeave(id, status, manager_notes) {
  return api(`/api/leaves/${id}`, {
    method: 'PATCH',
    body: { status, manager_notes },
  })
}
