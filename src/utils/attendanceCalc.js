import {
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isAfter,
  isBefore,
  isSameDay,
  startOfMonth,
  startOfDay,
} from 'date-fns'

/**
 * Build calendar day statuses for a month.
 * status: present | absent | leave | holiday | weekly_off | future | none
 */
export function buildMonthDays({
  year,
  month, // 1-12
  attendanceRecords = [],
  leaveRequests = [],
  holidays = [],
  workingDays = [1, 2, 3, 4, 5, 6],
  weeklyOffs = [0],
  today = new Date(),
}) {
  const start = startOfMonth(new Date(year, month - 1, 1))
  const end = endOfMonth(start)
  const days = eachDayOfInterval({ start, end })

  const attMap = Object.fromEntries(
    attendanceRecords.map((a) => [a.attendance_date, a])
  )
  const leaveMap = Object.fromEntries(
    leaveRequests
      .filter((l) => l.status === 'approved')
      .map((l) => [l.leave_date, l])
  )
  const holidayMap = Object.fromEntries(
    holidays.map((h) => [h.holiday_date, h])
  )

  const todayStart = startOfDay(today)

  return days.map((date) => {
    const key = format(date, 'yyyy-MM-dd')
    const dow = getDay(date) // 0 Sun
    const record = attMap[key]
    const leave = leaveMap[key]
    const holiday = holidayMap[key]
    const isFuture = isAfter(date, todayStart)
    const isToday = isSameDay(date, todayStart)

    let status = 'none'
    let checkInTime = record?.check_in_time || null
    let leaveInfo = leave || null
    let holidayInfo = holiday || null

    if (isFuture && !isToday) {
      status = 'future'
    } else if (holiday || record?.status === 'holiday') {
      status = 'holiday'
    } else if (weeklyOffs.includes(dow) || record?.status === 'weekly_off') {
      status = 'weekly_off'
    } else if (leave || record?.status === 'leave') {
      status = 'leave'
    } else if (record?.status === 'present') {
      status = 'present'
    } else if (workingDays.includes(dow) && (isBefore(date, todayStart) || isToday)) {
      // Past/today working day with no record = absent (today without check-in still pending until end of day — treat as absent only if past)
      if (isBefore(date, todayStart)) {
        status = 'absent'
      } else {
        status = record ? (record.status === 'absent' ? 'absent' : 'present') : 'none'
      }
    } else if (record?.status === 'absent') {
      status = 'absent'
    }

    return {
      date,
      key,
      status,
      checkInTime,
      leaveInfo,
      holidayInfo,
      record,
      isToday,
      isFuture,
    }
  })
}

export function computeAttendanceStats(monthDays) {
  // Scheduled working days: exclude weekly_off, holiday, leave, future
  const scheduled = monthDays.filter((d) =>
    !['weekly_off', 'holiday', 'leave', 'future'].includes(d.status)
  )

  const present = monthDays.filter((d) => d.status === 'present').length
  const absent = monthDays.filter((d) => d.status === 'absent').length
  const leave = monthDays.filter((d) => d.status === 'leave').length
  // Total working days = scheduled days that are not leave (leave already excluded from scheduled)
  // Spec: (Present / Total Scheduled Working Days) * 100
  // Do not count weekly offs, holidays, or approved leave as absences.
  const totalWorkingDays = scheduled.length
  const percentage =
    totalWorkingDays > 0 ? Math.round((present / totalWorkingDays) * 1000) / 10 : 0

  // Streak: consecutive present days ending at most recent past/today present
  let streak = 0
  const pastOrToday = [...monthDays]
    .filter((d) => !d.isFuture || d.isToday)
    .reverse()
  for (const d of pastOrToday) {
    if (d.status === 'present') streak += 1
    else if (['weekly_off', 'holiday', 'leave'].includes(d.status)) continue
    else break
  }

  return {
    totalWorkingDays,
    daysPresent: present,
    daysAbsent: absent,
    approvedLeaves: leave,
    attendancePercentage: percentage,
    currentStreak: streak,
  }
}

export function statusColor(status) {
  switch (status) {
    case 'present':
      return { bg: 'bg-emerald-500', soft: 'bg-emerald-100', text: 'text-emerald-800', label: 'Present' }
    case 'absent':
      return { bg: 'bg-red-500', soft: 'bg-red-100', text: 'text-red-800', label: 'Absent' }
    case 'leave':
      return { bg: 'bg-amber-400', soft: 'bg-amber-100', text: 'text-amber-900', label: 'Approved Leave' }
    case 'holiday':
    case 'weekly_off':
      return { bg: 'bg-blue-500', soft: 'bg-blue-100', text: 'text-blue-800', label: status === 'holiday' ? 'Holiday' : 'Weekly Off' }
    case 'future':
      return { bg: 'bg-stone-300', soft: 'bg-stone-100', text: 'text-stone-500', label: 'Upcoming' }
    default:
      return { bg: 'bg-stone-200', soft: 'bg-stone-50', text: 'text-stone-600', label: 'No Record' }
  }
}

export function formatTime(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
  } catch {
    return '—'
  }
}
