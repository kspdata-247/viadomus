'use client'
// Referral tracking handled via middleware
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { TrendingUp, ArrowRight, Search, BarChart2, Briefcase, Globe, Sparkles, CheckCircle, ChevronRight } from 'lucide-react'

// Force light mode on homepage
function useLightMode() {
  useEffect(() => {
    const html = document.documentElement
    html.classList.remove('dark')
    html.setAttribute('data-force-light', 'true')
    return () => {
      html.removeAttribute('data-force-light')
      // Restore user's preference when leaving
      try {
        if (localStorage.getItem('theme') === 'dark') {
          html.classList.add('dark')
        }
      } catch {}
    }
  }, [])
}

function NavButtons() {
  const [user, setUser] = useState<any>(null)
  const [checked, setChecked] = useState(false)
  useEffect(() => {
    import('@/lib/supabase/client').then(({ createClient }) => {
      createClient().auth.getUser().then(({ data }) => { setUser(data.user); setChecked(true) })
    })
  }, [])
  if (!checked) return <div className="w-32 h-9" />
  if (user) return (
    <Link href="/dashboard/overview" className="text-sm bg-[#3b82f6] hover:bg-[#2563eb] text-white px-4 py-2 rounded-lg transition-colors font-medium">
      Open Dashboard
    </Link>
  )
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
  useLightMode()
  const router = useRouter()
  useEffect(() => {
    import('@/lib/supabase/client').then(({ createClient }) => {
      createClient().auth.getUser().then(({ data }) => {
        if (data.user) router.replace('/dashboard/overview')
      })
    })
  }, [router])
  return (
    <div className="min-h-screen bg-white text-stone-900" style={{colorScheme: 'light'}}>

      {/* ── NAV ── */}
      <nav className="border-b border-stone-200 dark:border-[#1f2937] bg-white/90 dark:bg-[#0a0f1e]/90 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo size={28} />
            <span className="font-bold text-stone-900 dark:text-white text-lg tracking-tight">Viadomus</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">How it works</a>
            <a href="#pricing" className="text-sm text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <NavButtons />
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="max-w-7xl mx-auto px-6 pt-20 pb-16">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-[#3b82f6]/10 border border-[#3b82f6]/20 text-[#3b82f6] text-xs font-medium px-3 py-1.5 rounded-full mb-6">
              <span className="w-1.5 h-1.5 bg-[#3b82f6] rounded-full animate-pulse" />
              26,000+ US markets tracked in real time
            </div>
            <h1 className="text-5xl md:text-6xl font-bold leading-tight mb-6 tracking-tight">
              Know exactly where to invest<br />
              <span className="text-[#3b82f6]">in US retail real estate.</span>
            </h1>
            <p className="text-lg text-stone-500 dark:text-[#6b7280] mb-8 leading-relaxed">
              Institutional-grade real estate intelligence for independent investors.
              Deep market analysis, deal evaluation, and portfolio tracking — for any US zip code.
            </p>
            <div className="flex items-center gap-3 flex-wrap mb-8">
              <Link href="/signup" className="flex items-center gap-2 bg-[#3b82f6] hover:bg-[#2563eb] text-white px-6 py-3 rounded-lg font-semibold transition-colors">
                Get started free <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/dashboard/overview" className="flex items-center gap-2 bg-stone-100 dark:bg-[#111827] hover:bg-stone-200 dark:hover:bg-[#1f2937] text-stone-700 dark:text-white px-6 py-3 rounded-lg font-semibold border border-stone-200 dark:border-[#1f2937] transition-colors">
                See a sample report
              </Link>
            </div>
            <p className="text-xs text-stone-400 dark:text-[#4b5563]">Free plan available · No credit card required</p>
          </div>
          <div className="relative">
            <div className="rounded-xl overflow-hidden shadow-2xl border border-stone-200 dark:border-[#1f2937]">
              <img src="/main.png" alt="Viadomus market intelligence dashboard" className="w-full" />
            </div>
            <div className="absolute -bottom-4 -left-4 bg-white dark:bg-[#111827] border border-stone-200 dark:border-[#1f2937] rounded-xl p-3 shadow-lg">
              <div className="flex items-center gap-2">
                <Logo />
                <div>
                  <p className="text-xs text-stone-500 dark:text-[#6b7280]">Top yield found</p>
                  <p className="text-sm font-bold text-stone-900 dark:text-white">15.97% · Deerfield Beach, FL</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS BAR ── */}
      <section className="border-y border-stone-100 dark:border-[#1f2937] bg-stone-50 dark:bg-[#0d1117]">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[
              { value: '26,000+', label: 'US markets tracked' },
              { value: '15+', label: 'Data points per market' },
              { value: '10 years', label: 'Historical data depth' },
              { value: 'Monthly', label: 'Data refresh cycle' },
            ].map(({ value, label }) => (
              <div key={label}>
                <p className="text-2xl font-bold text-stone-900 dark:text-white mb-1">{value}</p>
                <p className="text-sm text-stone-500 dark:text-[#6b7280]">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything an investor needs</h2>
          <p className="text-stone-500 dark:text-[#6b7280] text-lg max-w-2xl mx-auto">
            Five tools in one platform — from market discovery to deal analysis to portfolio tracking.
          </p>
        </div>

        <div className="space-y-20">

          {/* Feature 1 - Market Reports */}
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-[#3b82f6]/10 text-[#3b82f6] text-xs font-semibold px-3 py-1 rounded-full mb-4 uppercase tracking-wide">
                Market Intelligence
              </div>
              <h3 className="text-2xl font-bold mb-4">Deep market analysis for any US zip code</h3>
              <p className="text-stone-500 dark:text-[#6b7280] mb-6 leading-relaxed">
                Enter any zip code and get a full institutional-grade report in seconds. Prices, rents, vacancy, employment, livability, crime, supply pipeline, and a detailed investment verdict.
              </p>
              <ul className="space-y-2.5">
                {[
                  '24-month price and rent trend charts',
                  'Market cycle position — Expansion, Plateau, Contraction',
                  'Vacancy rate vs national benchmark',
                  'Walkability, transit and bike scores',
                  'Crime index and supply pipeline',
                  'Rent affordability gauge',
                ].map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-stone-600 dark:text-[#9ca3af]">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />{f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl overflow-hidden shadow-xl border border-stone-200 dark:border-[#1f2937]">
              <img src="/screenshot1.png" alt="Market report" className="w-full" />
            </div>
          </div>

          {/* Feature 2 - National Overview */}
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="rounded-xl overflow-hidden shadow-xl border border-stone-200 dark:border-[#1f2937] order-2 md:order-1">
              <img src="/screenshot3.png" alt="National overview" className="w-full" />
            </div>
            <div className="order-1 md:order-2">
              <div className="inline-flex items-center gap-2 bg-purple-100 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-semibold px-3 py-1 rounded-full mb-4 uppercase tracking-wide">
                National Overview
              </div>
              <h3 className="text-2xl font-bold mb-4">See the macro picture before picking markets</h3>
              <p className="text-stone-500 dark:text-[#6b7280] mb-6 leading-relaxed">
                Track national home values, rents, vacancy rates, mortgage rates, and building permits in one view. See the top-yielding markets across the entire US, ranked by gross yield.
              </p>
              <ul className="space-y-2.5">
                {[
                  'National median home value and rent trends',
                  '30-year mortgage rate history',
                  'National building permits pipeline',
                  'Top 20 markets by gross yield, updated monthly',
                ].map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-stone-600 dark:text-[#9ca3af]">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />{f}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Feature 3 - Deal Analyser */}
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold px-3 py-1 rounded-full mb-4 uppercase tracking-wide">
                Deal Analyser
              </div>
              <h3 className="text-2xl font-bold mb-4">Model any deal in under a minute</h3>
              <p className="text-stone-500 dark:text-[#6b7280] mb-6 leading-relaxed">
                Enter a property address and purchase price — we calculate cashflow, cap rate, cash-on-cash return, DSCR, and a 5-year projection. Get a clear BUY / HOLD / PASS verdict with full reasoning.
              </p>
              <ul className="space-y-2.5">
                {[
                  'Full monthly cashflow waterfall',
                  'Cap rate, cash-on-cash, GRM, DSCR',
                  '5-year value and equity projection',
                  'Paste any listing to auto-fill the form',
                  'BUY / HOLD / PASS verdict with reasoning',
                ].map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-stone-600 dark:text-[#9ca3af]">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />{f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl overflow-hidden shadow-xl border border-stone-200 dark:border-[#1f2937]">
              <img src="/screenshot2.png" alt="Deal analyser" className="w-full" />
            </div>
          </div>

          {/* Feature 4 - Portfolio */}
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="rounded-xl overflow-hidden shadow-xl border border-stone-200 dark:border-[#1f2937] order-2 md:order-1">
              <img src="/screenshot2.png" alt="Portfolio view" className="w-full" />
            </div>
            <div className="order-1 md:order-2">
              <div className="inline-flex items-center gap-2 bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold px-3 py-1 rounded-full mb-4 uppercase tracking-wide">
                Portfolio Tracker
              </div>
              <h3 className="text-2xl font-bold mb-4">Track and compare markets side by side</h3>
              <p className="text-stone-500 dark:text-[#6b7280] mb-6 leading-relaxed">
                Save markets to your portfolio and compare them in a single table — yield, vacancy, rent growth, walk score, sentiment. Get an instant portfolio analysis highlighting the best yield, best growth, and highest risk in your watchlist.
              </p>
              <ul className="space-y-2.5">
                {[
                  'Side-by-side market comparison table',
                  'Sortable by yield, vacancy, growth, walkability',
                  'Portfolio-level analysis and recommendations',
                  'Save unlimited markets on Pro plan',
                ].map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-stone-600 dark:text-[#9ca3af]">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />{f}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Feature 5 - Market Finder */}
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-[#3b82f6]/10 text-[#3b82f6] text-xs font-semibold px-3 py-1 rounded-full mb-4 uppercase tracking-wide">
                Market Finder
              </div>
              <h3 className="text-2xl font-bold mb-4">Find markets in plain English</h3>
              <p className="text-stone-500 dark:text-[#6b7280] mb-6 leading-relaxed">
                Describe what you're looking for — we search 26,000+ markets to find the best matches. "Best cashflow markets in Ohio under $200K" or "High yield Sun Belt markets with positive rent growth" — just ask.
              </p>
              <ul className="space-y-2.5">
                {[
                  'Natural language market search',
                  'Filter by state, price, yield, rent growth',
                  'Results ranked by your criteria',
                  'Instant market insight on results',
                ].map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-stone-600 dark:text-[#9ca3af]">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />{f}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className="inline-flex items-center gap-2 mt-6 text-sm font-medium text-[#3b82f6] hover:text-[#2563eb] transition-colors">
                Try Market Finder free <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="bg-stone-50 dark:bg-[#0d1117] rounded-xl border border-stone-200 dark:border-[#1f2937] p-6">
              <div className="space-y-3">
                {[
                  { q: 'Best cashflow markets in Ohio under $200K', r: '10 markets found · Top yield: 18.75% · Toledo, OH' },
                  { q: 'High yield Sun Belt markets with positive rent growth', r: '10 markets found · Top yield: 15.97% · Deerfield Beach, FL' },
                  { q: 'Affordable markets in Florida with strong employment', r: '10 markets found · Top yield: 11.12% · Fort Lauderdale, FL' },
                ].map(({ q, r }) => (
                  <div key={q} className="bg-white dark:bg-[#111827] rounded-lg p-3 border border-stone-200 dark:border-[#1f2937]">
                    <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">Search</p>
                    <p className="text-sm font-medium text-stone-900 dark:text-white mb-2">"{q}"</p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />{r}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className="bg-stone-50 border-y border-stone-100">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">From question to decision in minutes</h2>
            <p className="text-stone-500 text-lg">No spreadsheets. No subscriptions to 5 different tools. One platform.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-stone-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="text-4xl font-bold text-stone-100 leading-none">01</div>
                <div className="w-9 h-9 bg-[#3b82f6]/10 rounded-xl flex items-center justify-center">
                  <Search className="w-4 h-4 text-[#3b82f6]" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2">Search any market or describe what you need</h3>
              <p className="text-stone-500 text-sm mb-4">Type any US zip code for an instant deep-dive, or use plain English to find markets that match your criteria across 26,000+ zip codes.</p>
              <div className="bg-stone-50 rounded-xl border border-stone-200 p-4 space-y-2">
                <p className="text-xs text-stone-400 mb-2">Example searches</p>
                {['43215 — Columbus, OH', '"Best yield markets in Ohio under $200K"', '"Sun Belt markets with positive rent growth"'].map(s => (
                  <div key={s} className="flex items-center gap-2 text-sm">
                    <span className="w-1.5 h-1.5 bg-[#3b82f6] rounded-full shrink-0" />
                    <span className="text-stone-600">{s}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="text-4xl font-bold text-stone-100 leading-none">02</div>
                <div className="w-9 h-9 bg-[#3b82f6]/10 rounded-xl flex items-center justify-center">
                  <BarChart2 className="w-4 h-4 text-[#3b82f6]" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2">Get a full institutional market brief</h3>
              <p className="text-stone-500 text-sm mb-4">Every report covers the complete picture — not just prices, but everything that drives investment returns.</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Price & rent trends', sub: '24-month charts' },
                  { label: 'Vacancy rate', sub: 'vs national benchmark' },
                  { label: 'Supply pipeline', sub: 'New permits by state' },
                  { label: 'Market cycle', sub: 'Expansion to Contraction' },
                  { label: 'Historical performance', sub: '10yr vs national' },
                  { label: 'Investment verdict', sub: 'Bullish / Neutral / Bearish' },
                ].map(({ label, sub }) => (
                  <div key={label} className="bg-stone-50 rounded-lg p-2.5 border border-stone-100">
                    <p className="text-xs font-medium text-stone-700">{label}</p>
                    <p className="text-xs text-stone-400">{sub}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="text-4xl font-bold text-stone-100 leading-none">03</div>
                <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center">
                  <BarChart2 className="w-4 h-4 text-emerald-600" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2">Run the numbers on any property</h3>
              <p className="text-stone-500 text-sm mb-4">Enter a purchase price — or paste any listing — and get a complete investment model with a clear verdict.</p>
              <div className="bg-stone-50 rounded-xl border border-stone-200 p-4">
                <div className="grid grid-cols-2 gap-3 mb-3">
                  {[
                    { label: 'Monthly cashflow', value: '+$502/mo', good: true },
                    { label: 'Cash-on-cash', value: '15.06%', good: true },
                    { label: 'Cap rate', value: '9.00%', good: true },
                    { label: 'DSCR', value: '2.3x', good: true },
                  ].map(({ label, value, good }) => (
                    <div key={label} className="bg-white rounded-lg p-2 border border-stone-100">
                      <p className="text-xs text-stone-400">{label}</p>
                      <p className={`text-sm font-bold ${good ? 'text-emerald-600' : 'text-red-500'}`}>{value}</p>
                    </div>
                  ))}
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs font-semibold text-emerald-700">
                  ✓ STRONG BUY — Deal score 85/100
                </div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="text-4xl font-bold text-stone-100 leading-none">04</div>
                <div className="w-9 h-9 bg-amber-50 rounded-xl flex items-center justify-center">
                  <Briefcase className="w-4 h-4 text-amber-600" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2">Track and compare your target markets</h3>
              <p className="text-stone-500 text-sm mb-4">Save markets to your portfolio, compare them side by side, and get an instant analysis of your watchlist.</p>
              <div className="bg-stone-50 rounded-xl border border-stone-200 p-4">
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-2 text-xs text-stone-400 pb-1 border-b border-stone-200">
                    <span>Market</span><span className="text-right">Value</span><span className="text-right">Yield</span><span className="text-right">Signal</span>
                  </div>
                  {[
                    { city: 'Columbus, OH', value: '$344K', y: '5.25%', signal: 'neutral', highlight: false },
                    { city: 'Atlanta, GA', value: '$716K', y: '3.56%', signal: 'neutral', highlight: false },
                    { city: 'Toledo, OH', value: '$63K', y: '18.75%', signal: 'bullish', highlight: true },
                  ].map(({ city, value, y, signal, highlight }) => (
                    <div key={city} className={`grid grid-cols-4 gap-2 text-xs py-1 rounded ${highlight ? 'bg-emerald-50 px-1' : ''}`}>
                      <span className="text-stone-700 font-medium">{city}</span>
                      <span className="text-right text-stone-600">{value}</span>
                      <span className={`text-right font-bold ${highlight ? 'text-emerald-600' : 'text-[#3b82f6]'}`}>{y}</span>
                      <span className={`text-right ${signal === 'bullish' ? 'text-emerald-600' : 'text-stone-400'}`}>{signal}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── POSITIONING ── */}
      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="bg-stone-50 dark:bg-[#0d1117] rounded-2xl border border-stone-200 dark:border-[#1f2937] p-8 text-center">
          <p className="text-sm font-semibold text-stone-400 dark:text-[#4b5563] uppercase tracking-wide mb-4">Who is Viadomus for?</p>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-white mb-4">Between free consumer tools and $50,000/yr enterprise platforms</h2>
          <p className="text-stone-500 dark:text-[#6b7280] max-w-2xl mx-auto mb-6">
            Free tools like Zillow give you basic price data. Enterprise platforms like CoStar cost thousands per month. 
            Viadomus gives independent investors institutional-grade intelligence — vacancy rates, supply pipeline, 
            crime data, historical performance, deal analysis — at a price that makes sense.
          </p>
          <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto text-sm">
            <div className="text-left p-4 bg-white dark:bg-[#111827] rounded-xl border border-stone-200 dark:border-[#1f2937]">
              <p className="font-semibold text-stone-400 dark:text-[#4b5563] mb-2">Free tools</p>
              <p className="text-stone-500 dark:text-[#6b7280]">Basic price data only. No rental analysis, no market signals, no investment verdict.</p>
            </div>
            <div className="text-left p-4 bg-[#3b82f6] rounded-xl border border-[#3b82f6] relative">
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">You are here</div>
              <p className="font-semibold text-blue-100 mb-2">Viadomus</p>
              <p className="text-blue-100">Full institutional brief — prices, rents, vacancy, supply, crime, deals, portfolio.</p>
            </div>
            <div className="text-left p-4 bg-white dark:bg-[#111827] rounded-xl border border-stone-200 dark:border-[#1f2937]">
              <p className="font-semibold text-stone-400 dark:text-[#4b5563] mb-2">Enterprise platforms</p>
              <p className="text-stone-500 dark:text-[#6b7280]">Same data depth but $5,000–$50,000/yr. Built for institutions, not individuals.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section id="pricing" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Simple, transparent pricing</h2>
          <p className="text-stone-500 dark:text-[#6b7280] text-lg">Institutional data at a fraction of enterprise cost.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {[
            {
              name: 'Free',
              price: '$0',
              period: 'forever',
              desc: 'Get a feel for the platform',
              features: ['National market overview', 'Market Finder (1 search/mo)', '1 market report/month', '1 deal analysis/month'],
              cta: 'Get started free',
              href: '/signup',
              highlight: false,
            },
            {
              name: 'Analyst',
              price: '$89',
              period: '/month',
              desc: 'For active investors evaluating markets',
              features: ['25 market reports/month', '15 deal analyses/month', 'Market Finder (10 searches/mo)', 'Portfolio tracker (5 markets)', 'Historical charts'],
              cta: 'Get started',
              href: '/signup',
              highlight: true,
            },
            {
              name: 'Executive',
              price: '$149',
              period: '/month',
              desc: 'For serious investors who need everything',
              features: ['Unlimited market reports', 'Unlimited deal analyses', 'Market Finder (unlimited)', 'Portfolio tracker (20 markets)', 'PDF export', 'API access'],
              cta: 'Get started',
              href: '/signup',
              highlight: false,
            },
          ].map(({ name, price, period, desc, features, cta, href, highlight }) => (
            <div key={name} className={`rounded-xl p-6 border ${highlight ? 'bg-[#3b82f6] border-[#3b82f6] text-white' : 'bg-white dark:bg-[#111827] border-stone-200 dark:border-[#1f2937]'}`}>
              <p className={`text-sm font-semibold mb-1 ${highlight ? 'text-blue-100' : 'text-stone-500 dark:text-[#6b7280]'}`}>{name}</p>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-4xl font-bold">{price}</span>
                <span className={`text-sm ${highlight ? 'text-blue-200' : 'text-stone-400 dark:text-[#4b5563]'}`}>{period}</span>
              </div>
              <p className={`text-sm mb-6 ${highlight ? 'text-blue-100' : 'text-stone-500 dark:text-[#6b7280]'}`}>{desc}</p>
              <ul className="space-y-2.5 mb-6">
                {features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <CheckCircle className={`w-4 h-4 shrink-0 ${highlight ? 'text-blue-200' : 'text-emerald-500'}`} />
                    <span className={highlight ? 'text-blue-50' : 'text-stone-600 dark:text-[#9ca3af]'}>{f}</span>
                  </li>
                ))}
              </ul>
              <Link href={href} className={`block text-center py-2.5 rounded-lg text-sm font-semibold transition-colors ${highlight ? 'bg-white text-[#3b82f6] hover:bg-blue-50' : 'bg-[#3b82f6] text-white hover:bg-[#2563eb]'}`}>
                {cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="bg-[#3b82f6]">
        <div className="max-w-4xl mx-auto px-6 py-20 text-center text-white">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Start investing with better data</h2>
          <p className="text-blue-100 text-lg mb-8 max-w-2xl mx-auto">
            Join investors who use Viadomus to find markets, evaluate deals, and track their portfolio — all in one place.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link href="/signup" className="flex items-center gap-2 bg-white text-[#3b82f6] hover:bg-blue-50 px-8 py-3 rounded-lg font-semibold transition-colors">
              Get started free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/dashboard/market" className="flex items-center gap-2 border border-blue-300 hover:bg-blue-500 text-white px-8 py-3 rounded-lg font-semibold transition-colors">
              See a sample report
            </Link>
          </div>
          <p className="text-blue-200 text-sm mt-4">No credit card required · Free plan available</p>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-stone-200 dark:border-[#1f2937] bg-white dark:bg-[#0a0f1e]">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="flex flex-col md:flex-row items-start justify-between gap-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Logo size={24} />
                <span className="font-bold text-stone-900 dark:text-white">Viadomus</span>
              </div>
              <p className="text-sm text-stone-500 dark:text-[#6b7280] max-w-xs">Real estate market intelligence for independent investors.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-8 text-sm">
              <div>
                <p className="font-semibold text-stone-900 dark:text-white mb-3">Product</p>
                <div className="space-y-2">
                  <Link href="/dashboard/market" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Market Reports</Link>
                  <Link href="/dashboard/deal" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Deal Analyser</Link>
                  <Link href="/dashboard/finder" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Market Finder</Link>
                  <Link href="/dashboard/portfolio" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Portfolio</Link>
                </div>
              </div>
              <div>
                <p className="font-semibold text-stone-900 dark:text-white mb-3">Company</p>
                <div className="space-y-2">
                  <a href="#pricing" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Pricing</a>
                  <Link href="/login" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Sign in</Link>
                  <Link href="/signup" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Sign up</Link>
                </div>
              </div>
              <div>
                <p className="font-semibold text-stone-900 dark:text-white mb-3">Legal</p>
                <div className="space-y-2">
                  <a href="/privacy" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Privacy Policy</a>
                  <a href="/terms" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Terms of Service</a>
                  <a href="/docs" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">API Docs</a>
                  <a href="/affiliates" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Affiliate Program</a>
                  <a href="/affiliates/login" className="block text-stone-500 dark:text-[#6b7280] hover:text-stone-900 dark:hover:text-white transition-colors">Affiliate Login</a>
                </div>
              </div>
            </div>
          </div>
          <div className="border-t border-stone-100 dark:border-[#1f2937] mt-8 pt-6 flex flex-col md:flex-row items-center justify-between gap-2">
            <p className="text-xs text-stone-400 dark:text-[#4b5563]">© 2026 Viadomus. All rights reserved.</p>
            <p className="text-xs text-stone-400 dark:text-[#4b5563]">Data updated monthly. For informational purposes only. Not financial advice.</p>
          </div>
        </div>
      </footer>

    </div>
  )
}
