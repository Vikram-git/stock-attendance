import { Bell, Menu, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { format } from 'date-fns'
import { useAuth } from '../context/AuthContext'
import { BAKERY_NAME } from '../services/supabase'

export default function Header({ onMenuClick, title }) {
  const { profile, logout } = useAuth()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-30 border-b border-[#eee] bg-white pt-[env(safe-area-inset-top)]">
      <div className="flex items-center justify-between gap-2 sm:gap-4 px-3 py-3 sm:px-6 sm:py-3.5">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden rounded-xl border border-[#eee] bg-white p-2.5 min-h-11 min-w-11 inline-flex items-center justify-center text-[#4a90b0]"
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f497ba] truncate">
              {BAKERY_NAME}
            </p>
            <h1 className="font-display text-lg sm:text-2xl font-bold text-[#4a90b0] truncate">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center rounded-full border border-[#eee] bg-[#fafafa] px-3 py-1.5 text-xs font-medium text-[#6b6b6b]">
            {format(new Date(), 'EEE, dd MMM yyyy')}
          </div>
          <button
            type="button"
            className="relative rounded-full border border-[#eee] bg-white p-2 text-[#4a90b0]"
            title="Notifications"
          >
            <Bell size={18} />
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="flex items-center gap-2 rounded-full border border-[#eee] bg-white px-2.5 py-1.5"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4a90b0] text-white text-sm font-bold">
                {profile?.full_name?.[0]?.toUpperCase() || 'U'}
              </div>
              <span className="hidden sm:inline text-sm font-medium text-[#4a90b0] max-w-[100px] truncate">
                {profile?.full_name?.split(' ')[0] || 'Admin'}
              </span>
              <ChevronDown size={14} className="text-[#6b6b6b] hidden sm:block" />
            </button>
            {open && (
              <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-[#eee] bg-white shadow-xl z-50">
                <div className="px-3 py-2.5 border-b border-[#f3f3f3]">
                  <p className="text-sm font-semibold truncate text-[#4a90b0]">{profile?.full_name}</p>
                  <p className="text-xs text-[#6b6b6b] capitalize">{profile?.role}</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="w-full text-left px-3 py-2.5 text-sm text-[#4a90b0] hover:bg-[#fff0f4]"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
