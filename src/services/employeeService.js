import { api } from './api'

export async function fetchEmployees() {
  return api('/api/employees')
}

export async function createEmployee(payload) {
  return api('/api/employees', { method: 'POST', body: payload })
}

export async function updateEmployee(id, payload) {
  return api(`/api/employees/${id}`, { method: 'PATCH', body: payload })
}

export async function resetEmployeePassword(id, password) {
  return api(`/api/employees/${id}/reset-password`, {
    method: 'POST',
    body: { password },
  })
}

export async function deleteEmployee(id) {
  return api(`/api/employees/${id}`, { method: 'DELETE' })
}

/** @deprecated use deleteEmployee */
export async function deactivateEmployee(id) {
  return deleteEmployee(id)
}
