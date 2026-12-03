import { motion } from 'framer-motion'

const accents = {
  ink: { bar: 'bg-[#4a90b0]', icon: 'text-[#4a90b0] bg-[#f5f5f5]' },
  gold: { bar: 'bg-[#f4a6b8]', icon: 'text-[#e891a8] bg-[#fff0f4]' },
  berry: { bar: 'bg-[#f497ba]', icon: 'text-[#f497ba] bg-[#fff0f4]' },
  sage: { bar: 'bg-[#a7d8f0]', icon: 'text-[#4a90b0] bg-[#eef7fc]' },
  muted: { bar: 'bg-[#f4a6b8]', icon: 'text-[#8a6b74] bg-[#fff0f4]' },
  coffee: { bar: 'bg-[#4a90b0]', icon: 'text-[#4a90b0] bg-[#f5f5f5]' },
  orange: { bar: 'bg-[#f4a6b8]', icon: 'text-[#e891a8] bg-[#fff0f4]' },
  amber: { bar: 'bg-[#f497ba]', icon: 'text-[#f497ba] bg-[#fff0f4]' },
  green: { bar: 'bg-[#a7d8f0]', icon: 'text-[#4a90b0] bg-[#eef7fc]' },
  red: { bar: 'bg-[#f497ba]', icon: 'text-[#f497ba] bg-[#fff0f4]' },
  blue: { bar: 'bg-[#89cff0]', icon: 'text-[#4a90b0] bg-[#eef7fc]' },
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
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6b6b6b]">
            {title}
          </p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-[#4a90b0]">
            {value}
          </p>
          {subtitle && <p className="mt-1.5 text-xs text-[#6b6b6b]">{subtitle}</p>}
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
