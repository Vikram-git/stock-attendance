import { api } from './api'

export async function checkIn() {
  return api('/api/attendance/check-in', { method: 'POST', body: {} })
}

export async function fetchTodayOverview() {
  return api('/api/attendance/overview/today')
}

export async function fetchEmployeeAttendance(employeeId, month, year) {
  const qs = new URLSearchParams()
  if (month) qs.set('month', month)
  if (year) qs.set('year', year)
  return api(`/api/attendance/employee/${employeeId}?${qs.toString()}`)
}

export async function correctAttendance(payload) {
  return api('/api/attendance/correct', { method: 'POST', body: payload })
}

export async function addManualAttendance(payload) {
  return api('/api/attendance/manual', { method: 'POST', body: payload })
}
