import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import StatCard from '../components/StatCard'
import AttendanceCalendar from '../components/AttendanceCalendar'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../hooks/useSettings'
import { fetchEmployeeAttendance } from '../services/attendanceService'
import { fetchLeaves } from '../services/leaveService'
import { buildMonthDays, computeAttendanceStats } from '../utils/attendanceCalc'
import { Link } from 'react-router-dom'
import { CalendarCheck, UserCheck, UserX, Umbrella, Percent, Flame, ScanLine } from 'lucide-react'

export default function EmployeeDashboard() {
  const { profile } = useAuth()
  const { settings, holidays } = useSettings()
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [attendance, setAttendance] = useState([])
  const [leaves, setLeaves] = useState([])
  const [yearAttendance, setYearAttendance] = useState([])

  useEffect(() => {
    if (!profile?.id) return
    fetchEmployeeAttendance(profile.id, month, year)
      .then((d) => setAttendance(d.attendance || []))
      .catch(console.error)
    fetchLeaves().then((d) => setLeaves(d.leaves || [])).catch(console.error)
  }, [profile?.id, month, year])

  useEffect(() => {
    if (!profile?.id) return
    // Load full year for yearly overview
    Promise.all(
      Array.from({ length: 12 }, (_, i) => fetchEmployeeAttendance(profile.id, i + 1, year))
    ).then((results) => {
      setYearAttendance(results.flatMap((r) => r.attendance || []))
    }).catch(console.error)
  }, [profile?.id, year])

  const monthDays = useMemo(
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

  const stats = useMemo(() => computeAttendanceStats(monthDays), [monthDays])

  const yearlyStats = useMemo(() => {
    let present = 0
    let leave = 0
    for (let m = 1; m <= 12; m++) {
      const days = buildMonthDays({
        year,
        month: m,
        attendanceRecords: yearAttendance,
        leaveRequests: leaves,
        holidays,
        workingDays: settings?.working_days || [1, 2, 3, 4, 5, 6],
        weeklyOffs: settings?.weekly_offs || [0],
      })
      const s = computeAttendanceStats(days)
      present += s.daysPresent
      leave += s.approvedLeaves
    }
    return { present, leave }
  }, [year, yearAttendance, leaves, holidays, settings])

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#5ba3c9]/40 bg-[#ffffff] px-4 py-3 text-sm text-[#4a90b0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p>Attendance is only marked via bakery QR check-in — login alone does not count.</p>
        <Link to="/check-in" className="inline-flex items-center gap-1.5 rounded-xl bg-[#f4a6b8] text-[#4a90b0] px-3 py-2 text-xs font-semibold">
          <ScanLine size={14} /> Go to Check-In
        </Link>
      </div>

      <div className="rounded-2xl sm:rounded-3xl bg-white p-5 sm:p-6 text-[#4a90b0] border border-[#eee]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f497ba]">Hello, {profile?.full_name?.split(' ')[0]}</p>
        <h2 className="font-display text-xl sm:text-2xl font-bold mt-2">Your attendance</h2>
        <p className="text-xs sm:text-sm text-[#6b6b6b] mt-1 break-all">
          ID: {profile?.employee_id || '—'} · {profile?.email}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard title="Total Working Days" value={stats.totalWorkingDays} icon={CalendarCheck} accent="coffee" />
        <StatCard title="Days Present" value={stats.daysPresent} icon={UserCheck} accent="green" delay={0.05} />
        <StatCard title="Days Absent" value={stats.daysAbsent} icon={UserX} accent="red" delay={0.1} />
        <StatCard title="Approved Leaves" value={stats.approvedLeaves} icon={Umbrella} accent="amber" delay={0.15} />
        <StatCard title="Attendance %" value={`${stats.attendancePercentage}%`} icon={Percent} accent="blue" delay={0.2} />
        <StatCard title="Current Streak" value={stats.currentStreak} icon={Flame} accent="orange" delay={0.25} />
      </div>

      <div className="rounded-2xl border border-[#f4c9d4]/80 bg-white p-4 flex flex-wrap gap-4 text-sm text-[#4a90b0]">
        <span>
          <strong className="font-display">{year}</strong> yearly present days: {yearlyStats.present}
        </span>
        <span>Approved leaves this year: {yearlyStats.leave}</span>
      </div>

      <AttendanceCalendar
        attendanceRecords={attendance}
        leaveRequests={leaves}
        holidays={holidays}
        workingDays={settings?.working_days || [1, 2, 3, 4, 5, 6]}
        weeklyOffs={settings?.weekly_offs || [0]}
        employeeName={profile?.full_name}
        year={year}
        month={month}
        onMonthChange={(y, m) => {
          setYear(y)
          setMonth(m)
        }}
      />
    </div>
  )
}
