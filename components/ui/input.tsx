import { cn } from '@/lib/utils'
import { InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-sm font-medium text-stone-700 dark:text-[#9ca3af]">{label}</label>}
      <input
        ref={ref}
        className={cn(
          'w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-[#1f2937]',
          'bg-white dark:bg-[#0a0f1e] text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-[#374151]',
          'focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/30 focus:border-[#3b82f6] transition-colors text-sm',
          error && 'border-red-400 dark:border-red-500 focus:ring-red-200',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  )
)
Input.displayName = 'Input'
