import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

import authRoutes from './routes/auth.js'
import attendanceRoutes from './routes/attendance.js'
import employeeRoutes from './routes/employees.js'
import leaveRoutes from './routes/leaves.js'
import inventoryRoutes from './routes/inventory.js'
import settingsRoutes from './routes/settings.js'
import checkinRoutes from './routes/checkin.js'
import expenseRoutes from './routes/expenses.js'
import { hasServiceRole } from './config/supabase.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const app = express()

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(
  cors({
    origin: (origin, cb) => {
      // Allow same-origin / non-browser / configured origins
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return cb(null, true)
      }
      if (/\.vercel\.app$/.test(new URL(origin).hostname)) {
        return cb(null, true)
      }
      return cb(null, true)
    },
    credentials: true,
  })
)
app.use(morgan(process.env.NODE_ENV === 'production' ? 'tiny' : 'dev'))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'bakery-stock-attendance',
    serviceRoleConfigured: hasServiceRole(),
    smtpConfigured: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS),
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/attendance', attendanceRoutes)
app.use('/api/checkin', checkinRoutes)
app.use('/api/employees', employeeRoutes)
app.use('/api/leaves', leaveRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/expenses', expenseRoutes)

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err)
  res.status(500).json({ error: 'Internal server error' })
})

export default app
