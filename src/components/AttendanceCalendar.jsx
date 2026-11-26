import { useMemo, useState } from 'react'
import {
  addMonths,
  format,
  getDay,
  startOfMonth,
  subMonths,
} from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { buildMonthDays, statusColor, formatTime } from '../utils/attendanceCalc'
import Modal from './Modal'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const WEEKDAYS_FULL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function AttendanceCalendar({
  attendanceRecords = [],
  leaveRequests = [],
  holidays = [],
  workingDays = [1, 2, 3, 4, 5, 6],
  weeklyOffs = [0],
  employeeName,
  year: controlledYear,
  month: controlledMonth,
  onMonthChange,
}) {
  const [internal, setInternal] = useState(() => ({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  }))
  const year = controlledYear ?? internal.year
  const month = controlledMonth ?? internal.month
  const [selected, setSelected] = useState(null)

  function setMonth(y, m) {
    if (onMonthChange) onMonthChange(y, m)
    else setInternal({ year: y, month: m })
  }

  const days = useMemo(
    () =>
      buildMonthDays({
        year,
        month,
        attendanceRecords,
        leaveRequests,
        holidays,
        workingDays,
        weeklyOffs,
      }),
    [year, month, attendanceRecords, leaveRequests, holidays, workingDays, weeklyOffs]
  )

  const startPad = getDay(startOfMonth(new Date(year, month - 1, 1)))
  const monthLabel = format(new Date(year, month - 1, 1), 'MMMM yyyy')

  function goPrev() {
    const d = subMonths(new Date(year, month - 1, 1), 1)
    setMonth(d.getFullYear(), d.getMonth() + 1)
  }
  function goNext() {
    const d = addMonths(new Date(year, month - 1, 1), 1)
    setMonth(d.getFullYear(), d.getMonth() + 1)
  }
  function goToday() {
    const n = new Date()
    setMonth(n.getFullYear(), n.getMonth() + 1)
  }

  const legend = [
    { status: 'present', label: 'Present' },
    { status: 'absent', label: 'Absent' },
    { status: 'leave', label: 'Leave' },
    { status: 'holiday', label: 'Holiday / Off' },
    { status: 'future', label: 'Future' },
  ]

  return (
    <div className="surface-card p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4">
        <h3 className="font-display text-base sm:text-lg font-bold text-[#14110F]">{monthLabel}</h3>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={goPrev} className="rounded-xl border border-[#D9D2C8] p-2.5 min-h-11 min-w-11 inline-flex items-center justify-center hover:bg-[#F3EFE8]" aria-label="Previous month">
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="rounded-xl border border-[#D9D2C8] px-3 py-2.5 text-xs font-semibold text-[#14110F] hover:bg-[#F3EFE8] min-h-11"
          >
            Today
          </button>
          <button type="button" onClick={goNext} className="rounded-xl border border-[#D9D2C8] p-2.5 min-h-11 min-w-11 inline-flex items-center justify-center hover:bg-[#F3EFE8]" aria-label="Next month">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-1.5">
        {WEEKDAYS.map((d, i) => (
          <div key={`${d}-${i}`} className="text-center text-[10px] sm:text-xs font-bold text-[#6F6860] py-1">
            <span className="sm:hidden">{d}</span>
            <span className="hidden sm:inline">{WEEKDAYS_FULL[i]}</span>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${year}-${month}`}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.2 }}
          className="grid grid-cols-7 gap-1 sm:gap-2"
        >
          {Array.from({ length: startPad }).map((_, i) => (
            <div key={`pad-${i}`} />
          ))}
          {days.map((day) => {
            const colors = statusColor(day.status)
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setSelected(day)}
                className={`cal-day min-h-10 sm:min-h-0 aspect-square rounded-lg sm:rounded-2xl ${colors.soft} ${colors.text} flex flex-col items-center justify-center gap-0.5 border border-transparent active:scale-95 ${
                  day.isToday ? 'ring-2 ring-[#C6A15B] ring-offset-1' : ''
                }`}
              >
                <span className="text-[11px] sm:text-sm font-semibold">{format(day.date, 'd')}</span>
                <span className={`h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full ${colors.bg}`} />
              </button>
            )
          })}
        </motion.div>
      </AnimatePresence>

      <div className="mt-3 sm:mt-4 flex flex-wrap gap-x-3 gap-y-2">
        {legend.map((l) => {
          const c = statusColor(l.status)
          return (
            <div key={l.status} className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#14110F]">
              <span className={`h-2.5 w-2.5 rounded-full ${c.bg}`} />
              {l.label}
            </div>
          )
        })}
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Day Details">
        {selected && (
          <div className="space-y-3 text-sm">
            <Row label="Date" value={format(selected.date, 'EEEE, dd MMMM yyyy')} />
            <Row label="Status" value={statusColor(selected.status).label} />
            <Row label="Check-in Time" value={formatTime(selected.checkInTime)} />
            <Row label="Employee" value={employeeName || '—'} />
            {selected.leaveInfo && (
              <>
                <Row label="Leave Type" value={selected.leaveInfo.leave_type} />
                <Row label="Reason" value={selected.leaveInfo.reason} />
              </>
            )}
            {selected.holidayInfo && (
              <Row label="Holiday" value={selected.holidayInfo.title} />
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-[#E8E2D8] pb-2">
      <span className="text-[#6F6860] shrink-0">{label}</span>
      <span className="font-medium text-[#14110F] text-right capitalize break-words">{value}</span>
    </div>
  )
}
