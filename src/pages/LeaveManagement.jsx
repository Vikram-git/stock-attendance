import { useEffect, useRef, useState } from 'react'
import { format } from 'date-fns'
import { Check, X, Plus, Pencil, Trash2, Loader2 } from 'lucide-react'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import {
  fetchLeaves,
  submitLeave,
  updateLeave,
  cancelLeave,
  reviewLeave,
} from '../services/leaveService'

const LEAVE_TYPES = [
  { value: 'casual', label: 'Casual Leave' },
  { value: 'sick', label: 'Sick Leave' },
  { value: 'personal', label: 'Personal Leave' },
  { value: 'emergency', label: 'Emergency Leave' },
]

const emptyForm = () => ({
  leave_date: format(new Date(), 'yyyy-MM-dd'),
  leave_type: 'casual',
  reason: '',
  additional_notes: '',
})

export default function LeaveManagement() {
  const { isManager, profile } = useAuth()
  const [leaves, setLeaves] = useState([])
  const [filter, setFilter] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submitLock = useRef(false)

  async function load() {
    const data = await fetchLeaves(filter || undefined)
    setLeaves(data.leaves || [])
  }

  useEffect(() => {
    load().catch(console.error)
  }, [filter])

  function openCreate() {
    setEditing(null)
    setForm(emptyForm())
    setError('')
    setOpen(true)
  }

  function openEdit(row) {
    setEditing(row)
    setForm({
      leave_date: row.leave_date,
      leave_type: row.leave_type,
      reason: row.reason || '',
      additional_notes: row.additional_notes || '',
    })
    setError('')
    setOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitLock.current || submitting) return
    submitLock.current = true
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      if (editing) {
        await updateLeave(editing.id, form)
        setMessage('Leave request updated')
      } else {
        await submitLeave(form)
        setMessage('Leave request submitted')
      }
      setOpen(false)
      setEditing(null)
      setForm(emptyForm())
      await load()
    } catch (err) {
      setError(err.message || 'Failed to save leave request')
    } finally {
      setSubmitting(false)
      // brief unlock delay prevents accidental double-fires
      setTimeout(() => {
        submitLock.current = false
      }, 600)
    }
  }

  async function handleReview(id, status) {
    if (submitLock.current) return
    submitLock.current = true
    try {
      const notes = status === 'rejected' ? prompt('Rejection notes (optional):') || '' : ''
      await reviewLeave(id, status, notes)
      setMessage(`Leave ${status}`)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setTimeout(() => {
        submitLock.current = false
      }, 400)
    }
  }

  async function handleCancel(row) {
    if (!confirm(`Cancel leave request for ${row.leave_date}?`)) return
    try {
      await cancelLeave(row.id)
      setMessage('Leave request cancelled')
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  const pending = leaves.filter((l) => l.status === 'pending').length
  const approved = leaves.filter((l) => l.status === 'approved').length
  const rejected = leaves.filter((l) => l.status === 'rejected').length

  const columns = [
    { key: 'sno', label: 'S.No', render: (_r, i) => i + 1 },
    ...(isManager
      ? [
          {
            key: 'employee',
            label: 'Employee',
            render: (row) => row.profiles?.full_name || '—',
          },
        ]
      : []),
    { key: 'leave_date', label: 'Leave Date' },
    {
      key: 'leave_type',
      label: 'Type',
      render: (row) => LEAVE_TYPES.find((t) => t.value === row.leave_type)?.label || row.leave_type,
    },
    { key: 'reason', label: 'Reason' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
            row.status === 'approved'
              ? 'bg-emerald-100 text-emerald-700'
              : row.status === 'rejected'
                ? 'bg-red-100 text-red-700'
                : 'bg-amber-100 text-amber-800'
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => {
        if (isManager) {
          if (row.status !== 'pending') {
            return <span className="text-xs text-[#525252]">—</span>
          }
          return (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleReview(row.id, 'approved')}
                className="rounded-lg bg-[#f4a6b8] text-[#4a90b0] p-1.5"
                title="Approve"
              >
                <Check size={14} />
              </button>
              <button
                type="button"
                onClick={() => handleReview(row.id, 'rejected')}
                className="rounded-lg bg-[#f4a6b8] text-[#4a90b0] p-1.5"
                title="Reject"
              >
                <X size={14} />
              </button>
            </div>
          )
        }

        if (row.status !== 'pending') {
          return <span className="text-xs text-[#525252]">—</span>
        }

        return (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => openEdit(row)}
              className="rounded-lg border border-[#d4eaf5] p-1.5 text-[#4a90b0] hover:bg-[#eef7fc]"
              title="Edit"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleCancel(row)}
              className="rounded-lg border border-[#4a90b0]/30 p-1.5 text-[#4a90b0] hover:bg-[#4a90b0]/8"
              title="Cancel request"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
          <p className="text-xs text-amber-800">Pending</p>
          <p className="font-display text-2xl font-semibold text-amber-900">{pending}</p>
        </div>
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
          <p className="text-xs text-emerald-800">Approved</p>
          <p className="font-display text-2xl font-semibold text-emerald-900">{approved}</p>
        </div>
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4">
          <p className="text-xs text-red-800">Rejected</p>
          <p className="font-display text-2xl font-semibold text-red-900">{rejected}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          className="rounded-xl border border-[#d4eaf5] px-3 py-2 text-sm bg-[#ffffff]"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        {!isManager && (
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus size={16} /> Request Leave
          </button>
        )}
      </div>

      {message && (
        <div className="rounded-xl bg-emerald-50 text-emerald-700 text-sm px-3 py-2">{message}</div>
      )}
      {error && !open && (
        <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>
      )}

      <DataTable columns={columns} rows={leaves} empty="No leave requests." />

      <Modal
        open={open}
        onClose={() => {
          if (submitting) return
          setOpen(false)
          setEditing(null)
          setError('')
        }}
        title={editing ? 'Edit Leave Request' : 'Submit Leave Request'}
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && (
            <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>
          )}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#525252] uppercase tracking-[0.12em]">Employee Name</span>
            <input
              className="w-full rounded-xl border border-[#d4eaf5] px-3 py-2 text-sm bg-[#ffffff]"
              value={profile?.full_name || ''}
              disabled
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#525252] uppercase tracking-[0.12em]">Leave Date</span>
            <input
              type="date"
              className="w-full rounded-xl border border-[#d4eaf5] px-3 py-2 text-sm"
              value={form.leave_date}
              onChange={(e) => setForm({ ...form, leave_date: e.target.value })}
              required
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#525252] uppercase tracking-[0.12em]">Leave Type</span>
            <select
              className="w-full rounded-xl border border-[#d4eaf5] px-3 py-2 text-sm"
              value={form.leave_type}
              onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
            >
              {LEAVE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#525252] uppercase tracking-[0.12em]">Reason</span>
            <textarea
              className="w-full rounded-xl border border-[#d4eaf5] px-3 py-2 text-sm"
              rows={3}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              required
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#525252] uppercase tracking-[0.12em]">Additional Notes</span>
            <textarea
              className="w-full rounded-xl border border-[#d4eaf5] px-3 py-2 text-sm"
              rows={2}
              value={form.additional_notes}
              onChange={(e) => setForm({ ...form, additional_notes: e.target.value })}
            />
          </label>
          <button type="submit" disabled={submitting} className="btn-primary w-full disabled:opacity-60">
            {submitting ? (
              <Loader2 className="animate-spin" size={18} />
            ) : editing ? (
              'Save Changes'
            ) : (
              'Submit Request'
            )}
          </button>
        </form>
      </Modal>
    </div>
  )
}
