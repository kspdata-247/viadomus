'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BarChart2, Globe, CreditCard, LogOut, TrendingUp, Sparkles, Briefcase } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ThemeToggle } from '@/components/theme-toggle'

const nav = [
  { href: '/dashboard/overview', label: 'National Overview', icon: Globe },
  { href: '/dashboard/market',   label: 'Market Reports',    icon: TrendingUp },
  { href: '/dashboard/finder',   label: 'Market Finder',     icon: Sparkles },
  { href: '/dashboard/portfolio', label: 'My Portfolio',      icon: Briefcase },
  { href: '/dashboard/deal',     label: 'Deal Analyser',     icon: BarChart2 },
  { href: '/dashboard/billing',  label: 'Billing',           icon: CreditCard },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <div className="flex h-screen bg-stone-50 dark:bg-[#0a0f1e]">
      <aside className="w-56 bg-white dark:bg-[#111827] border-r border-stone-200 dark:border-[#1f2937] flex flex-col">
        <div className="px-5 py-5 border-b border-stone-100 dark:border-[#1f2937]">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-6 h-6 bg-[#3b82f6] rounded flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-stone-900 dark:text-white tracking-tight">Viadomus</span>
          </Link>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
                pathname === href
                  ? 'bg-[#3b82f6]/10 text-[#3b82f6] font-medium'
                  : 'text-stone-600 dark:text-[#6b7280] hover:bg-stone-100 dark:hover:bg-[#1f2937] hover:text-stone-900 dark:hover:text-white'
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-stone-100 dark:border-[#1f2937] space-y-1">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-xs text-stone-400 dark:text-[#4b5563]">Theme</span>
            <ThemeToggle />
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-stone-500 dark:text-[#4b5563] hover:bg-stone-100 dark:hover:bg-[#1f2937] hover:text-stone-900 dark:hover:text-white w-full transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto bg-stone-50 dark:bg-[#0a0f1e]">
        {children}
      </main>
    </div>
  )
}
