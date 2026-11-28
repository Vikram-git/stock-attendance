import nodemailer from 'nodemailer'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

let transporter = null

function getTransporter() {
  if (transporter) return transporter
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } = process.env
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null
  }
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  })
  return transporter
}

export async function sendAttendanceNotification({ employee, checkInTime, attendanceDate }) {
  const to = process.env.MANAGER_NOTIFICATION_EMAIL || 'vikrock516@gmail.com'
  const subject = 'Employee Attendance Login Notification'
  const loginTime = new Date(checkInTime).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
  const dateStr = new Date(attendanceDate + 'T00:00:00').toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const text = [
    'Employee Attendance Login Notification',
    '',
    `Employee Name: ${employee.full_name}`,
    `Employee ID: ${employee.employee_id || 'N/A'}`,
    `Email: ${employee.email}`,
    `Date: ${dateStr}`,
    `Login Time: ${loginTime}`,
    'Status: PRESENT',
  ].join('\n')

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #e8d5c4; border-radius: 12px; overflow: hidden;">
      <div style="background: #6F4E37; color: #fff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">La Patisserie Madras</h2>
        <p style="margin: 6px 0 0; opacity: 0.9; font-size: 14px;">Attendance Login Notification</p>
      </div>
      <div style="padding: 24px; background: #FBF7F2; color: #3D2B1F;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr><td style="padding: 8px 0; color: #8B7355;">Employee Name</td><td style="padding: 8px 0; font-weight: 600;">${employee.full_name}</td></tr>
          <tr><td style="padding: 8px 0; color: #8B7355;">Employee ID</td><td style="padding: 8px 0; font-weight: 600;">${employee.employee_id || 'N/A'}</td></tr>
          <tr><td style="padding: 8px 0; color: #8B7355;">Email</td><td style="padding: 8px 0; font-weight: 600;">${employee.email}</td></tr>
          <tr><td style="padding: 8px 0; color: #8B7355;">Date</td><td style="padding: 8px 0; font-weight: 600;">${dateStr}</td></tr>
          <tr><td style="padding: 8px 0; color: #8B7355;">Login Time</td><td style="padding: 8px 0; font-weight: 600;">${loginTime}</td></tr>
          <tr><td style="padding: 8px 0; color: #8B7355;">Status</td><td style="padding: 8px 0;"><span style="background:#16A34A;color:#fff;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;">PRESENT</span></td></tr>
        </table>
      </div>
    </div>
  `

  const transport = getTransporter()
  if (!transport) {
    console.warn('[email] SMTP not configured — attendance email logged only')
    console.log('[email]', { to, subject, text })
    return { sent: false, reason: 'SMTP not configured', logged: true }
  }

  await transport.sendMail({
    from: process.env.SMTP_FROM || SMTP_USER_FALLBACK(),
    to,
    subject,
    text,
    html,
  })

  return { sent: true }
}

function SMTP_USER_FALLBACK() {
  return process.env.SMTP_USER || 'noreply@bakery.com'
}
