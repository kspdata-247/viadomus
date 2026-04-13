'use client'
import { useTheme } from 'next-themes'
import { Sun, Moon } from 'lucide-react'
import { useEffect, useState } from 'react'

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="w-8 h-8" />

  const isDark = resolvedTheme === 'dark'

  return (
    <button
      onClick={() => {
        const next = isDark ? 'light' : 'dark'
        setTheme(next)
        // Force class on html element as fallback
        document.documentElement.classList.toggle('dark', next === 'dark')
      }}
      className="w-8 h-8 flex items-center justify-center rounded-lg border border-stone-200 dark:border-[#1f2937] bg-white dark:bg-[#1f2937] text-stone-600 dark:text-[#9ca3af] hover:bg-stone-50 dark:hover:bg-[#374151] transition-colors"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  )
}
