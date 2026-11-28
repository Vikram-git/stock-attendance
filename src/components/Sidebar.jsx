import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  Users,
  CalendarCheck,
  Umbrella,
  FileBarChart,
  Settings,
  LogOut,
  X,
  QrCode,
  ScanLine,
  Wallet,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BAKERY_NAME } from '../services/supabase'
import clsx from 'clsx'

const managerLinks = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/inventory', label: 'Stock Management', icon: Package },
  { to: '/employees', label: 'Employee Management', icon: Users },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/checkin-qr', label: 'Bakery QR Gate', icon: QrCode },
  { to: '/leaves', label: 'Leave Requests', icon: Umbrella },
  { to: '/expenses', label: 'Expense Tracker', icon: Wallet },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const employeeLinks = [
  { to: '/check-in', label: 'Secure Check-In', icon: ScanLine },
  { to: '/my-attendance', label: 'My Attendance', icon: CalendarCheck },
  { to: '/my-leaves', label: 'Leave Requests', icon: Umbrella },
  { to: '/my-reports', label: 'My Reports', icon: FileBarChart },
]

export default function Sidebar({ open, onClose }) {
  const { isManager, logout, profile } = useAuth()
  const links = isManager ? managerLinks : employeeLinks

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex w-[min(18rem,88vw)] flex-col bg-[#14110F] text-[#FFFCFA] transition-transform duration-300 lg:static lg:w-[17.5rem] lg:translate-x-0 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="relative overflow-hidden border-b border-white/8 px-5 py-6">
          <div className="absolute -right-6 -top-8 h-28 w-28 rounded-full bg-[#C6A15B]/20 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C6A15B]">
                Atelier Ops
              </p>
              <p className="mt-2 font-display text-[1.35rem] font-bold leading-tight truncate">
                {BAKERY_NAME}
              </p>
              <p className="mt-1 text-xs text-[#A39A8F]">
                {isManager ? 'Manager console' : 'Staff portal'}
              </p>
            </div>
            <button type="button" className="lg:hidden rounded-lg p-1.5 hover:bg-white/10" onClick={onClose}>
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                clsx(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-[#C6A15B] text-[#14110F] shadow-[0_10px_30px_-12px_rgba(198,161,91,0.8)]'
                    : 'text-[#C9C2B8] hover:bg-white/6 hover:text-white'
                )
              }
            >
              <Icon size={18} className="shrink-0 opacity-90" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/8 p-4">
          <div className="mb-3 rounded-2xl bg-white/5 px-3 py-3 ring-1 ring-white/8">
            <p className="text-sm font-semibold truncate">{profile?.full_name}</p>
            <p className="text-xs text-[#A39A8F] truncate mt-0.5">{profile?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-[#C9C2B8] transition-colors hover:bg-white/8 hover:text-white"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  )
}
