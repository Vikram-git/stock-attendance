import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import Papa from 'papaparse'
import { format } from 'date-fns'
import { BAKERY_NAME } from './supabase'
import { formatTime, statusColor } from '../utils/attendanceCalc'
import {
  drawBrandHeader,
  drawPageFooter,
  ensurePdfBrand,
  pdfBodyFont,
  pdfTableStyles,
} from './pdfBrand'

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function exportStockCSV(items) {
  const rows = items.map((item, i) => ({
    'S.No': item.serial_no ?? i + 1,
    Date: item.stock_date,
    'Stock Name': item.stock_name,
    Quantity: item.quantity,
  }))
  const csv = Papa.unparse(rows)
  downloadBlob(csv, `stock-report-${format(new Date(), 'yyyy-MM-dd')}.csv`, 'text/csv;charset=utf-8;')
}

export async function exportStockPDF(items, bakeryName = BAKERY_NAME) {
  const doc = new jsPDF()
  await ensurePdfBrand(doc)
  const pageWidth = doc.internal.pageSize.getWidth()
  let y = await drawBrandHeader(doc, { title: 'Stock Inventory Report', bakeryName })

  pdfBodyFont(doc, { size: 10 })
  doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy, hh:mm a')}`, 14, y)
  y += 6
  const totalQty = items.reduce((s, i) => s + Number(i.quantity || 0), 0)
  doc.text(`Total Items: ${items.length}  |  Total Quantity: ${totalQty}`, 14, y)

  autoTable(doc, {
    startY: y + 8,
    head: [['S.No', 'Date', 'Stock Name', 'Quantity']],
    body: items.map((item, i) => [
      item.serial_no ?? i + 1,
      item.stock_date,
      item.stock_name,
      item.quantity,
    ]),
    ...pdfTableStyles({ styles: { fontSize: 9, cellPadding: 3 } }),
  })

  drawPageFooter(doc)
  doc.save(`stock-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`)
}

export function exportAttendanceCSV({ employee, days, monthLabel }) {
  const rows = days
    .filter((d) => !['future'].includes(d.status))
    .map((d, i) => ({
      'S.No': i + 1,
      Date: d.key,
      'Employee Name': employee.full_name,
      'Employee ID': employee.employee_id || '',
      Email: employee.email,
      'Attendance Status': statusColor(d.status).label,
      'Check-in Time': formatTime(d.checkInTime),
    }))
  const csv = Papa.unparse(rows)
  const safeName = (employee.full_name || 'employee').replace(/\s+/g, '-')
  downloadBlob(
    csv,
    `attendance-${safeName}-${monthLabel}.csv`,
    'text/csv;charset=utf-8;'
  )
}

export async function exportAttendancePDF({
  employee,
  days,
  stats,
  monthLabel,
  bakeryName = BAKERY_NAME,
}) {
  const doc = new jsPDF()
  await ensurePdfBrand(doc)
  let y = await drawBrandHeader(doc, { title: 'Employee Attendance Report', bakeryName })

  pdfBodyFont(doc, { size: 10 })
  const lines = [
    `Employee: ${employee.full_name}`,
    `Employee ID: ${employee.employee_id || 'N/A'}`,
    `Email: ${employee.email}`,
    `Period: ${monthLabel}`,
    `Generated: ${format(new Date(), 'dd MMM yyyy, hh:mm a')}`,
  ]
  lines.forEach((line) => {
    doc.text(line, 14, y)
    y += 6
  })

  y += 4
  pdfBodyFont(doc, { size: 11, bold: true })
  doc.text('Summary', 14, y)
  y += 7
  pdfBodyFont(doc, { size: 9 })
  doc.text(
    `Working Days: ${stats.totalWorkingDays}  |  Present: ${stats.daysPresent}  |  Absent: ${stats.daysAbsent}  |  Leave: ${stats.approvedLeaves}  |  Attendance: ${stats.attendancePercentage}%`,
    14,
    y
  )

  autoTable(doc, {
    startY: y + 8,
    head: [['Date', 'Status', 'Check-in Time']],
    body: days
      .filter((d) => d.status !== 'future')
      .map((d) => [d.key, statusColor(d.status).label, formatTime(d.checkInTime)]),
    ...pdfTableStyles({ styles: { fontSize: 8, cellPadding: 2 } }),
  })

  drawPageFooter(doc)
  const safeName = (employee.full_name || 'employee').replace(/\s+/g, '-')
  doc.save(`attendance-${safeName}-${monthLabel}.pdf`)
}

export function exportCombinedAttendanceCSV(rows) {
  const csv = Papa.unparse(rows)
  downloadBlob(
    csv,
    `combined-attendance-${format(new Date(), 'yyyy-MM-dd')}.csv`,
    'text/csv;charset=utf-8;'
  )
}

export function exportExpenseExcel(entries, meta = {}) {
  const rows = (entries || []).map((e, i) => ({
    'S.No': i + 1,
    Date: e.expense_date,
    'Product Name': e.product_name,
    Nos: e.nos,
    Qty: e.qty,
    Amount: e.amount,
    Notes: e.notes || '',
  }))
  const csv = Papa.unparse(rows)
  const label = meta.label || format(new Date(), 'yyyy-MM-dd')
  downloadBlob(
    csv,
    `expense-report-${label}.csv`,
    'text/csv;charset=utf-8;'
  )
}

export async function exportExpensePDF(entries, meta = {}, bakeryName = BAKERY_NAME) {
  const doc = new jsPDF()
  await ensurePdfBrand(doc)
  const list = entries || []
  const totalAmount = list.reduce((s, e) => s + Number(e.amount || 0), 0)
  let y = await drawBrandHeader(doc, { title: 'Expense Financial Report', bakeryName })

  const safePeriod = String(meta.periodLabel || '-')
    .replace(/[→↔➔➞]/g, 'to')
    .replace(/[–—−]/g, '-')
    .replace(/₹/g, 'Rs.')
  const safeTotal = `Rs. ${totalAmount.toFixed(2)}`

  pdfBodyFont(doc, { size: 10 })
  doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy, hh:mm a')}`, 14, y)
  y += 6
  doc.text(
    `Period: ${safePeriod}  |  Entries: ${list.length}  |  Total: ${safeTotal}`,
    14,
    y
  )

  autoTable(doc, {
    startY: y + 8,
    head: [['S.No', 'Date', 'Product Name', 'Nos', 'Qty', 'Amount (Rs.)', 'Notes']],
    body: list.map((e, i) => [
      i + 1,
      e.expense_date,
      e.product_name,
      e.nos,
      e.qty,
      Number(e.amount || 0).toFixed(2),
      e.notes || '-',
    ]),
    ...pdfTableStyles({
      styles: { fontSize: 8, cellPadding: 2.5 },
      columnStyles: { 6: { cellWidth: 40 } },
    }),
  })

  drawPageFooter(doc)
  const label = meta.label || format(new Date(), 'yyyy-MM-dd')
  doc.save(`expense-report-${label}.pdf`)
}
