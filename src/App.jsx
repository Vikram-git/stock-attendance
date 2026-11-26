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
import { Loader2 } from 'lucide-react'

function HomeRedirect() {
  const { profile, loading, session } = useAuth()
  if (loading) {
    return (
      <div className="bakery-bg flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-[#6F4E37]" size={32} />
      </div>
    )
  }
  if (!session || !profile) return <Navigate to="/login" replace />
  return <Navigate to={profile.role === 'manager' ? '/dashboard' : '/my-attendance'} replace />
}

export default function App() {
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
              <Route path="/leaves" element={<LeaveManagement />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute role="employee" />}>
            <Route element={<AppLayout />}>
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
