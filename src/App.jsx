import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import AppLayout from './layouts/AppLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Inventory from './pages/Inventory'
import EmployeeManagement from './pages/EmployeeManagement'
import AttendanceManagement from './pages/AttendanceManagement'
import LeaveManagement from './pages/LeaveManagement'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import EmployeeDashboard from './pages/EmployeeDashboard'
import EmployeeReports from './pages/EmployeeReports'
import ManagerCheckinQr from './pages/ManagerCheckinQr'
import EmployeeCheckIn from './pages/EmployeeCheckIn'
import ExpenseTracker from './pages/ExpenseTracker'
import { Loader2 } from 'lucide-react'
import { hasSupabaseConfig } from './services/supabase'

function HomeRedirect() {
  const { profile, loading, session } = useAuth()
  if (loading) {
    return (
      <div className="bakery-bg flex min-h-[100dvh] items-center justify-center">
        <Loader2 className="animate-spin text-[#4a90b0]" size={32} />
      </div>
    )
  }
  if (!session || !profile) return <Navigate to="/login" replace />
  return <Navigate to={profile.role === 'manager' ? '/dashboard' : '/check-in'} replace />
}

function MissingConfig() {
  return (
    <div className="bakery-bg min-h-[100dvh] flex items-center justify-center p-6">
      <div className="surface-card max-w-lg p-6 text-center">
        <h1 className="font-display text-2xl font-bold text-[#4a90b0]">Configuration needed</h1>
        <p className="mt-3 text-sm text-[#525252]">
          Supabase environment variables are missing for this deployment. Add
          <code className="mx-1">VITE_SUPABASE_URL</code> and
          <code className="mx-1">VITE_SUPABASE_ANON_KEY</code>
          in Vercel, then redeploy.
        </p>
      </div>
    </div>
  )
}

export default function App() {
  if (!hasSupabaseConfig) return <MissingConfig />

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<HomeRedirect />} />

          <Route element={<ProtectedRoute role="manager" />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/employees" element={<EmployeeManagement />} />
              <Route path="/attendance" element={<AttendanceManagement />} />
              <Route path="/checkin-qr" element={<ManagerCheckinQr />} />
              <Route path="/leaves" element={<LeaveManagement />} />
              <Route path="/expenses" element={<ExpenseTracker />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute role="employee" />}>
            <Route element={<AppLayout />}>
              <Route path="/check-in" element={<EmployeeCheckIn />} />
              <Route path="/my-attendance" element={<EmployeeDashboard />} />
              <Route path="/my-leaves" element={<LeaveManagement />} />
              <Route path="/my-reports" element={<EmployeeReports />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
