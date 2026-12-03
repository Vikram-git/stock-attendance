import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'

const titles = {
  '/dashboard': 'Overview',
  '/inventory': 'Stock Management',
  '/employees': 'Employee Management',
  '/attendance': 'Attendance Management',
  '/checkin-qr': 'Bakery QR Gate',
  '/leaves': 'Leave Requests',
  '/expenses': 'Expense Tracker',
  '/reports': 'Reports',
  '/settings': 'Settings',
  '/check-in': 'Secure Check-In',
  '/my-attendance': 'My Attendance',
  '/my-leaves': 'Leave Requests',
  '/my-reports': 'My Reports',
}

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const title = titles[location.pathname] || 'Dashboard'

  return (
    <div className="app-shell relative flex min-h-screen min-h-[100dvh] bg-[#fafafa]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="relative z-10 flex min-h-[100dvh] w-full min-w-0 flex-1 flex-col bg-[#fafafa]">
        <Header title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 w-full max-w-[1600px] mx-auto px-3 py-4 sm:p-6 lg:p-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
