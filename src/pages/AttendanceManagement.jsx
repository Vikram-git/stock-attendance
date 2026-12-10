import { useEffect, useMemo, useState } from 'react'
import { Eye, FileDown, Plus, Pencil } from 'lucide-react'
import StatCard from '../components/StatCard'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import AttendanceCalendar from '../components/AttendanceCalendar'
import { fetchTodayOverview, correctAttendance, addManualAttendance, fetchEmployeeAttendance } from '../services/attendanceService'
import { fetchLeaves } from '../services/leaveService'
import { fetchHolidays } from '../services/settingsService'
import { useSettings } from '../hooks/useSettings'
import { formatTime, buildMonthDays, computeAttendanceStats, statusColor } from '../utils/attendanceCalc'
import { exportAttendancePDF, exportAttendanceCSV, exportCombinedAttendanceCSV } from '../services/reportService'
import { format } from 'date-fns'
import { BAKERY_NAME } from '../services/supabase'

export default function AttendanceManagement() {
  const { settings, holidays: settingsHolidays } = useSettings()
  const [overview, setOverview] = useState(null)
  const [leaves, setLeaves] = useState([])
  const [holidays, setHolidays] = useState([])
  const [filters, setFilters] = useState({ name: '', employeeId: '', status: '' })
  const [viewEmployee, setViewEmployee] = useState(null)
  const [empAttendance, setEmpAttendance] = useState([])
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [correctModal, setCorrectModal] = useState(null)
  const [manualModal, setManualModal] = useState(false)
  const [form, setForm] = useState({
    employee_id: '',
    attendance_date: format(new Date(), 'yyyy-MM-dd'),
    new_status: 'present',
    check_in_time: '',
    reason: '',
  })

  async function load() {
    const [o, l, h] = await Promise.all([
      fetchTodayOverview(),
      fetchLeaves(),
      fetchHolidays(),
    ])
    setOverview(o)
    setLeaves(l.leaves || [])
    setHolidays(h.holidays || settingsHolidays || [])
  }

  useEffect(() => {
    load().catch(console.error)
  }, [])

  useEffect(() => {
    if (!viewEmployee) return
    fetchEmployeeAttendance(viewEmployee.id, month, year)
      .then((d) => setEmpAttendance(d.attendance || []))
      .catch(console.error)
  }, [viewEmployee, month, year])

  const rows = useMemo(() => {
    const employees = overview?.employees || []
    const todayAtt = overview?.todayAttendance || []
    const attMap = Object.fromEntries(todayAtt.map((a) => [a.employee_id, a]))
    const leaveToday = new Set(
      (leaves || [])
        .filter((l) => l.status === 'approved' && l.leave_date === format(new Date(), 'yyyy-MM-dd'))
        .map((l) => l.employee_id)
    )

    return employees
      .map((emp, idx) => {
        const att = attMap[emp.id]
        let status = 'absent'
        if (att?.status === 'present') status = 'present'
        else if (att?.status === 'leave' || leaveToday.has(emp.id)) status = 'leave'
        else if (att?.status) status = att.status

        return {
          ...emp,
          sno: idx + 1,
          todayStatus: status,
          check_in_time: att?.check_in_time || null,
          check_out_time: att?.check_out_time || null,
        }
      })
      .filter((r) => {
        if (filters.name && !r.full_name.toLowerCase().includes(filters.name.toLowerCase())) return false
        if (filters.employeeId && !(r.employee_id || '').toLowerCase().includes(filters.employeeId.toLowerCase())) return false
        if (filters.status && r.todayStatus !== filters.status) return false
        return true
      })
  }, [overview, leaves, filters])

  const empLeaves = leaves.filter((l) => l.employee_id === viewEmployee?.id)
  const monthDays = useMemo(() => {
    if (!viewEmployee) return []
    return buildMonthDays({
      year,
      month,
      attendanceRecords: empAttendance,
      leaveRequests: empLeaves,
      holidays,
      workingDays: settings?.working_days || [1, 2, 3, 4, 5, 6],
      weeklyOffs: settings?.weekly_offs || [0],
    })
  }, [viewEmployee, year, month, empAttendance, empLeaves, holidays, settings])

  const stats = useMemo(() => computeAttendanceStats(monthDays), [monthDays])

  async function handleCorrect(e) {
    e.preventDefault()
    await correctAttendance({
      employee_id: form.employee_id || correctModal?.id,
      attendance_date: form.attendance_date,
      new_status: form.new_status,
      check_in_time: form.check_in_time || undefined,
      reason: form.reason,
    })
    setCorrectModal(null)
    await load()
  }

  async function handleManual(e) {
    e.preventDefault()
    await addManualAttendance({
      employee_id: form.employee_id,
      attendance_date: form.attendance_date,
      status: form.new_status,
      check_in_time: form.check_in_time || undefined,
      reason: form.reason,
    })
    setManualModal(false)
    await load()
  }

  function downloadCombined() {
    const csvRows = rows.map((r, i) => ({
      'S.No': i + 1,
      Date: format(new Date(), 'yyyy-MM-dd'),
      'Employee Name': r.full_name,
      'Employee ID': r.employee_id || '',
      Email: r.email,
      'Attendance Status': statusColor(r.todayStatus).label,
      'Check-in Time': formatTime(r.check_in_time),
      'Check-out Time': formatTime(r.check_out_time),
    }))
    exportCombinedAttendanceCSV(csvRows)
  }

  const columns = [
    { key: 'sno', label: 'S.No' },
    { key: 'full_name', label: 'Employee Name' },
    { key: 'employee_id', label: 'Employee ID' },
    { key: 'email', label: 'Email' },
    {
      key: 'todayStatus',
      label: "Today's Attendance",
      render: (row) => (
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusColor(row.todayStatus).soft} ${statusColor(row.todayStatus).text}`}>
          {statusColor(row.todayStatus).label}
        </span>
      ),
    },
    {
      key: 'check_in_time',
      label: 'Check-in Time',
      render: (row) => formatTime(row.check_in_time),
    },
    {
      key: 'check_out_time',
      label: 'Check-out Time',
      render: (row) => formatTime(row.check_out_time),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          <button type="button" title="View calendar" onClick={() => { setViewEmployee(row); setMonth(new Date().getMonth()+1); setYear(new Date().getFullYear()) }} className="rounded-lg border border-[#f4c9d4] p-1.5">
            <Eye size={14} />
          </button>
          <button type="button" title="Correct" onClick={() => { setCorrectModal(row); setForm({ ...form, employee_id: row.id, attendance_date: format(new Date(), 'yyyy-MM-dd'), reason: '' }) }} className="rounded-lg border border-[#f4c9d4] p-1.5">
            <Pencil size={14} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard title="Total Employees" value={overview?.totalEmployees ?? 0} accent="coffee" />
        <StatCard title="Present Today" value={overview?.presentToday ?? 0} accent="green" delay={0.05} />
        <StatCard title="Absent Today" value={overview?.absentToday ?? 0} accent="red" delay={0.1} />
        <StatCard title="On Leave" value={overview?.onLeaveToday ?? 0} accent="amber" delay={0.15} />
        <StatCard title="Attendance %" value={`${overview?.attendancePercentage ?? 0}%`} accent="blue" delay={0.2} />
      </div>

      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex flex-wrap gap-2">
          <input className="rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" placeholder="Filter name" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
          <input className="rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" placeholder="Employee ID" value={filters.employeeId} onChange={(e) => setFilters({ ...filters, employeeId: e.target.value })} />
          <select className="rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All statuses</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="leave">Leave</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={downloadCombined} className="inline-flex items-center gap-1.5 rounded-xl border border-[#f4c9d4] bg-white px-3 py-2 text-sm font-medium">
            <FileDown size={16} /> Combined CSV
          </button>
          <button type="button" onClick={() => { setManualModal(true); setForm({ employee_id: '', attendance_date: format(new Date(), 'yyyy-MM-dd'), new_status: 'present', check_in_time: '', reason: '' }) }} className="inline-flex items-center gap-1.5 rounded-xl bg-[#f4a6b8] text-[#000000] px-3 py-2 text-sm font-semibold">
            <Plus size={16} /> Manual Entry
          </button>
        </div>
      </div>

      <DataTable columns={columns} rows={rows} />

      <Modal open={!!viewEmployee} onClose={() => setViewEmployee(null)} title={`${viewEmployee?.full_name || ''} — Attendance`} wide>
        {viewEmployee && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <MiniStat label="Working Days" value={stats.totalWorkingDays} />
              <MiniStat label="Present" value={stats.daysPresent} />
              <MiniStat label="Absent" value={stats.daysAbsent} />
              <MiniStat label="Leaves" value={stats.approvedLeaves} />
              <MiniStat label="Attendance %" value={`${stats.attendancePercentage}%`} />
              <MiniStat label="Streak" value={stats.currentStreak} />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm"
                onClick={() =>
                  exportAttendanceCSV({
                    employee: viewEmployee,
                    days: monthDays,
                    monthLabel: format(new Date(year, month - 1, 1), 'yyyy-MM'),
                  })
                }
              >
                Download CSV
              </button>
              <button
                type="button"
                className="rounded-xl bg-[#f4a6b8] text-[#000000] px-3 py-2 text-sm"
                onClick={() =>
                  exportAttendancePDF({
                    employee: viewEmployee,
                    days: monthDays,
                    stats,
                    monthLabel: format(new Date(year, month - 1, 1), 'MMMM yyyy'),
                    bakeryName: settings?.bakery_name || BAKERY_NAME,
                  })
                }
              >
                Download PDF
              </button>
            </div>
            <AttendanceCalendar
              attendanceRecords={empAttendance}
              leaveRequests={empLeaves}
              holidays={holidays}
              workingDays={settings?.working_days || [1, 2, 3, 4, 5, 6]}
              weeklyOffs={settings?.weekly_offs || [0]}
              employeeName={viewEmployee.full_name}
              year={year}
              month={month}
              onMonthChange={(y, m) => { setYear(y); setMonth(m) }}
            />
          </div>
        )}
      </Modal>

      <Modal open={!!correctModal} onClose={() => setCorrectModal(null)} title="Correct Attendance">
        <form onSubmit={handleCorrect} className="space-y-3">
          <p className="text-sm text-[#737373]">Correcting for {correctModal?.full_name}</p>
          <input type="date" className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" value={form.attendance_date} onChange={(e) => setForm({ ...form, attendance_date: e.target.value })} required />
          <select className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" value={form.new_status} onChange={(e) => setForm({ ...form, new_status: e.target.value })}>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="leave">Leave</option>
            <option value="holiday">Holiday</option>
            <option value="weekly_off">Weekly Off</option>
          </select>
          <input type="datetime-local" className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" value={form.check_in_time} onChange={(e) => setForm({ ...form, check_in_time: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
          <textarea className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" placeholder="Reason (required for audit)" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required rows={3} />
          <button type="submit" className="w-full rounded-xl bg-[#f4a6b8] text-[#000000] py-2.5 text-sm font-semibold">Save Correction</button>
        </form>
      </Modal>

      <Modal open={manualModal} onClose={() => setManualModal(false)} title="Manual Attendance Entry">
        <form onSubmit={handleManual} className="space-y-3">
          <select className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} required>
            <option value="">Select employee</option>
            {(overview?.employees || []).map((e) => (
              <option key={e.id} value={e.id}>{e.full_name} ({e.employee_id})</option>
            ))}
          </select>
          <input type="date" className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" value={form.attendance_date} onChange={(e) => setForm({ ...form, attendance_date: e.target.value })} required />
          <select className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" value={form.new_status} onChange={(e) => setForm({ ...form, new_status: e.target.value })}>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="leave">Leave</option>
          </select>
          <textarea className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2 text-sm" placeholder="Reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required rows={3} />
          <button type="submit" className="w-full rounded-xl bg-[#f4a6b8] text-[#000000] py-2.5 text-sm font-semibold">Add Record</button>
        </form>
      </Modal>
    </div>
  )
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-xl bg-[#FBF7F2] px-3 py-2">
      <p className="text-[11px] text-[#737373]">{label}</p>
      <p className="font-display font-semibold text-[#000000]">{value}</p>
    </div>
  )
}
