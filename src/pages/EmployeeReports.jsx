import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { FileDown } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../hooks/useSettings'
import { fetchEmployeeAttendance } from '../services/attendanceService'
import { fetchLeaves } from '../services/leaveService'
import { buildMonthDays, computeAttendanceStats } from '../utils/attendanceCalc'
import { exportAttendanceCSV, exportAttendancePDF } from '../services/reportService'
import { BAKERY_NAME } from '../services/supabase'

export default function EmployeeReports() {
  const { profile } = useAuth()
  const { settings, holidays } = useSettings()
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [attendance, setAttendance] = useState([])
  const [leaves, setLeaves] = useState([])

  useEffect(() => {
    if (!profile?.id) return
    fetchEmployeeAttendance(profile.id, month, year).then((d) => setAttendance(d.attendance || []))
    fetchLeaves().then((d) => setLeaves(d.leaves || []))
  }, [profile?.id, month, year])

  const days = useMemo(
    () =>
      buildMonthDays({
        year,
        month,
        attendanceRecords: attendance,
        leaveRequests: leaves,
        holidays,
        workingDays: settings?.working_days || [1, 2, 3, 4, 5, 6],
        weeklyOffs: settings?.weekly_offs || [0],
      }),
    [year, month, attendance, leaves, holidays, settings]
  )
  const stats = useMemo(() => computeAttendanceStats(days), [days])
  const monthLabel = format(new Date(year, month - 1, 1), 'MMMM yyyy')

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="rounded-2xl border border-[#f4c9d4]/80 bg-white p-6">
        <h2 className="font-display text-xl font-semibold text-[#000000] mb-1">Download Attendance Report</h2>
        <p className="text-sm text-[#737373] mb-6">
          You can only download your own attendance data for the selected month.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#000000] uppercase">Month</span>
            <select
              className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {format(new Date(2024, i, 1), 'MMMM')}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#000000] uppercase">Year</span>
            <select
              className="w-full rounded-xl border border-[#f4c9d4] px-3 py-2.5 text-sm"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {[year - 1, year, year + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="rounded-xl bg-[#FBF7F2] p-4 mb-6 grid grid-cols-2 gap-3 text-sm">
          <div>Working days: <strong>{stats.totalWorkingDays}</strong></div>
          <div>Present: <strong>{stats.daysPresent}</strong></div>
          <div>Absent: <strong>{stats.daysAbsent}</strong></div>
          <div>Leaves: <strong>{stats.approvedLeaves}</strong></div>
          <div className="col-span-2">Attendance: <strong>{stats.attendancePercentage}%</strong></div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              exportAttendancePDF({
                employee: profile,
                days,
                stats,
                monthLabel,
                bakeryName: settings?.bakery_name || BAKERY_NAME,
              })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#f4a6b8] px-4 py-2.5 text-sm font-semibold text-[#000000]"
          >
            <FileDown size={16} /> Download PDF
          </button>
          <button
            type="button"
            onClick={() =>
              exportAttendanceCSV({
                employee: profile,
                days,
                monthLabel: format(new Date(year, month - 1, 1), 'yyyy-MM'),
              })
            }
            className="inline-flex items-center gap-2 rounded-xl border border-[#f4c9d4] px-4 py-2.5 text-sm font-medium text-[#000000]"
          >
            <FileDown size={16} /> Download CSV
          </button>
        </div>
      </div>
    </div>
  )
}
