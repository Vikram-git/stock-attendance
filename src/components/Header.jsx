import { Bell, Menu, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { format } from 'date-fns'
import { useAuth } from '../context/AuthContext'
import { BAKERY_NAME } from '../services/supabase'

export default function Header({ onMenuClick, title }) {
  const { profile, logout, checkInInfo } = useAuth()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-30 border-b border-[#D9D2C8]/80 bg-[#ECE8E1]/90 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
      <div className="flex items-center justify-between gap-2 sm:gap-4 px-3 py-3 sm:px-6 sm:py-3.5">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden rounded-xl border border-[#D9D2C8] bg-[#FFFCFA] p-2.5 min-h-11 min-w-11 inline-flex items-center justify-center text-[#14110F]"
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6F6860] truncate">
              {BAKERY_NAME}
            </p>
            <h1 className="font-display text-lg sm:text-2xl font-bold text-[#14110F] truncate">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden md:block text-right mr-1">
            <p className="text-[11px] uppercase tracking-wide text-[#6F6860]">Welcome</p>
            <p className="text-sm font-semibold text-[#14110F]">
              {profile?.full_name?.split(' ')[0]}
            </p>
          </div>
          <div className="hidden sm:flex items-center rounded-xl border border-[#D9D2C8] bg-[#FFFCFA] px-3 py-1.5 text-xs font-medium text-[#6F6860]">
            {format(new Date(), 'EEE, dd MMM yyyy')}
          </div>
          <button
            type="button"
            className="relative rounded-xl border border-[#D9D2C8] bg-[#FFFCFA] p-2 text-[#14110F]"
            title={checkInInfo?.message || 'Notifications'}
          >
            <Bell size={18} />
            {checkInInfo?.isNew && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#A63D40]" />
            )}
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="flex items-center gap-2 rounded-xl border border-[#D9D2C8] bg-[#FFFCFA] px-2.5 py-1.5"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14110F] text-[#C6A15B] text-sm font-bold">
                {profile?.full_name?.[0]?.toUpperCase() || 'U'}
              </div>
              <ChevronDown size={14} className="text-[#6F6860] hidden sm:block" />
            </button>
            {open && (
              <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-[#D9D2C8] bg-[#FFFCFA] shadow-xl z-50">
                <div className="px-3 py-2.5 border-b border-[#D9D2C8]/70">
                  <p className="text-sm font-semibold truncate">{profile?.full_name}</p>
                  <p className="text-xs text-[#6F6860] capitalize">{profile?.role}</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="w-full text-left px-3 py-2.5 text-sm text-[#A63D40] hover:bg-[#A63D40]/8"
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
