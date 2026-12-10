import { BAKERY_NAME } from '../services/supabase'

/** Exact black La Patisserie Madras wordmark — use wherever the bakery logo appears. */
export default function BakeryNameMark({
  size = 'md',
  className = '',
}) {
  const sizes = {
    sm: 'h-8 sm:h-9 w-auto max-w-[170px]',
    md: 'h-11 sm:h-12 w-auto max-w-[240px]',
    lg: 'h-16 sm:h-[4.75rem] w-auto max-w-[340px]',
  }

  return (
    <img
      src="/brand/wordmark-exact.png"
      alt={BAKERY_NAME}
      width={903}
      height={331}
      className={`object-contain ${sizes[size] || sizes.md} ${className}`}
      decoding="async"
    />
  )
}
