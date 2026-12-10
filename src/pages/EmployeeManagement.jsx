import { useEffect, useState } from 'react'
import { Plus, Pencil, KeyRound, UserX, Eye, EyeOff } from 'lucide-react'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import EmployeeForm from '../components/EmployeeForm'
import {
  fetchEmployees,
  createEmployee,
  updateEmployee,
  resetEmployeePassword,
  deleteEmployee,
} from '../services/employeeService'

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState([])
  const [modal, setModal] = useState(null)
  const [resetTarget, setResetTarget] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function load() {
    try {
      const data = await fetchEmployees()
      setEmployees(data.employees || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleSave(form) {
    if (modal && modal !== 'add') {
      await updateEmployee(modal.id, {
        full_name: form.full_name,
        email: form.email,
        employee_id: form.employee_id,
        account_status: form.account_status,
      })
    } else {
      await createEmployee(form)
    }
    setModal(null)
    setMessage('Employee saved successfully')
    await load()
  }

  async function handleReset() {
    await resetEmployeePassword(resetTarget.id, newPassword)
    setResetTarget(null)
    setNewPassword('')
    setMessage('Password reset successfully')
  }

  async function handleDelete(row) {
    if (!confirm(`Permanently delete ${row.full_name}? This cannot be undone.`)) return
    setError('')
    setMessage('')
    try {
      await deleteEmployee(row.id)
      setMessage(`${row.full_name} deleted`)
      await load()
    } catch (err) {
      setError(err.message || 'Failed to delete employee')
    }
  }

  const columns = [
    { key: 'sno', label: 'S.No', render: (_r, i) => i + 1 },
    { key: 'full_name', label: 'Name' },
    { key: 'employee_id', label: 'Employee ID' },
    { key: 'email', label: 'Email' },
    {
      key: 'account_status',
      label: 'Status',
      render: (row) => (
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            row.account_status === 'active'
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-stone-200 text-stone-600'
          }`}
        >
          {row.account_status}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          <button type="button" onClick={() => setModal(row)} className="rounded-lg border border-[#f4c9d4] p-1.5" title="Edit">
            <Pencil size={14} />
          </button>
          <button type="button" onClick={() => setResetTarget(row)} className="rounded-lg border border-[#f4c9d4] p-1.5" title="Reset password">
            <KeyRound size={14} />
          </button>
          <button type="button" onClick={() => handleDelete(row)} className="rounded-lg border border-red-200 p-1.5 text-red-600" title="Delete employee">
            <UserX size={14} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#000000]">Employees</h2>
          <p className="text-sm text-[#737373]">Create and manage employee accounts. Self-registration is disabled.</p>
        </div>
        <button
          type="button"
          onClick={() => setModal('add')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#f4a6b8] px-4 py-2.5 text-sm font-semibold text-[#000000]"
        >
          <Plus size={16} /> Add Employee
        </button>
      </div>

      {message && <div className="rounded-xl bg-emerald-50 text-emerald-700 text-sm px-3 py-2">{message}</div>}
      {error && <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>}

      <DataTable columns={columns} rows={employees} empty="No employees yet." />

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal && modal !== 'add' ? 'Edit Employee' : 'Add Employee'}>
        <EmployeeForm
          initial={modal && modal !== 'add' ? modal : null}
          onSubmit={handleSave}
          onCancel={() => setModal(null)}
        />
      </Modal>

      <Modal
        open={!!resetTarget}
        onClose={() => {
          setResetTarget(null)
          setShowResetPassword(false)
          setNewPassword('')
        }}
        title="Reset Password"
      >
        <p className="text-sm text-[#737373] mb-3">
          Set a new password for <strong>{resetTarget?.full_name}</strong>
        </p>
        <div className="relative mb-4">
          <input
            type={showResetPassword ? 'text' : 'password'}
            className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 pr-10 text-sm"
            placeholder="New password (min 6)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={6}
            autoComplete="new-password"
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#000000]"
            onClick={() => setShowResetPassword((v) => !v)}
            aria-label={showResetPassword ? 'Hide password' : 'Show password'}
          >
            {showResetPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setResetTarget(null)
              setShowResetPassword(false)
              setNewPassword('')
            }}
            className="flex-1 rounded-xl border border-[#f4c9d4] py-2.5 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={newPassword.length < 6}
            onClick={handleReset}
            className="flex-1 rounded-xl bg-[#f4a6b8] text-[#000000] py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            Reset
          </button>
        </div>
      </Modal>
    </div>
  )
}
