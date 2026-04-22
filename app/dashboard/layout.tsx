'use client'
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { usePathname } from 'next/navigation'
import { BarChart2, Globe, CreditCard, LogOut, TrendingUp, Sparkles, Briefcase, Settings, HelpCircle, Menu, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ThemeToggle } from '@/components/theme-toggle'
import { useState, useEffect } from 'react'

const nav = [
  { href: '/dashboard/overview',  label: 'National Overview', icon: Globe },
  { href: '/dashboard/finder',    label: 'Market Finder',     icon: Sparkles },
  { href: '/dashboard/market',    label: 'Market Reports',    icon: TrendingUp },
  { href: '/dashboard/portfolio', label: 'My Portfolio',      icon: Briefcase },
  { href: '/dashboard/deal',      label: 'Deal Analyser',     icon: BarChart2 },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Close drawer on route change
  useEffect(() => { setDrawerOpen(false) }, [pathname])

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  const sidebarContent = (
    <>
      <div className="px-5 py-5 border-b border-stone-100 dark:border-[#1f2937] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Logo size={24} />
          <span className="font-bold text-stone-900 dark:text-white tracking-tight">Viadomus</span>
        </Link>
        <button onClick={() => setDrawerOpen(false)} className="md:hidden text-stone-500 hover:text-stone-900 dark:text-[#6b7280] dark:hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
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
        <Link href="/dashboard/billing"
          className={cn('flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
            pathname === '/dashboard/billing'
              ? 'bg-[#3b82f6]/10 text-[#3b82f6] font-medium'
              : 'text-stone-600 dark:text-[#6b7280] hover:bg-stone-100 dark:hover:bg-[#1f2937] hover:text-stone-900 dark:hover:text-white'
          )}>
          <CreditCard className="w-4 h-4" />
          Billing
        </Link>
        <Link href="/dashboard/settings"
          className={cn('flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
            pathname === '/dashboard/settings'
              ? 'bg-[#3b82f6]/10 text-[#3b82f6] font-medium'
              : 'text-stone-600 dark:text-[#6b7280] hover:bg-stone-100 dark:hover:bg-[#1f2937] hover:text-stone-900 dark:hover:text-white'
          )}>
          <Settings className="w-4 h-4" />
          Settings
        </Link>
        <Link href="/dashboard/support"
          className={cn('flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
            pathname === '/dashboard/support'
              ? 'bg-[#3b82f6]/10 text-[#3b82f6] font-medium'
              : 'text-stone-600 dark:text-[#6b7280] hover:bg-stone-100 dark:hover:bg-[#1f2937] hover:text-stone-900 dark:hover:text-white'
          )}>
          <HelpCircle className="w-4 h-4" />
          Support
        </Link>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-stone-500 dark:text-[#4b5563] hover:bg-stone-100 dark:hover:bg-[#1f2937] hover:text-stone-900 dark:hover:text-white w-full transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </>
  )

  return (
    <div className="flex h-screen bg-stone-50 dark:bg-[#0a0f1e]">
      {/* Desktop sidebar — always visible on md+ */}
      <aside className="hidden md:flex w-56 bg-white dark:bg-[#111827] border-r border-stone-200 dark:border-[#1f2937] flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile drawer backdrop */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="md:hidden fixed inset-0 bg-black/40 z-40"
          aria-hidden="true"
        />
      )}

      {/* Mobile drawer — slides in from left */}
      <aside className={cn(
        'md:hidden fixed inset-y-0 left-0 w-64 bg-white dark:bg-[#111827] border-r border-stone-200 dark:border-[#1f2937] flex flex-col z-50 transition-transform duration-200',
        drawerOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        {sidebarContent}
      </aside>

      <main className="flex-1 overflow-y-auto bg-stone-50 dark:bg-[#0a0f1e] flex flex-col min-w-0">
        {/* Mobile top bar */}
        <div className="md:hidden sticky top-0 z-30 bg-white dark:bg-[#111827] border-b border-stone-200 dark:border-[#1f2937] px-4 py-3 flex items-center justify-between">
          <button onClick={() => setDrawerOpen(true)} aria-label="Open menu" className="text-stone-600 dark:text-[#9ca3af]">
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/" className="flex items-center gap-2">
            <Logo size={20} />
            <span className="font-bold text-stone-900 dark:text-white text-sm">Viadomus</span>
          </Link>
          <div className="w-5" />
        </div>

        <div className="flex-1">
          {children}
        </div>
        <footer className="border-t border-stone-200 dark:border-[#1f2937] bg-white dark:bg-[#0a0f1e] px-6 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-xs text-stone-400 dark:text-[#4b5563]">
              <span>© 2026 Viadomus</span>
              <a href="/privacy" className="hover:text-stone-600 dark:hover:text-white transition-colors">Privacy</a>
              <a href="/terms" className="hover:text-stone-600 dark:hover:text-white transition-colors">Terms</a>
            </div>
            <p className="text-xs text-stone-400 dark:text-[#4b5563]">Data updated monthly · For informational purposes only · Not financial advice</p>
          </div>
        </footer>
      </main>
    </div>
  )
}
