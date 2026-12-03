import { useEffect, useState } from 'react'
import { FileDown } from 'lucide-react'
import { fetchInventory } from '../services/inventoryService'
import { fetchTodayOverview } from '../services/attendanceService'
import { exportStockCSV, exportStockPDF, exportCombinedAttendanceCSV } from '../services/reportService'
import { formatTime, statusColor } from '../utils/attendanceCalc'
import { format } from 'date-fns'
import { useSettings } from '../hooks/useSettings'
import { BAKERY_NAME } from '../services/supabase'

export default function Reports() {
  const { settings } = useSettings()
  const [inventory, setInventory] = useState([])
  const [overview, setOverview] = useState(null)

  useEffect(() => {
    fetchInventory().then((d) => setInventory(d.inventory || []))
    fetchTodayOverview().then(setOverview).catch(console.error)
  }, [])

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
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => exportStockPDF(inventory, settings?.bakery_name || BAKERY_NAME)}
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
    </div>
  )
}
