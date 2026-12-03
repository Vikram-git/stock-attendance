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
import BrandLogo from './BrandLogo'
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
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex w-[min(16.5rem,88vw)] flex-col bg-[#fff0f4] text-[#4a90b0] transition-transform duration-300 lg:static lg:w-[15.5rem] lg:translate-x-0 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] border-r border-[#f5d6e0]',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="relative overflow-hidden border-b border-[#f5d6e0] px-4 py-5">
          <div className="absolute -right-8 top-0 h-24 w-24 rounded-full bg-[#a7d8f0]/35 blur-2xl" />
          <div className="absolute -left-6 bottom-0 h-20 w-20 rounded-full bg-[#f4a6b8]/40 blur-2xl" />
          <div className="relative flex items-start justify-between gap-2">
            <BrandLogo
              variant="wordmark"
              tone="blue"
              animate={false}
              imgClassName="h-10 w-auto max-w-[160px] object-contain object-left"
            />
            <button
              type="button"
              className="lg:hidden rounded-lg p-1.5 text-[#4a90b0] hover:bg-[#f9c9d6]/45"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="relative mt-2 text-[11px] font-medium text-[#8a6b74]">
            {isManager ? 'Manager console' : 'Staff portal'}
          </p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                clsx(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-[#f4a6b8] text-[#4a90b0] shadow-sm'
                    : 'text-[#3a3a3a] hover:bg-[#a7d8f0]/35 hover:text-[#4a90b0]'
                )
              }
            >
              <Icon size={18} className="shrink-0 opacity-90" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#f5d6e0] p-3">
          <div className="mb-2 rounded-2xl bg-white/80 px-3 py-2.5 ring-1 ring-[#f0d5dc]">
            <p className="text-sm font-semibold truncate text-[#4a90b0]">{profile?.full_name}</p>
            <p className="text-xs text-[#8a6b74] truncate mt-0.5">{profile?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-[#5c5c5c] transition-colors hover:bg-[#a7d8f0]/35 hover:text-[#4a90b0]"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  )
}
