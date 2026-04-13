import { cn } from '@/lib/utils'

interface BadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'bullish' | 'bearish' | 'neutral' | 'buy' | 'pass' | 'negotiate'
  className?: string
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  const variants = {
    default:   'bg-stone-100 text-stone-700',
    bullish:   'bg-emerald-100 text-emerald-700',
    bearish:   'bg-red-100 text-red-700',
    neutral:   'bg-amber-100 text-amber-700',
    buy:       'bg-emerald-100 text-emerald-700',
    pass:      'bg-red-100 text-red-700',
    negotiate: 'bg-amber-100 text-amber-700',
  }
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', variants[variant], className)}>
      {children}
    </span>
  )
}
