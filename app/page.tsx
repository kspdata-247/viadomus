'use client'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { TrendingUp, BarChart2, Database, ArrowRight, CheckCircle } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'

function NavButtons() {
  const [user, setUser] = useState<any>(null)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    import('@/lib/supabase/client').then(({ createClient }) => {
      const supabase = createClient()
      supabase.auth.getUser().then(({ data }) => {
        setUser(data.user)
        setChecked(true)
      })
    })
  }, [])

  if (!checked) return <div className="w-32 h-8" />

  if (user) {
    return (
      <Link href="/dashboard/market" className="text-sm bg-[#3b82f6] hover:bg-[#2563eb] text-white px-4 py-2 rounded-lg transition-colors font-medium">
        Open Dashboard
      </Link>
    )
  }

  return (
    <>
      <Link href="/login" className="text-sm text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Sign in</Link>
      <Link href="/signup" className="text-sm bg-[#3b82f6] hover:bg-[#2563eb] text-white px-4 py-2 rounded-lg transition-colors font-medium">
        Get started free
      </Link>
    </>
  )
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0f1e] text-stone-900 dark:text-white transition-colors">

      {/* Nav */}
      <nav className="border-b border-stone-200 dark:border-[#1f2937] bg-white/80 dark:bg-[#0a0f1e]/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-[#3b82f6] rounded-md flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-stone-900 dark:text-white text-lg tracking-tight">Viadomus</span>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <NavButtons />
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-20">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-[#3b82f6]/10 border border-[#3b82f6]/20 text-[#3b82f6] text-xs font-medium px-3 py-1.5 rounded-full mb-8">
            <span className="w-1.5 h-1.5 bg-[#3b82f6] rounded-full animate-pulse" />
            Real-time data from Zillow, Census & Federal Reserve
          </div>
          <h1 className="text-5xl md:text-6xl font-bold leading-tight mb-6 tracking-tight">
            Know any market<br />
            <span className="text-[#3b82f6]">in seconds.</span>
          </h1>
          <p className="text-xl text-stone-500 dark:text-[#6b7280] mb-10 leading-relaxed max-w-2xl mx-auto">
            Institutional-grade real estate intelligence for independent investors.
            Market reports, deal analysis, and data-driven recommendations for any US zip code.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link href="/signup" className="flex items-center gap-2 bg-[#3b82f6] hover:bg-[#2563eb] text-white px-6 py-3 rounded-lg font-semibold transition-colors text-sm">
              Get started free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/dashboard/market" className="flex items-center gap-2 bg-stone-100 dark:bg-[#111827] hover:bg-stone-200 dark:hover:bg-[#1f2937] text-stone-700 dark:text-white px-6 py-3 rounded-lg font-semibold border border-stone-200 dark:border-[#1f2937] transition-colors text-sm">
              See a sample report
            </Link>
          </div>
          <p className="text-stone-400 dark:text-[#4b5563] text-xs mt-4">Free plan available · No credit card required</p>
        </div>

        {/* Dashboard preview */}
        <div className="mt-16 relative">
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-white dark:to-[#0a0f1e] z-10 pointer-events-none" />
          <div className="bg-stone-50 dark:bg-[#111827] rounded-2xl border border-stone-200 dark:border-[#1f2937] overflow-hidden shadow-xl dark:shadow-2xl dark:shadow-black/50">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-stone-200 dark:border-[#1f2937] bg-stone-100 dark:bg-[#0d1117]">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-stone-300 dark:bg-[#1f2937]" />
                <div className="w-3 h-3 rounded-full bg-stone-300 dark:bg-[#1f2937]" />
                <div className="w-3 h-3 rounded-full bg-stone-300 dark:bg-[#1f2937]" />
              </div>
              <div className="flex-1 mx-4 bg-stone-200 dark:bg-[#1f2937] rounded-md px-3 py-1 text-xs text-stone-400 dark:text-[#4b5563]">
                viadomus.io/dashboard/market
              </div>
            </div>
            <div className="p-6">
              <div className="flex items-start justify-between mb-5">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-xl">Zip 78701</h3>
                    <span className="text-xs bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 px-2 py-0.5 rounded-full">Bullish</span>
                  </div>
                  <p className="text-stone-500 dark:text-[#6b7280] text-sm">Austin TX · Strong rental demand with rising values and low vacancy</p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 px-4 py-2 rounded-xl text-center">
                  <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">74</div>
                  <div className="text-xs text-emerald-500/70">/ 100</div>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3 mb-5">
                {[
                  { label: 'Median Home Value', value: '$675,278', trend: '+2.1%' },
                  { label: 'Market Rent',       value: '$2,923/mo', trend: '+1.6%' },
                  { label: 'Vacancy Rate',      value: '4.2%',      trend: '-0.8%' },
                  { label: 'Renter Market',     value: '71.0%',     trend: '' },
                ].map(({ label, value, trend }) => (
                  <div key={label} className="bg-white dark:bg-[#0d1117] rounded-lg p-3 border border-stone-200 dark:border-[#1f2937]">
                    <p className="text-stone-400 dark:text-[#4b5563] text-xs mb-1">{label}</p>
                    <p className="font-bold text-sm">{value}</p>
                    {trend && <p className="text-xs mt-0.5 text-emerald-600 dark:text-emerald-400">{trend}</p>}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Home Value · 24 months', bars: [60,58,62,65,63,67,70,68,72,74,73,76,75,78,80,79,82,84,83,86,85,88,87,90], color: 'bg-[#3b82f6]/40' },
                  { label: 'Market Rent · 24 months', bars: [55,57,56,60,62,61,65,64,68,66,70,72,71,74,73,76,75,78,80,79,82,81,84,86], color: 'bg-emerald-500/40' },
                ].map(({ label, bars, color }) => (
                  <div key={label} className="bg-white dark:bg-[#0d1117] rounded-lg p-3 border border-stone-200 dark:border-[#1f2937]">
                    <p className="text-stone-400 dark:text-[#4b5563] text-xs mb-2">{label}</p>
                    <div className="h-16 flex items-end gap-0.5">
                      {bars.map((h, i) => (
                        <div key={i} className={`flex-1 ${color} rounded-sm`} style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-20 border-t border-stone-100 dark:border-[#1f2937]">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">Built for investors, not institutions</h2>
          <p className="text-stone-500 dark:text-[#6b7280] leading-relaxed">
            Most investors make six-figure decisions based on gut feel and forum posts.
            Enterprise data platforms exist but cost more than most people make in a month.
            We built the tool that should have always existed.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: TrendingUp, title: 'Market Intelligence', desc: 'Enter any US zip code and get a full market report in seconds. Price trends, rental rates, vacancy signals, and an investment score built from real data.' },
            { icon: BarChart2,  title: 'Deal Analysis',       desc: 'Enter a property address and get a complete cashflow model — AVM valuation, rental estimate, cap rate, cash-on-cash, and a data-driven recommendation.' },
            { icon: Database,   title: 'Data You Can Trust',  desc: 'Every report is powered by Zillow, US Census, and the Federal Reserve. Sources cited on every metric. Updated monthly. No guesswork.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-stone-50 dark:bg-[#111827] rounded-xl border border-stone-200 dark:border-[#1f2937] p-6">
              <div className="w-10 h-10 bg-[#3b82f6]/10 rounded-lg flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-[#3b82f6]" />
              </div>
              <h3 className="font-semibold mb-2">{title}</h3>
              <p className="text-stone-500 dark:text-[#6b7280] text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Data sources */}
      <section className="max-w-6xl mx-auto px-6 py-12 border-t border-stone-100 dark:border-[#1f2937]">
        <p className="text-center text-xs text-stone-400 dark:text-[#4b5563] uppercase tracking-widest mb-6">Data sourced from</p>
        <div className="flex items-center justify-center gap-10 flex-wrap">
          {['Zillow Research', 'US Census Bureau', 'Federal Reserve (FRED)', 'Bureau of Labor Statistics'].map(src => (
            <span key={src} className="text-sm font-medium text-stone-400 dark:text-[#374151]">{src}</span>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="max-w-6xl mx-auto px-6 py-20 border-t border-stone-100 dark:border-[#1f2937]">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-3">Simple, transparent pricing</h2>
          <p className="text-stone-500 dark:text-[#6b7280]">Start free. Upgrade when you need more.</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
          {[
            { name: 'Free',    price: '$0',   period: 'forever', features: ['3 market reports/mo', '1 deal analysis/mo', 'Core data metrics'], highlight: false },
            { name: 'Starter', price: '$199', period: '/month',  features: ['30 market reports/mo', '15 deal analyses/mo', 'Full narratives', 'Email delivery'], highlight: true },
            { name: 'Growth',  price: '$299', period: '/month',  features: ['100 reports/mo', '50 deal analyses/mo', 'Portfolio tracking', 'Market alerts'], highlight: false },
            { name: 'Pro',     price: '$499', period: '/month',  features: ['Unlimited everything', 'API access', 'White-label reports', 'Priority support'], highlight: false },
          ].map(plan => (
            <div key={plan.name} className={`rounded-xl border p-5 ${plan.highlight ? 'border-[#3b82f6] bg-[#3b82f6]/5' : 'border-stone-200 dark:border-[#1f2937] bg-stone-50 dark:bg-[#111827]'}`}>
              {plan.highlight && <p className="text-xs text-[#3b82f6] font-medium mb-2">Most popular</p>}
              <p className="font-bold mb-1">{plan.name}</p>
              <div className="mb-4">
                <span className="text-2xl font-bold">{plan.price}</span>
                <span className="text-stone-400 dark:text-[#4b5563] text-xs">{plan.period}</span>
              </div>
              <ul className="space-y-1.5 mb-4">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-1.5 text-xs text-stone-500 dark:text-[#6b7280]">
                    <CheckCircle className="w-3 h-3 text-[#3b82f6] mt-0.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className={`block text-center text-xs font-medium py-2 rounded-lg transition-colors ${plan.highlight ? 'bg-[#3b82f6] hover:bg-[#2563eb] text-white' : 'bg-stone-200 dark:bg-[#1f2937] hover:bg-stone-300 dark:hover:bg-[#374151] text-stone-600 dark:text-[#9ca3af]'}`}>
                Get started
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-100 dark:border-[#1f2937]">
        <div className="max-w-6xl mx-auto px-6 py-8 flex items-center justify-between text-xs text-stone-400 dark:text-[#4b5563]">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-[#3b82f6] rounded flex items-center justify-center">
              <TrendingUp className="w-3 h-3 text-white" />
            </div>
            <span className="font-medium text-stone-600 dark:text-[#374151]">Viadomus</span>
          </div>
          <span>© 2026 Viadomus · viadomus.io</span>
        </div>
      </footer>
    </div>
  )
}
