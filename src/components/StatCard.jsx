import { motion } from 'framer-motion'

const accents = {
  ink: { bar: 'bg-[#14110F]', icon: 'text-[#14110F] bg-[#14110F]/8' },
  gold: { bar: 'bg-[#C6A15B]', icon: 'text-[#8A6E2F] bg-[#C6A15B]/15' },
  berry: { bar: 'bg-[#A63D40]', icon: 'text-[#A63D40] bg-[#A63D40]/10' },
  sage: { bar: 'bg-[#4F7A5A]', icon: 'text-[#4F7A5A] bg-[#4F7A5A]/12' },
  muted: { bar: 'bg-[#6F6860]', icon: 'text-[#6F6860] bg-[#6F6860]/10' },
  // legacy aliases
  coffee: { bar: 'bg-[#14110F]', icon: 'text-[#14110F] bg-[#14110F]/8' },
  orange: { bar: 'bg-[#C6A15B]', icon: 'text-[#8A6E2F] bg-[#C6A15B]/15' },
  amber: { bar: 'bg-[#C6A15B]', icon: 'text-[#8A6E2F] bg-[#C6A15B]/15' },
  green: { bar: 'bg-[#4F7A5A]', icon: 'text-[#4F7A5A] bg-[#4F7A5A]/12' },
  red: { bar: 'bg-[#A63D40]', icon: 'text-[#A63D40] bg-[#A63D40]/10' },
  blue: { bar: 'bg-[#3F5E7A]', icon: 'text-[#3F5E7A] bg-[#3F5E7A]/12' },
}

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'ink', delay = 0 }) {
  const a = accents[accent] || accents.ink

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="surface-card relative overflow-hidden p-5"
    >
      <div className={`absolute left-0 top-0 h-full w-1 ${a.bar}`} />
      <div className="flex items-start justify-between gap-3 pl-1">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6F6860]">
            {title}
          </p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-[#14110F]">
            {value}
          </p>
          {subtitle && <p className="mt-1.5 text-xs text-[#6F6860]">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`rounded-xl p-2.5 ${a.icon}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </motion.div>
  )
}
