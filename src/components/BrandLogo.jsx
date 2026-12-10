import { motion } from 'framer-motion'
import { BAKERY_NAME } from '../services/supabase'

const WORDMARK = '/brand/wordmark-exact.png'
const ROUND_DARK = '/brand/logo-round-dark.png'
const ROUND_LIGHT = '/brand/logo-round-light.png'

/**
 * La Patisserie Madras brand mark.
 * variant: 'round' | 'wordmark' | 'lockup'
 * tone: 'dark' (default, black — visible on light bg) | 'light' (white seal)
 */
export default function BrandLogo({
  variant = 'lockup',
  tone = 'dark',
  className = '',
  imgClassName = '',
  animate = true,
}) {
  const roundSrc = tone === 'light' ? ROUND_LIGHT : ROUND_DARK

  const round = (
    <img
      src={roundSrc}
      alt={BAKERY_NAME}
      className={imgClassName || 'h-10 w-10 object-contain'}
    />
  )

  const wordmark = (
    <img
      src={WORDMARK}
      alt={BAKERY_NAME}
      className={imgClassName || 'h-10 w-auto max-w-[220px] object-contain object-left'}
    />
  )

  let content = null
  if (variant === 'round') content = round
  else if (variant === 'wordmark') content = wordmark
  else {
    content = (
      <div className={`flex items-center gap-2.5 min-w-0 ${className}`}>
        <img src={roundSrc} alt="" className="h-10 w-10 shrink-0 object-contain" />
        <img
          src={WORDMARK}
          alt={BAKERY_NAME}
          className="h-8 w-auto max-w-[180px] object-contain object-left"
        />
      </div>
    )
  }

  if (!animate) {
    return variant === 'lockup' ? content : <div className={className}>{content}</div>
  }

  return (
    <motion.div
      className={variant === 'lockup' ? undefined : className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {content}
    </motion.div>
  )
}
