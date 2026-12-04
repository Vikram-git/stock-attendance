import { useCallback, useEffect, useMemo, useState } from 'react'
import { FileDown, Loader2 } from 'lucide-react'
import { endOfWeek, format, startOfWeek } from 'date-fns'
import { fetchInventory } from '../services/inventoryService'
import { fetchTodayOverview } from '../services/attendanceService'
import { fetchExpenseEntries } from '../services/expenseService'
import {
  exportStockCSV,
  exportStockPDF,
  exportCombinedAttendanceCSV,
  exportExpenseExcel,
  exportExpensePDF,
} from '../services/reportService'
import { formatTime, statusColor } from '../utils/attendanceCalc'
import { useSettings } from '../hooks/useSettings'
import { BAKERY_NAME } from '../services/supabase'

export default function Reports() {
  const { settings } = useSettings()
  const bakeryName = settings?.bakery_name || BAKERY_NAME
  const [inventory, setInventory] = useState([])
  const [overview, setOverview] = useState(null)

  const [expenseFilter, setExpenseFilter] = useState('month')
  const [expenseDate, setExpenseDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [expenseEntries, setExpenseEntries] = useState([])
  const [expenseRange, setExpenseRange] = useState(null)
  const [expenseSummary, setExpenseSummary] = useState(null)
  const [expenseLoading, setExpenseLoading] = useState(false)

  useEffect(() => {
    fetchInventory().then((d) => setInventory(d.inventory || []))
    fetchTodayOverview().then(setOverview).catch(console.error)
  }, [])

  const loadExpenses = useCallback(async () => {
    setExpenseLoading(true)
    try {
      const data = await fetchExpenseEntries({ filter: expenseFilter, date: expenseDate })
      setExpenseEntries(data.entries || [])
      setExpenseRange(data.range || null)
      setExpenseSummary(data.summary || null)
    } catch (err) {
      console.error(err)
      setExpenseEntries([])
      setExpenseRange(null)
      setExpenseSummary(null)
    } finally {
      setExpenseLoading(false)
    }
  }, [expenseFilter, expenseDate])

  useEffect(() => {
    loadExpenses()
  }, [loadExpenses])

  const expensePeriodLabel = useMemo(() => {
    if (expenseRange?.start && expenseRange?.end) {
      return `${expenseRange.start} to ${expenseRange.end}`
    }
    const d = new Date(`${expenseDate}T00:00:00`)
    if (expenseFilter === 'week') {
      const from = startOfWeek(d, { weekStartsOn: 1 })
      const to = endOfWeek(d, { weekStartsOn: 1 })
      return `${format(from, 'dd MMM')} – ${format(to, 'dd MMM yyyy')}`
    }
    if (expenseFilter === 'month') return format(d, 'MMMM yyyy')
    return format(d, 'dd MMM yyyy')
  }, [expenseDate, expenseFilter, expenseRange])

  const expenseExportLabel = useMemo(() => {
    if (expenseFilter === 'week') return `week-${expenseDate}`
    if (expenseFilter === 'month') return format(new Date(`${expenseDate}T00:00:00`), 'yyyy-MM')
    return expenseDate
  }, [expenseDate, expenseFilter])

  function downloadAttendanceCombined() {
    const today = format(new Date(), 'yyyy-MM-dd')
    const attMap = Object.fromEntries((overview?.todayAttendance || []).map((a) => [a.employee_id, a]))
    const rows = (overview?.employees || []).map((emp, i) => {
      const att = attMap[emp.id]
      const status = att?.status || 'absent'
      return {
        'S.No': i + 1,
        Date: today,
        'Employee Name': emp.full_name,
        'Employee ID': emp.employee_id || '',
        Email: emp.email,
        'Attendance Status': statusColor(status).label,
        'Check-in Time': formatTime(att?.check_in_time),
        'Check-out Time': formatTime(att?.check_out_time),
      }
    })
    exportCombinedAttendanceCSV(rows)
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-[#f4c9d4]/80 bg-white p-6">
        <h3 className="font-display text-lg font-semibold text-[#4a90b0] mb-2">Stock Reports</h3>
        <p className="text-sm text-[#737373] mb-4">
          Export the full inventory table as PDF or CSV ({inventory.length} items).
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => exportStockPDF(inventory, bakeryName)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f4a6b8] px-4 py-2.5 text-sm font-semibold text-[#4a90b0]"
          >
            <FileDown size={16} /> Stock PDF
          </button>
          <button
            type="button"
            onClick={() => exportStockCSV(inventory)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#f4c9d4] px-4 py-2.5 text-sm font-medium"
          >
            <FileDown size={16} /> Stock CSV
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-[#f4c9d4]/80 bg-white p-6">
        <h3 className="font-display text-lg font-semibold text-[#4a90b0] mb-2">Attendance Reports</h3>
        <p className="text-sm text-[#737373] mb-4">
          Download today&apos;s combined attendance report for all employees. For individual monthly PDFs, open an employee from Attendance Management.
        </p>
        <button
          type="button"
          onClick={downloadAttendanceCombined}
          className="inline-flex items-center gap-2 rounded-xl bg-[#f4a6b8] px-4 py-2.5 text-sm font-semibold text-[#4a90b0]"
        >
          <FileDown size={16} /> Combined Attendance CSV
        </button>
      </div>

      <div className="rounded-2xl border border-[#f4c9d4]/80 bg-white p-6 md:col-span-2">
        <h3 className="font-display text-lg font-semibold text-[#4a90b0] mb-2">Expense Tracker Reports</h3>
        <p className="text-sm text-[#737373] mb-4">
          Export expense entries for a day, week, or month as Excel (CSV) or PDF.
        </p>

        <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-4">
          <div className="flex flex-wrap gap-2">
            {['day', 'week', 'month'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setExpenseFilter(f)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold border capitalize ${
                  expenseFilter === f
                    ? 'bg-[#a7d8f0] text-[#4a90b0] border-[#a7d8f0]'
                    : 'bg-white border-[#eee] text-[#6b6b6b]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1 text-xs font-semibold text-[#6b6b6b]">
            Anchor date
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="rounded-xl border border-[#eee] px-3 py-2 text-sm font-medium text-[#4a90b0]"
            />
          </label>
        </div>

        <div className="mb-4 text-sm text-[#6b6b6b]">
          {expenseLoading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" /> Loading expenses…
            </span>
          ) : (
            <>
              Showing <strong className="text-[#4a90b0]">{expensePeriodLabel}</strong>
              {' · '}
              {expenseEntries.length} entries
              {expenseSummary?.totalAmount != null && (
                <>
                  {' · '}
                  Total{' '}
                  <strong className="text-[#4a90b0]">
                    ₹{Number(expenseSummary.totalAmount).toLocaleString('en-IN')}
                  </strong>
                </>
              )}
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={expenseLoading || expenseEntries.length === 0}
            onClick={() => exportExpenseExcel(expenseEntries, { label: expenseExportLabel })}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f4a6b8] px-4 py-2.5 text-sm font-semibold text-[#4a90b0] disabled:opacity-50"
          >
            <FileDown size={16} /> Expense Excel
          </button>
          <button
            type="button"
            disabled={expenseLoading || expenseEntries.length === 0}
            onClick={() =>
              exportExpensePDF(
                expenseEntries,
                { label: expenseExportLabel, periodLabel: expensePeriodLabel },
                bakeryName
              )
            }
            className="inline-flex items-center gap-2 rounded-xl border border-[#a7d8f0] px-4 py-2.5 text-sm font-semibold text-[#4a90b0] disabled:opacity-50"
          >
            <FileDown size={16} /> Expense PDF
          </button>
        </div>
      </div>
    </div>
  )
}
