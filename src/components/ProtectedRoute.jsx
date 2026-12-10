import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Loader2 } from 'lucide-react'

export function ProtectedRoute({ role }) {
  const { session, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="bakery-bg flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-[#000000]" size={32} />
      </div>
    )
  }

  if (!session || !profile) {
    return <Navigate to="/login" replace />
  }

  if (role && profile.role !== role) {
    return <Navigate to={profile.role === 'manager' ? '/dashboard' : '/my-attendance'} replace />
  }

  return <Outlet />
}
