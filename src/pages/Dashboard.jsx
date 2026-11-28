import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Package,
  Users,
  UserCheck,
  UserX,
  AlertTriangle,
  Umbrella,
  ArrowRight,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts'
import { motion } from 'framer-motion'
import StatCard from '../components/StatCard'
import { fetchInventoryStats } from '../services/inventoryService'
import { fetchTodayOverview } from '../services/attendanceService'
import { fetchLeaves } from '../services/leaveService'
import { formatTime } from '../utils/attendanceCalc'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { profile } = useAuth()
  const [stock, setStock] = useState(null)
  const [attendance, setAttendance] = useState(null)
  const [pendingLeaves, setPendingLeaves] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [s, a, l] = await Promise.all([
          fetchInventoryStats(),
          fetchTodayOverview(),
          fetchLeaves('pending'),
        ])
        setStock(s)
        setAttendance(a)
        setPendingLeaves(l.leaves?.length || 0)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const chartData = (stock?.recentlyAdded || []).map((i) => ({
    name: i.stock_name.slice(0, 12),
    qty: Number(i.quantity),
  }))

  const attendanceBars = [
    { name: 'Present', value: attendance?.presentToday || 0, fill: '#111111' },
    { name: 'Absent', value: attendance?.absentToday || 0, fill: '#f497ba' },
    { name: 'Leave', value: attendance?.onLeaveToday || 0, fill: '#f4a6b8' },
  ]

  if (loading) {
    return <div className="text-[#525252]">Loading dashboard…</div>
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl sm:rounded-[1.75rem] bg-[#171717] p-5 sm:p-8 text-[#ffffff]"
      >
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'url(https://la-1-one.vercel.app/site/images/pastries.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            mixBlendMode: 'luminosity',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#171717] via-[#171717]/92 to-[#171717]/55" />
        <div className="absolute inset-x-0 top-0 h-24 brand-frost-top opacity-60" />
        <div className="relative z-10 max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f497ba]">
            Good day, {profile?.full_name?.split(' ')[0]}
          </p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold mt-2 leading-tight">
            Today at La Patisserie Madras
          </h2>
          <p className="mt-3 text-sm text-[#a3a3a3] max-w-xl hidden sm:block">
            Monitor pantry health, team presence, and leave queues from one calm operations view.
          </p>
        </div>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Stock Items" value={stock?.totalItems ?? 0} icon={Package} accent="ink" />
        <StatCard title="Total Quantity" value={stock?.totalQuantity ?? 0} accent="gold" delay={0.05} />
        <StatCard title="Low Stock" value={stock?.lowStockCount ?? 0} icon={AlertTriangle} accent="berry" delay={0.1} />
        <StatCard title="Pending Leaves" value={pendingLeaves} icon={Umbrella} accent="muted" delay={0.15} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Employees" value={attendance?.totalEmployees ?? 0} icon={Users} accent="ink" />
        <StatCard title="Present Today" value={attendance?.presentToday ?? 0} icon={UserCheck} accent="sage" delay={0.05} />
        <StatCard title="Absent Today" value={attendance?.absentToday ?? 0} icon={UserX} accent="berry" delay={0.1} />
        <StatCard title="Attendance %" value={`${attendance?.attendancePercentage ?? 0}%`} accent="gold" delay={0.15} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-lg font-bold text-[#111111]">Pantry snapshot</h3>
            <Link to="/inventory" className="text-xs font-semibold text-[#111111] flex items-center gap-1">
              Open stock <ArrowRight size={12} />
            </Link>
          </div>
          <div className="h-56">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="qty" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f497ba" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#f497ba" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4c9d4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#525252' }} stroke="#e5e5e5" />
                  <YAxis tick={{ fontSize: 11, fill: '#525252' }} stroke="#e5e5e5" />
                  <Tooltip />
                  <Area type="monotone" dataKey="qty" stroke="#111111" fill="url(#qty)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-[#525252] pt-16 text-center">Add stock to see analytics</p>
            )}
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-lg font-bold text-[#111111]">Attendance today</h3>
            <Link to="/attendance" className="text-xs font-semibold text-[#111111] flex items-center gap-1">
              Manage <ArrowRight size={12} />
            </Link>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceBars}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4c9d4" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#525252' }} stroke="#e5e5e5" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#525252' }} stroke="#e5e5e5" />
                <Tooltip />
                <Bar dataKey="value" radius={[10, 10, 0, 0]}>
                  {attendanceBars.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="surface-card p-5">
        <h3 className="font-display text-lg font-bold text-[#111111] mb-4">Recent check-ins</h3>
        <div className="space-y-2">
          {(attendance?.recentLogins || []).length === 0 && (
            <p className="text-sm text-[#525252]">No check-ins yet today.</p>
          )}
          {(attendance?.recentLogins || []).map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 rounded-2xl bg-[#ffffff] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[#111111]">{r.profiles?.full_name || 'Employee'}</p>
                <p className="text-xs text-[#525252]">{r.profiles?.employee_id} · {r.profiles?.email}</p>
              </div>
              <div className="text-right">
                <span className="inline-flex rounded-full bg-[#171717]/15 text-[#111111] text-xs font-bold px-2.5 py-1">
                  PRESENT
                </span>
                <p className="text-xs text-[#525252] mt-1">
                  In {formatTime(r.check_in_time)}
                  {r.check_out_time ? ` · Out ${formatTime(r.check_out_time)}` : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
