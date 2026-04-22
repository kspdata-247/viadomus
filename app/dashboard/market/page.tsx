'use client'

export const dynamic = 'force-dynamic'

export default function MarketPageWrapper() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>}>
      <MarketPage />
    </Suspense>
  )
}
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Search, TrendingUp, TrendingDown, Minus, Lock, Building2, Users, Briefcase, MapPin, ShieldCheck, Train, Bike, PersonStanding, BarChart2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatPct, scoreBg } from '@/lib/utils'
import { ZipMarketSnapshot } from '@/types'
import { createClient } from '@/lib/supabase/client'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

function TrendBadge({ pct }: { pct: number }) {
  if (pct > 0) return <span className="flex items-center gap-0.5 text-xs font-medium text-emerald-600"><TrendingUp className="w-3 h-3" />+{pct}%</span>
  if (pct < 0) return <span className="flex items-center gap-0.5 text-xs font-medium text-red-500"><TrendingDown className="w-3 h-3" />{pct}%</span>
  return <span className="flex items-center gap-0.5 text-xs text-stone-400"><Minus className="w-3 h-3" />0%</span>
}

function HistoryChart({ values, labels, color }: { values: number[], labels: string[], color: string }) {
  const data = values.map((v, i) => ({ label: labels[i] || '', value: v }))
  return (
    <ResponsiveContainer width="100%" height={100}>
      <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
        <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#9ca3af' }} tickLine={false} interval={Math.floor(data.length / 4)} axisLine={false} />
        <YAxis hide domain={['auto', 'auto']} />
        <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e5e7eb', padding: '4px 8px', background: '#fff', color: '#111' }}
          formatter={(v: any) => [Number(v) >= 1000 ? '$' + Number(v).toLocaleString() : Number(v).toFixed(1) + '%', '']} />
        <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 3, fill: color }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

function SignalDot({ status }: { status: 'good' | 'warn' | 'bad' | 'neutral' }) {
  const colors = { good: 'bg-emerald-400', warn: 'bg-amber-400', bad: 'bg-red-400', neutral: 'bg-stone-300' }
  return <span className={`inline-block w-2 h-2 rounded-full shrink-0 mt-0.5 ${colors[status]}`} />
}

function ScoreBar({ score, label }: { score: number, label: string }) {
  const color = score >= 70 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : 'bg-red-500'
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-stone-500 dark:text-[#6b7280] w-20 shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-stone-100 dark:bg-[#1f2937] rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs font-medium w-6 text-stone-700 dark:text-white">{score}</span>
    </div>
  )
}

function AffordabilityGauge({ rentPct }: { rentPct: number }) {
  const capped = Math.min(Math.max(rentPct, 0), 50)
  const angle = (capped / 50) * 180 - 90
  const r = 55, cx = 70, cy = 60
  const toRad = (d: number) => (d * Math.PI) / 180
  const nx = cx + r * Math.cos(toRad(angle - 90))
  const ny = cy + r * Math.sin(toRad(angle - 90))
  const status = rentPct < 25 ? 'Affordable' : rentPct < 35 ? 'Moderate' : 'Stressed'
  const statusColor = rentPct < 25 ? '#10b981' : rentPct < 35 ? '#f59e0b' : '#ef4444'
  return (
    <div className="flex flex-col items-center">
      <svg width={140} height={75} viewBox="0 0 140 75">
        <path d="M 15 60 A 55 55 0 0 1 125 60" fill="none" stroke="#fee2e2" strokeWidth="10" strokeLinecap="round" />
        <path d="M 15 60 A 55 55 0 0 1 70 5" fill="none" stroke="#fef3c7" strokeWidth="10" strokeLinecap="round" />
        <path d="M 70 5 A 55 55 0 0 1 125 60" fill="none" stroke="#d1fae5" strokeWidth="10" strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="3" fill="currentColor" />
      </svg>
      <div className="text-center -mt-1">
        <p className="text-xl font-bold" style={{ color: statusColor }}>{rentPct.toFixed(0)}%</p>
        <p className="text-xs text-stone-500 dark:text-[#6b7280]">{status}</p>
      </div>
    </div>
  )
}

function PlaceholderCard({ title, description, badge }: { title: string, description: string, badge: string }) {
  return (
    <Card className="border-dashed border-stone-200 dark:border-[#374151]">
      <CardContent className="pt-4 flex flex-col items-center justify-center py-6 text-center">
        <Lock className="w-5 h-5 text-stone-300 dark:text-[#374151] mb-2" />
        <p className="text-sm font-medium text-stone-600 dark:text-[#6b7280] mb-1">{title}</p>
        <p className="text-xs text-stone-400 dark:text-[#4b5563] mb-2">{description}</p>
        <span className="text-xs bg-stone-100 dark:bg-[#1f2937] text-stone-500 dark:text-[#6b7280] px-2 py-0.5 rounded-full">{badge}</span>
      </CardContent>
    </Card>
  )
}


function getMarketCycle(zhviYoy?: number, zoriYoy?: number, vacancyRate?: number, permitsLatest?: number, permitsTrend?: number[]): { cycle: string; color: string; description: string } {
  let bullPoints = 0, bearPoints = 0
  if (zhviYoy !== undefined) zhviYoy > 2 ? bullPoints++ : zhviYoy < 0 ? bearPoints += 2 : bearPoints++
  if (zoriYoy !== undefined) zoriYoy > 2 ? bullPoints++ : zoriYoy < 0 ? bearPoints += 2 : bearPoints++
  if (vacancyRate !== undefined) vacancyRate < 6 ? bullPoints += 2 : vacancyRate > 10 ? bearPoints += 2 : bearPoints++
  if (permitsTrend && permitsTrend.length >= 6) {
    const recent = permitsTrend.slice(-3).reduce((a,b) => a+b,0) / 3
    const older = permitsTrend.slice(0,3).reduce((a,b) => a+b,0) / 3
    recent > older * 1.1 ? bullPoints++ : recent < older * 0.9 ? bearPoints++ : null
  }
  if (bullPoints >= 4) return { cycle: 'Expansion', color: 'text-emerald-600 dark:text-emerald-400', description: 'Strong demand, rising values and rents' }
  if (bullPoints >= 2 && bearPoints <= 1) return { cycle: 'Recovery', color: 'text-blue-600 dark:text-[#3b82f6]', description: 'Market stabilising after correction' }
  if (bearPoints >= 4) return { cycle: 'Contraction', color: 'text-red-600 dark:text-red-400', description: 'Declining values and softening rents' }
  return { cycle: 'Plateau', color: 'text-amber-600 dark:text-amber-400', description: 'Mixed signals, sideways movement' }
}

function getPeakTrough(spark?: number[], labels?: string[]): { peak: number; peakDate: string; trough: number; troughDate: string; pctFromPeak: number } | null {
  if (!spark || !labels || spark.length < 2) return null
  const peak = Math.max(...spark)
  const trough = Math.min(...spark)
  const peakIdx = spark.indexOf(peak)
  const troughIdx = spark.indexOf(trough)
  const current = spark[spark.length - 1]
  return {
    peak, peakDate: labels[peakIdx] || '',
    trough, troughDate: labels[troughIdx] || '',
    pctFromPeak: parseFloat(((current - peak) / peak * 100).toFixed(1)) || 0
  }
}

function getSupplyPressure(permitsLatest?: number, population?: number): { level: string; color: string; ratio: number } | null {
  if (!permitsLatest || !population) return null
  const annualPer1000 = (permitsLatest * 12 / population) * 1000
  if (annualPer1000 > 20) return { level: 'High', color: 'text-red-600 dark:text-red-400', ratio: parseFloat(annualPer1000.toFixed(1)) }
  if (annualPer1000 > 10) return { level: 'Moderate', color: 'text-amber-600 dark:text-amber-400', ratio: parseFloat(annualPer1000.toFixed(1)) }
  return { level: 'Low', color: 'text-emerald-600 dark:text-emerald-400', ratio: parseFloat(annualPer1000.toFixed(1)) }
}

function getRiskFactors(data: ZipMarketSnapshot): string[] {
  const risks: string[] = []
  if ((data.vacancy_rate || 0) > 10) risks.push('Vacancy rate of ' + data.vacancy_rate + '% is ' + (Math.round((data.vacancy_rate||0)/7*10)/10).toFixed(1) + 'x the healthy 5-7% threshold — signals oversupply')
  if ((data.zori_rent_yoy_pct || 0) < 0) risks.push('Rents declining ' + Math.abs(data.zori_rent_yoy_pct||0) + '% YoY — reduces income potential for new acquisitions')
  if ((data.zhvi_value_yoy_pct || 0) < 0) risks.push('Home values down ' + Math.abs(data.zhvi_value_yoy_pct||0) + '% YoY — negative equity risk for leveraged purchases')
  if ((data.mortgage_rate || 0) > 7) risks.push('30yr mortgage at ' + data.mortgage_rate + '% compresses cashflow — requires larger down payment for positive returns')
  if ((data.unemployment_rate || 0) > 5) risks.push('Unemployment at ' + data.unemployment_rate + '% above healthy 4% — tenant default risk elevated')
  if ((data.violent_crime_rate || 0) > 35) risks.push('Violent crime rate above state average — may impact tenant quality and insurance costs')
  if ((data.gross_yield || 0) < 4) risks.push('Gross yield of ' + data.gross_yield + '% is below the 5%+ threshold for positive cashflow at current rates')
  if (risks.length === 0) risks.push('No major risk factors identified — market fundamentals appear stable')
  return risks
}

function MarketPage() {
  const [zip, setZip] = useState('')
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<ZipMarketSnapshot | null>(null)
  const [error, setError] = useState('')
  const searchParams = useSearchParams()
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      supabase.from('users').select('plan').eq('id', user.id).single()
        .then(({ data }) => { if (data?.plan) setUserPlan(data.plan) })
    })
  }, [])
  const [comparables, setComparables] = useState<any[]>([])
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [pdfQuota, setPdfQuota] = useState<{ limit: number; used: number; remaining: number; plan: string } | null>(null)
  const [portfolioQuota, setPortfolioQuota] = useState<{ limit: number; used: number; remaining: number; saved: string[] } | null>(null)
  const [national, setNational] = useState<any>(null)
  const [historical, setHistorical] = useState<any>(null)
  const [userPlan, setUserPlan] = useState<string>('free')

  useEffect(() => {
    fetch('/api/pdf/quota').then(r => r.json()).then(q => setPdfQuota(q)).catch(() => {})
    fetch('/api/portfolio/quota').then(r => r.json()).then(q => setPortfolioQuota(q)).catch(() => {})
  }, [])

  useEffect(() => {
    if (data?.zip && portfolioQuota?.saved) {
      setSaved(portfolioQuota.saved.includes(data.zip))
    }
  }, [data?.zip, portfolioQuota])

  useEffect(() => {
    const urlZip = searchParams.get('zip')
    if (urlZip && /^\d{5}$/.test(urlZip)) {
      setZip(urlZip)
      searchZip(urlZip)
    }
  }, [])

  async function exportPdf() {
    if (!data) return
    setExporting(true)
    try {
      const res = await fetch('/api/pdf/market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({ error: 'Export failed' }))
        throw new Error(j.error || 'Export failed')
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const dateStr = new Date().toISOString().slice(0, 10)
      a.download = `viadomus-market-${data.zip}-${dateStr}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      // Refresh quota so the counter updates without reload
      fetch('/api/pdf/quota').then(r => r.json()).then(q => setPdfQuota(q)).catch(() => {})
    } catch (e) {
      console.error(e)
      alert(e instanceof Error ? e.message : 'Export failed')
    } finally {
      setExporting(false)
    }
  }

  async function saveToPortfolio() {
    if (!data) return
    setSaving(true)
    try {
      const res = await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zip: data.zip, city: data.city, state: data.state }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({ error: 'Save failed' }))
        throw new Error(j.error || 'Save failed')
      }
      setSaved(true)
      // Refresh quota so the counter updates
      fetch('/api/portfolio/quota').then(r => r.json()).then(q => setPortfolioQuota(q)).catch(() => {})
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Save failed')
    } finally { setSaving(false) }
  }

  async function searchZip(newZip: string) {
    setZip(newZip)
    setError(''); setLoading(true); setData(null); setComparables([])
    try {
      const res = await fetch('/api/market?zip=' + newZip + '&ai=true')
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to load market data'); return }
      setData(json)
      fetch('/api/comparables?zip=' + newZip)
        .then(r => r.json())
        .then(d => setComparables(d.comparables || []))
        .catch(() => {})
      if (!national) {
        fetch('/api/national')
          .then(r => r.json())
          .then(d => setNational(d))
          .catch(() => {})
      }
      fetch('/api/historical?zip=' + newZip)
        .then(r => r.json())
        .then(d => setHistorical(d))
        .catch(() => {})
    } catch { setError('Network error. Please try again.') }
    finally { setLoading(false) }
  }

  function handleReset() {
    setData(null); setZip(''); setError(''); setComparables([])
  }

  async function handleSearch() {
    if (!/^\d{5}$/.test(zip)) { setError('Enter a valid 5-digit zip code'); return }
    setError(''); setLoading(true); setData(null)
    try {
      const res = await fetch(`/api/market?zip=${zip}&ai=true`)
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to load market data'); return }
      setData(json)
      // Fetch comparable markets
      fetch('/api/historical?zip=' + zip)
        .then(r => r.json())
        .then(d => setHistorical(d))
        .catch(() => {})
      fetch('/api/national')
        .then(r => r.json())
        .then(d => setNational(d))
        .catch(() => {})
      fetch('/api/comparables?zip=' + zip)
        .then(r => r.json())
        .then(d => setComparables(d.comparables || []))
        .catch(() => {})
    } catch { setError('Network error. Please try again.') }
    finally { setLoading(false) }
  }

  const rentPct = data?.zori_rent && data?.median_household_income
    ? (data.zori_rent * 12 / data.median_household_income) * 100 : null

  const donutData = data?.renter_pct ? [
    { name: 'Renters', value: data.renter_pct },
    { name: 'Owners', value: 100 - data.renter_pct },
  ] : []

  const getStatus = (val: number | undefined, good: number, bad: number, invert = false): 'good' | 'warn' | 'bad' | 'neutral' => {
    if (val === undefined) return 'neutral'
    if (invert) return val <= good ? 'good' : val <= bad ? 'warn' : 'bad'
    return val >= good ? 'good' : val >= bad ? 'warn' : 'bad'
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-white mb-1">Market Intelligence</h1>
        <p className="text-stone-500 dark:text-[#6b7280] text-sm">Institutional-grade market analysis for any US zip code</p>
      </div>

      {/* Search */}
      <div className="flex gap-3 mb-6">
        <Input placeholder="Enter zip code (e.g. 43215)" value={zip}
          onChange={e => setZip(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()}
          error={error && !error.toLowerCase().includes('limit reached') ? error : undefined} className="max-w-xs" />
        <Button onClick={handleSearch} loading={loading}>
          <Search className="w-4 h-4" /> Analyse
        </Button>
      </div>
      {error && error.toLowerCase().includes('limit reached') && (
        <p className="text-sm text-red-600 -mt-4 mb-6">
          {error}
          <Link href="/dashboard/billing" className="ml-2 text-blue-500 underline hover:text-blue-400 font-medium">Upgrade your plan →</Link>
        </p>
      )}

      {/* ── EMPTY STATE ── */}
      {!loading && !data && (
        <div className="space-y-6">
          {/* Suggested markets */}
          <div className="bg-white dark:bg-[#111827] rounded-xl border border-stone-200 dark:border-[#1f2937] p-5">
            <p className="text-sm font-semibold text-stone-900 dark:text-white mb-3">Popular markets to explore</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                { zip: '43215', city: 'Columbus, OH', yield: '5.25%' },
                { zip: '78701', city: 'Austin, TX', yield: '5.19%' },
                { zip: '30307', city: 'Atlanta, GA', yield: '3.56%' },
                { zip: '37201', city: 'Nashville, TN', yield: '4.8%' },
                { zip: '33442', city: 'Deerfield Beach, FL', yield: '15.97%' },
                { zip: '60636', city: 'Chicago, IL', yield: '15.72%' },
                { zip: '77076', city: 'Houston, TX', yield: '12.78%' },
                { zip: '44132', city: 'Euclid, OH', yield: '12.32%' },
              ].map(({ zip, city, yield: y }) => (
                <button key={zip} onClick={() => searchZip(zip)}
                  className="text-left p-3 rounded-lg border border-stone-200 dark:border-[#1f2937] hover:border-[#3b82f6] hover:bg-blue-50 dark:hover:bg-blue-500/5 transition-colors">
                  <p className="text-xs text-stone-400 dark:text-[#4b5563]">{zip}</p>
                  <p className="text-sm font-medium text-stone-900 dark:text-white">{city}</p>
                  <p className="text-xs text-[#3b82f6] font-medium">{y} yield</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-xl" />
          <div className="grid grid-cols-4 gap-3">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
          <div className="grid grid-cols-2 gap-4">{[...Array(2)].map((_,i) => <Skeleton key={i} className="h-48 rounded-xl" />)}</div>
        </div>
      )}

      {data && !loading && (
        <div className="space-y-4">
        <button onClick={handleReset} className="flex items-center gap-1.5 text-sm text-stone-400 hover:text-stone-700 dark:hover:text-white transition-colors mb-2">← New search</button>

          {/* ── HERO ── */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h2 className="text-2xl font-bold text-stone-900 dark:text-white">
                      {data.city ? `${data.city}, ${data.state}` : `Zip ${data.zip}`}
                    </h2>
                    <span className="text-stone-400 dark:text-[#6b7280] font-normal text-lg">{data.zip}</span>
                    {data.ai_sentiment && <Badge variant={data.ai_sentiment}>{data.ai_sentiment.charAt(0).toUpperCase() + data.ai_sentiment.slice(1)}</Badge>}
                  </div>
                  {data.county && data.state && <p className="text-xs text-stone-400 dark:text-[#4b5563] mb-2"><MapPin className="w-3 h-3 inline mr-1" />{data.county} County · {data.state}</p>}
                  {data.ai_headline && <p className="text-stone-600 dark:text-[#9ca3af] text-sm max-w-2xl mb-3">{data.ai_headline}</p>}
                  <div className="flex items-center gap-5 flex-wrap text-xs text-stone-500 dark:text-[#6b7280]">
                    {data.population && <span><Users className="w-3 h-3 inline mr-1" />Pop. {data.population.toLocaleString()} · Median age {data.median_age}</span>}
                    {data.unemployment_rate && <span><Briefcase className="w-3 h-3 inline mr-1" />{data.unemployment_rate}% unemployment · {data.unemployment_month} · metro area</span>}
                    {data.mortgage_rate && <span>30yr fixed: <strong className="text-stone-700 dark:text-white">{data.mortgage_rate}%</strong></span>}
                    {data.median_household_income && <span>Median income: <strong className="text-stone-700 dark:text-white">{formatCurrency(data.median_household_income)}</strong></span>}
                  </div>
                </div>
                {(() => {
                  const canExport = (pdfQuota?.remaining ?? 0) > 0
                  const hasPlan = (pdfQuota?.limit ?? 0) > 0
                  if (!hasPlan) {
                    return (
                      <Link href="/dashboard/billing"
                        title="PDF export is available on the Executive plan. Click to upgrade."
                        className="mr-2 shrink-0 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-stone-200 dark:border-[#374151] text-stone-400 dark:text-[#6b7280] hover:border-[#3b82f6] hover:text-[#3b82f6] transition-colors">
                        <Lock className="w-3 h-3" />
                        Export PDF
                      </Link>
                    )
                  }
                  return (
                    <div className="mr-2 shrink-0 flex items-center gap-2">
                      <button onClick={exportPdf} disabled={exporting || !canExport}
                        title={!canExport ? `Monthly limit reached (${pdfQuota?.used}/${pdfQuota?.limit})` : undefined}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg border border-stone-200 dark:border-[#374151] text-stone-600 dark:text-[#6b7280] hover:border-[#3b82f6] hover:text-[#3b82f6] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                        {exporting ? 'Exporting...' : 'Export PDF'}
                      </button>
                      {pdfQuota && pdfQuota.limit < 9999 && (
                        <span className="text-[10px] text-stone-400 dark:text-[#6b7280]">{pdfQuota.remaining}/{pdfQuota.limit}</span>
                      )}
                    </div>
                  )
                })()}
                {(() => {
                  const pq = portfolioQuota
                  const hasPlan = (pq?.limit ?? 0) > 0
                  const atLimit = !saved && pq != null && (pq.remaining ?? 0) <= 0
                  if (!hasPlan) {
                    return (
                      <Link href="/dashboard/billing"
                        title="Portfolio saves require a paid plan. Click to upgrade."
                        className="mr-2 shrink-0 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-stone-200 dark:border-[#374151] text-stone-400 dark:text-[#6b7280] hover:border-[#3b82f6] hover:text-[#3b82f6] transition-colors">
                        <Lock className="w-3 h-3" />
                        Portfolio
                      </Link>
                    )
                  }
                  if (atLimit) {
                    return (
                      <Link href="/dashboard/billing"
                        title={`Portfolio limit reached (${pq?.used}/${pq?.limit}). Click to upgrade.`}
                        className="mr-2 shrink-0 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-stone-200 dark:border-[#374151] text-stone-400 dark:text-[#6b7280] hover:border-[#3b82f6] hover:text-[#3b82f6] transition-colors">
                        <Lock className="w-3 h-3" />
                        {pq?.used}/{pq?.limit}
                      </Link>
                    )
                  }
                  return (
                    <button onClick={saveToPortfolio} disabled={saving || saved}
                      className={`mr-2 shrink-0 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${saved ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20' : 'border-stone-200 dark:border-[#374151] text-stone-600 dark:text-[#6b7280] hover:border-[#3b82f6] hover:text-[#3b82f6]'}`}>
                      {saved ? '✓ Saved' : saving ? 'Saving...' : `+ Portfolio${pq && pq.limit < 9999 ? ` (${pq.used}/${pq.limit})` : ''}`}
                    </button>
                  )
                })()}
                {data.investment_score !== undefined && (
                  <div className={`text-center px-5 py-3 rounded-xl ml-4 shrink-0 ${scoreBg(data.investment_score)}`}>
                    <div className="text-3xl font-bold">{data.investment_score}</div>
                    <div className="text-xs font-medium opacity-75">/ 100</div>
                    <div className="text-xs opacity-60">Score</div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ── EXECUTIVE SUMMARY ── */}
          {(() => {
            const cycle = getMarketCycle(data.zhvi_value_yoy_pct, data.zori_rent_yoy_pct, data.vacancy_rate, data.permits_latest, data.permits_trend)
            const valuePeak = getPeakTrough(data.zhvi_spark, data.zhvi_labels)
            const rentPeak = getPeakTrough(data.zori_spark, data.zori_labels)
            const supply = getSupplyPressure(data.permits_latest, data.population)
            const risks = getRiskFactors(data)
            return (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Market Cycle */}
                <Card>
                  <CardContent className="pt-4">
                    <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">Market Cycle</p>
                    <p className={`text-xl font-bold ${cycle.color}`}>{cycle.cycle}</p>
                    <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">{cycle.description}</p>
                  </CardContent>
                </Card>
                {/* Value from Peak */}
                {valuePeak && (
                  <Card>
                    <CardContent className="pt-4">
                      <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">Value vs Peak</p>
                      <p className={`text-xl font-bold ${valuePeak.pctFromPeak < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {valuePeak.pctFromPeak > 0 ? '+' : ''}{valuePeak.pctFromPeak}%
                      </p>
                      <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">Peak {formatCurrency(valuePeak.peak)} · {valuePeak.peakDate}</p>
                    </CardContent>
                  </Card>
                )}
                {/* Supply Pressure */}
                {supply && (
                  <Card>
                    <CardContent className="pt-4">
                      <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">Supply Pressure</p>
                      <p className={`text-xl font-bold ${supply.color}`}>{supply.level}</p>
                      <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">{supply.ratio} new units per 1,000 residents/yr</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )
          })()}

          {/* ── RISK FACTORS ── */}
          {(() => {
            const risks = getRiskFactors(data)
            return (
              <Card>
                <CardHeader><CardTitle>Risk Factors</CardTitle></CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {risks.map((risk, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <span className={`shrink-0 mt-0.5 font-bold ${risk.includes('No major') ? 'text-emerald-500' : 'text-red-500'}`}>
                          {risk.includes('No major') ? '✓' : (i + 1) + '.'}
                        </span>
                        <span className="text-stone-600 dark:text-[#9ca3af]">{risk}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )
          })()}

          {/* ── COMPARABLE MARKETS ── */}
          {comparables.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Comparable Markets <span className="text-xs font-normal text-stone-400 dark:text-[#4b5563] ml-2">Same state · Similar value range · Ranked by yield</span></CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {comparables.map((c: any) => (
                    <button key={c.zip} onClick={() => searchZip(c.zip)}
                      className="text-left p-3 bg-stone-50 dark:bg-[#0d1117] hover:bg-[#3b82f6]/10 hover:border-[#3b82f6] rounded-lg border border-stone-200 dark:border-[#1f2937] transition-colors">
                      <p className="text-xs text-stone-400 dark:text-[#4b5563]">{c.zip}</p>
                      <p className="text-sm font-semibold text-stone-900 dark:text-white">{c.city}</p>
                      <p className="text-xs text-stone-500 dark:text-[#6b7280]">{c.county}</p>
                      <div className="mt-2 space-y-0.5">
                        <p className="text-xs text-stone-600 dark:text-[#9ca3af]">{c.zhvi_value ? '$' + c.zhvi_value.toLocaleString() : '—'}</p>
                        <p className="text-xs font-medium text-[#3b82f6]">Yield {c.gross_yield}%</p>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── PRICE + RENT CHARTS ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.zhvi_value && data.zhvi_spark && data.zhvi_labels && (
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="text-xs text-stone-500 dark:text-[#6b7280]">Median Home Value</p>
                      <p className="text-2xl font-bold text-stone-900 dark:text-white">{formatCurrency(data.zhvi_value)}</p>
                    </div>
                    <div className="text-right">
                      {data.zhvi_value_yoy_pct !== undefined && <TrendBadge pct={data.zhvi_value_yoy_pct} />}
                      {data.gross_yield && <p className="text-xs text-[#3b82f6] font-medium mt-0.5">Yield {data.gross_yield}%</p>}
                    </div>
                  </div>
                  <HistoryChart values={data.zhvi_spark} labels={data.zhvi_labels} color={(data.zhvi_value_yoy_pct ?? 0) >= 0 ? '#10b981' : '#ef4444'} />
                  <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">12-month trend</p>
                </CardContent>
              </Card>
            )}
            {data.zori_rent && data.zori_spark && data.zori_labels && (
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="text-xs text-stone-500 dark:text-[#6b7280]">Median Market Rent</p>
                      <p className="text-2xl font-bold text-stone-900 dark:text-white">{formatCurrency(data.zori_rent)}<span className="text-sm font-normal text-stone-400">/mo</span></p>
                    </div>
                    {data.zori_rent_yoy_pct !== undefined && <TrendBadge pct={data.zori_rent_yoy_pct} />}
                  </div>
                  <HistoryChart values={data.zori_spark} labels={data.zori_labels} color={(data.zori_rent_yoy_pct ?? 0) >= 0 ? '#10b981' : '#ef4444'} />
                  <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">12-month trend</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* ── RENT BY BEDROOM ── */}
          {(data.median_rent_studio || data.median_rent_1bed || data.median_rent_2bed || data.median_rent_3bed) && (
            <Card>
              <CardHeader><CardTitle>Rent by Bedroom</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: 'Studio', value: data.median_rent_studio },
                    { label: '1 Bedroom', value: data.median_rent_1bed },
                    { label: '2 Bedroom', value: data.median_rent_2bed },
                    { label: '3 Bedroom', value: data.median_rent_3bed },
                  ].map(({ label, value }) => value ? (
                    <div key={label} className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-3 border border-stone-100 dark:border-[#1f2937]">
                      <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">{label}</p>
                      <p className="text-lg font-bold text-stone-900 dark:text-white">{formatCurrency(value)}</p>
                      <p className="text-xs text-stone-400 dark:text-[#4b5563]">/month</p>
                    </div>
                  ) : null)}
                </div>
                <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-3">Source: US Census ACS 2022</p>
              </CardContent>
            </Card>
          )}

          {/* ── MARKET SIGNALS ── */}
          <Card>
            <CardHeader><CardTitle>Market Signals</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  { label: 'Vacancy Rate', value: data.vacancy_rate ? formatPct(data.vacancy_rate) : '—', sub: 'healthy < 6%', status: getStatus(data.vacancy_rate, 6, 10, true) },
                  { label: 'Rent Trend', value: data.zori_rent_yoy_pct !== undefined ? (data.zori_rent_yoy_pct > 0 ? '+' : '') + data.zori_rent_yoy_pct + '%' : '—', sub: 'year over year', status: getStatus(data.zori_rent_yoy_pct, 3, 0) },
                  { label: 'Value Trend', value: data.zhvi_value_yoy_pct !== undefined ? (data.zhvi_value_yoy_pct > 0 ? '+' : '') + data.zhvi_value_yoy_pct + '%' : '—', sub: 'year over year', status: getStatus(data.zhvi_value_yoy_pct, 3, 0) },
                  { label: 'Gross Yield', value: data.gross_yield ? data.gross_yield + '%' : '—', sub: 'annual rent / value', status: getStatus(data.gross_yield, 6, 4) },
                  { label: 'Unemployment', value: data.unemployment_rate ? data.unemployment_rate + '%' : '—', sub: data.unemployment_month || 'latest', status: getStatus(data.unemployment_rate, 4, 6, true) },
                  { label: 'Renter Market', value: data.renter_pct ? formatPct(data.renter_pct) : '—', sub: 'renter occupied', status: getStatus(data.renter_pct, 60, 40) },
                ].map(({ label, value, sub, status }) => (
                  <div key={label} className="flex items-start gap-2.5 p-3 bg-stone-50 dark:bg-[#0d1117] rounded-lg border border-stone-100 dark:border-[#1f2937]">
                    <SignalDot status={status} />
                    <div>
                      <p className="text-xs text-stone-500 dark:text-[#6b7280]">{label}</p>
                      <p className="text-sm font-bold text-stone-900 dark:text-white">{value}</p>
                      <p className="text-xs text-stone-400 dark:text-[#4b5563]">{sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* ── LIVABILITY ── */}
          {(data.walk_score || data.transit_score || data.bike_score) && (
            <Card>
              <CardHeader><CardTitle>Livability Scores</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-3">
                    {data.walk_score && <ScoreBar score={data.walk_score} label="Walk Score" />}
                    {data.transit_score && <ScoreBar score={data.transit_score} label="Transit" />}
                    {data.bike_score && <ScoreBar score={data.bike_score} label="Bike Score" />}
                    {data.transit_summary && <p className="text-xs text-stone-400 dark:text-[#4b5563] pt-1">{data.transit_summary}</p>}
                  </div>
                  <div className="space-y-2">
                    {data.walk_description && (
                      <div className="flex items-center gap-2">
                        <PersonStanding className="w-4 h-4 text-[#3b82f6]" />
                        <span className="text-sm text-stone-700 dark:text-[#d1d5db] font-medium">{data.walk_description}</span>
                      </div>
                    )}
                    {data.transit_description && (
                      <div className="flex items-center gap-2">
                        <Train className="w-4 h-4 text-[#3b82f6]" />
                        <span className="text-sm text-stone-700 dark:text-[#d1d5db]">{data.transit_description}</span>
                      </div>
                    )}
                    {data.bike_description && (
                      <div className="flex items-center gap-2">
                        <Bike className="w-4 h-4 text-[#3b82f6]" />
                        <span className="text-sm text-stone-700 dark:text-[#d1d5db]">{data.bike_description}</span>
                      </div>
                    )}
                    {data.schools_nearby !== undefined && data.schools_nearby > 0 && (
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-[#3b82f6]" />
                        <span className="text-sm text-stone-700 dark:text-[#d1d5db]">{data.schools_nearby} schools within 3km</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── CRIME ── */}
          {(data.violent_crime_rate || data.property_crime_rate) && (
            <Card>
              <CardHeader><CardTitle>Crime Index <span className="text-xs font-normal text-stone-400 ml-2">State-level · FBI UCR 2022</span></CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-4 border border-stone-100 dark:border-[#1f2937]">
                    <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">Violent Crime Rate</p>
                    <p className="text-2xl font-bold text-stone-900 dark:text-white">{data.violent_crime_rate?.toFixed(1)}</p>
                    <p className="text-xs text-stone-400 dark:text-[#4b5563]">per 100,000 residents/month</p>
                    <div className={`mt-2 text-xs font-medium ${(data.violent_crime_rate || 0) < 25 ? 'text-emerald-600' : (data.violent_crime_rate || 0) < 40 ? 'text-amber-600' : 'text-red-600'}`}>
                      {(data.violent_crime_rate || 0) < 25 ? 'Below average' : (data.violent_crime_rate || 0) < 40 ? 'Average' : 'Above average'}
                    </div>
                  </div>
                  <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-4 border border-stone-100 dark:border-[#1f2937]">
                    <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">Property Crime Rate</p>
                    <p className="text-2xl font-bold text-stone-900 dark:text-white">{data.property_crime_rate?.toFixed(1)}</p>
                    <p className="text-xs text-stone-400 dark:text-[#4b5563]">per 100,000 residents/month</p>
                    <div className={`mt-2 text-xs font-medium ${(data.property_crime_rate || 0) < 150 ? 'text-emerald-600' : (data.property_crime_rate || 0) < 250 ? 'text-amber-600' : 'text-red-600'}`}>
                      {(data.property_crime_rate || 0) < 150 ? 'Below average' : (data.property_crime_rate || 0) < 250 ? 'Average' : 'Above average'}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── DEMOGRAPHICS ── */}
          <div className="grid grid-cols-2 gap-4">
            {donutData.length > 0 && (
              <Card>
                <CardHeader><CardTitle>Renter vs Owner Split</CardTitle></CardHeader>
                <CardContent className="flex items-center gap-4">
                  <PieChart width={110} height={110}>
                    <Pie data={donutData} cx={50} cy={50} innerRadius={30} outerRadius={50} dataKey="value" strokeWidth={0}>
                      <Cell fill="#3b82f6" />
                      <Cell fill="#e5e7eb" />
                    </Pie>
                  </PieChart>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-[#3b82f6] inline-block" />
                      <span className="text-sm text-stone-700 dark:text-[#d1d5db]">Renters <strong>{data.renter_pct?.toFixed(0)}%</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-stone-200 dark:bg-[#374151] inline-block" />
                      <span className="text-sm text-stone-700 dark:text-[#d1d5db]">Owners <strong>{(100-(data.renter_pct??0)).toFixed(0)}%</strong></span>
                    </div>
                    <p className="text-xs text-stone-400 dark:text-[#4b5563]">Census ACS 2022</p>
                  </div>
                </CardContent>
              </Card>
            )}
            {rentPct && (
              <Card>
                <CardHeader><CardTitle>Rent Affordability</CardTitle></CardHeader>
                <CardContent><AffordabilityGauge rentPct={rentPct} /></CardContent>
              </Card>
            )}
          </div>

          {/* ── BUILDING PERMITS ── */}
          {data.permits_latest && data.permits_trend && data.permits_trend_dates && data.permits_metro && (data.city ? data.permits_metro.toLowerCase().includes(data.state?.toLowerCase() || '') : true) && (
            <Card>
              <CardHeader>
                <CardTitle>
                  Building Permits
                  <span className="text-xs font-normal text-stone-400 dark:text-[#4b5563] ml-2">
                    {data.permits_metro}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-2xl font-bold text-stone-900 dark:text-white">{data.permits_latest.toLocaleString()}</p>
                    <p className="text-xs text-stone-400 dark:text-[#4b5563]">units/month · {data.permits_date} · {data.permits_metro}</p>
                  </div>
                  <div className={`text-xs font-medium px-2 py-1 rounded-full ${
                    data.permits_trend[data.permits_trend.length-1] > data.permits_trend[0]
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400'
                  }`}>
                    {data.permits_trend[data.permits_trend.length-1] > data.permits_trend[0] ? '↑' : '↓'} Supply pipeline
                  </div>
                </div>
                {(() => {
                  const chartData = data.permits_trend!.map((v, i) => ({
                    label: data.permits_trend_dates![i] || '',
                    value: v,
                    national: data.permits_national_trend?.[i] ?? null,
                  }))
                  return (
                    <ResponsiveContainer width="100%" height={100}>
                      <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                        <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#9ca3af' }} tickLine={false}
                          interval={Math.floor(chartData.length / 4)} axisLine={false} />
                        <YAxis hide domain={['auto', 'auto']} />
                        <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e5e7eb', padding: '4px 8px', background: '#fff', color: '#111' }}
                          formatter={(v: any, name: any) => [Number(v).toLocaleString(), name === 'value' ? data.permits_metro : 'US (scaled)']} />
                        <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
                        {data.permits_national_trend && <Line type="monotone" dataKey="national" stroke="#9ca3af" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />}
                      </LineChart>
                    </ResponsiveContainer>
                  )
                })()}
                <div className="flex items-center gap-4 mt-1 text-xs text-stone-400 dark:text-[#4b5563]">
                  <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-[#3b82f6] inline-block"></span>{data.permits_metro?.split(',')[0]}</span>
                  <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-stone-400 inline-block"></span>US scaled</span>
                </div>
                <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">12-month permit trend · new residential units authorized</p>
              </CardContent>
            </Card>
          )}

          {/* ── HISTORICAL PERFORMANCE ── */}
          {(userPlan === 'free') && (
            <div className="relative rounded-xl overflow-hidden border border-stone-200 dark:border-[#1f2937]">
              {/* Fake blurred chart */}
              <div className="p-6 select-none pointer-events-none" style={{filter: 'blur(6px)', opacity: 0.4}}>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-semibold text-stone-900 dark:text-white">Historical Performance vs National</p>
                  <span className="text-xs text-stone-400">Indexed to 100</span>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-3"><p className="text-xs text-stone-500 mb-1">Home Value Growth</p><p className="text-xl font-bold text-emerald-600">+42.3%</p><p className="text-xs text-stone-400">vs +81.1% US avg</p></div>
                  <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-3"><p className="text-xs text-stone-500 mb-1">Rent Growth</p><p className="text-xl font-bold text-emerald-600">+28.7%</p><p className="text-xs text-stone-400">vs +42.4% US avg</p></div>
                </div>
                <div className="h-32 bg-stone-100 dark:bg-[#0d1117] rounded-lg" />
                <div className="h-32 bg-stone-100 dark:bg-[#0d1117] rounded-lg mt-4" />
              </div>
              {/* Overlay */}
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/60 dark:bg-[#111827]/70 backdrop-blur-[2px]">
                <div className="text-center px-6">
                  <div className="w-10 h-10 bg-stone-100 dark:bg-white/10 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Lock className="w-5 h-5 text-stone-500 dark:text-white" />
                  </div>
                  <p className="text-sm font-semibold text-stone-900 dark:text-white mb-1">Historical Performance Charts</p>
                  <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-4 max-w-xs">Long-term market performance vs national averages. Available on Analyst and Executive plans.</p>
                  <a href="/dashboard/billing" className="inline-flex items-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-[#2563eb] text-white rounded-lg text-sm font-medium transition-colors">Upgrade to Analyst →</a>
                </div>
              </div>
            </div>
          )}
          {historical?.value_history?.length > 0 && (userPlan === 'analyst' || userPlan === 'pro') && (
            <Card>
              <CardHeader>
                <CardTitle>
                  Historical Performance vs National
                  <span className="text-xs font-normal text-stone-400 dark:text-[#4b5563] ml-2">Indexed to 100</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-3 border border-stone-100 dark:border-[#1f2937]">
                    <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">Home Value Growth ({historical.value_history[0]?.date} → now)</p>
                    <div className="flex items-center gap-4">
                      <div>
                        <p className={`text-xl font-bold ${historical.value_total_local >= historical.value_total_us ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          +{historical.value_total_local}%
                        </p>
                        <p className="text-xs text-stone-400 dark:text-[#4b5563]">This market</p>
                      </div>
                      <div className="text-stone-300 dark:text-[#374151] text-lg">vs</div>
                      <div>
                        <p className="text-xl font-bold text-stone-500 dark:text-[#6b7280]">+{historical.value_total_us}%</p>
                        <p className="text-xs text-stone-400 dark:text-[#4b5563]">US average</p>
                      </div>
                    </div>
                  </div>
                  {historical.rent_history?.length > 0 && (
                    <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-3 border border-stone-100 dark:border-[#1f2937]">
                      <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">Rent Growth ({historical.rent_history[0]?.date} → now)</p>
                      <div className="flex items-center gap-4">
                        <div>
                          <p className={`text-xl font-bold ${historical.rent_total_local >= historical.rent_total_us ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                            +{historical.rent_total_local}%
                          </p>
                          <p className="text-xs text-stone-400 dark:text-[#4b5563]">This market</p>
                        </div>
                        <div className="text-stone-300 dark:text-[#374151] text-lg">vs</div>
                        <div>
                          <p className="text-xl font-bold text-stone-500 dark:text-[#6b7280]">+{historical.rent_total_us}%</p>
                          <p className="text-xs text-stone-400 dark:text-[#4b5563]">US average</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-2 font-medium">Home Value Index (Base 100)</p>
                <ResponsiveContainer width="100%" height={140}>
                  <LineChart data={historical.value_history} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#9ca3af' }} tickLine={false}
                      interval={Math.floor(historical.value_history.length / 5)} axisLine={false} />
                    <YAxis hide domain={['auto', 'auto']} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e5e7eb', padding: '4px 8px', background: '#fff', color: '#111' }}
                      formatter={(v: any, name: any) => [Number(v).toFixed(1), name === 'local_indexed' ? 'This Market' : 'US Average']} />
                    <Line type="monotone" dataKey="local_indexed" stroke="#3b82f6" strokeWidth={2} dot={false} name="local_indexed" />
                    <Line type="monotone" dataKey="us_indexed" stroke="#9ca3af" strokeWidth={1.5} strokeDasharray="4 2" dot={false} name="us_indexed" />
                  </LineChart>
                </ResponsiveContainer>
                {historical.rent_history?.length > 0 && (
                  <>
                    <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-2 font-medium mt-4">Rent Index (Base 100)</p>
                    <ResponsiveContainer width="100%" height={120}>
                      <LineChart data={historical.rent_history} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                        <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#9ca3af' }} tickLine={false}
                          interval={Math.floor(historical.rent_history.length / 5)} axisLine={false} />
                        <YAxis hide domain={['auto', 'auto']} />
                        <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e5e7eb', padding: '4px 8px', background: '#fff', color: '#111' }}
                          formatter={(v: any, name: any) => [Number(v).toFixed(1), name === 'local_indexed' ? 'This Market' : 'US Average']} />
                        <Line type="monotone" dataKey="local_indexed" stroke="#10b981" strokeWidth={2} dot={false} name="local_indexed" />
                        <Line type="monotone" dataKey="us_indexed" stroke="#9ca3af" strokeWidth={1.5} strokeDasharray="4 2" dot={false} name="us_indexed" />
                      </LineChart>
                    </ResponsiveContainer>
                  </>
                )}
                <div className="flex items-center gap-4 mt-2 text-xs text-stone-400 dark:text-[#4b5563]">
                  <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-[#3b82f6] inline-block"></span>This Market</span>
                  <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-stone-400 inline-block" style={{borderTop:'1.5px dashed'}}></span>US Average</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── MARKET ACTIVITY ── */}
          {data && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Days on Market */}
            <Card>
              <CardHeader><CardTitle>Days on Market</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-2xl font-bold text-stone-900 dark:text-white">
                        {data.days_on_market ? Math.round(data.days_on_market) : '—'}
                        <span className="text-sm font-normal text-stone-400 dark:text-[#6b7280] ml-1">days</span>
                      </p>
                      <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-0.5">Avg. sale DOM</p>
                    </div>
                    {data.rent_dom && (
                      <div className="text-right">
                        <p className="text-lg font-semibold text-stone-700 dark:text-[#d1d5db]">
                          {Math.round(data.rent_dom)}
                          <span className="text-sm font-normal text-stone-400 ml-1">days</span>
                        </p>
                        <p className="text-xs text-stone-400 dark:text-[#4b5563]">Avg. rental DOM</p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Active Listings */}
            <Card>
              <CardHeader><CardTitle>Active Listings</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-2xl font-bold text-stone-900 dark:text-white">
                        {data.active_listings ?? '—'}
                        <span className="text-sm font-normal text-stone-400 dark:text-[#6b7280] ml-1">for sale</span>
                      </p>
                      <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-0.5">
                        {data.new_listings ? `${data.new_listings} new this month` : 'Current inventory'}
                      </p>
                    </div>
                    {data.active_rentals && (
                      <div className="text-right">
                        <p className="text-lg font-semibold text-stone-700 dark:text-[#d1d5db]">
                          {data.active_rentals}
                          <span className="text-sm font-normal text-stone-400 ml-1">rentals</span>
                        </p>
                        <p className="text-xs text-stone-400 dark:text-[#4b5563]">Active rental listings</p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Price per Sq Ft */}
            <Card>
              <CardHeader><CardTitle>Price per Sq Ft</CardTitle></CardHeader>
              <CardContent>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-2xl font-bold text-stone-900 dark:text-white">
                      {data.price_per_sqft ? `$${Math.round(data.price_per_sqft)}` : '—'}
                      <span className="text-sm font-normal text-stone-400 dark:text-[#6b7280] ml-1">/sqft</span>
                    </p>
                    <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-0.5">Avg. sale price/sqft</p>
                  </div>
                  {data.rent_per_sqft && (
                    <div className="text-right">
                      <p className="text-lg font-semibold text-stone-700 dark:text-[#d1d5db]">
                        ${data.rent_per_sqft.toFixed(2)}
                        <span className="text-sm font-normal text-stone-400 ml-1">/sqft</span>
                      </p>
                      <p className="text-xs text-stone-400 dark:text-[#4b5563]">Avg. rent/sqft</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
          )}

          {/* ── PROPERTY TYPE BREAKDOWN ── */}
          {data && ((data.rent_by_type && data.rent_by_type.length > 0) || (data.sale_by_type && data.sale_by_type.length > 0)) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.rent_by_type && data.rent_by_type.length > 0 && (
                <Card>
                  <CardHeader><CardTitle>Rental Market by Property Type</CardTitle></CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto -mx-6 px-6">
                    <div className="min-w-[380px]">
                      <div className="grid grid-cols-4 gap-2 text-xs text-stone-400 dark:text-[#4b5563] pb-2 border-b border-stone-100 dark:border-[#1f2937] mb-1">
                        <span>Type</span>
                        <span className="text-right">Median Rent</span>
                        <span className="text-right">Avg DOM</span>
                        <span className="text-right">Listings</span>
                      </div>
                      {data.rent_by_type.map((t) => (
                        <div key={t.type} className="grid grid-cols-4 gap-2 text-sm py-2 border-b border-stone-50 dark:border-[#1f2937] last:border-0">
                          <span className="text-stone-600 dark:text-[#9ca3af] font-medium">{t.type}</span>
                          <span className="text-right font-semibold text-stone-900 dark:text-white">${t.median?.toLocaleString()}</span>
                          <span className="text-right text-stone-500 dark:text-[#6b7280]">{t.dom}d</span>
                          <span className="text-right text-stone-500 dark:text-[#6b7280]">{t.listings}</span>
                        </div>
                      ))}
                    </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              {data.sale_by_type && data.sale_by_type.length > 0 && (
                <Card>
                  <CardHeader><CardTitle>Sale Market by Property Type</CardTitle></CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto -mx-6 px-6">
                    <div className="min-w-[380px]">
                      <div className="grid grid-cols-4 gap-2 text-xs text-stone-400 dark:text-[#4b5563] pb-2 border-b border-stone-100 dark:border-[#1f2937] mb-1">
                        <span>Type</span>
                        <span className="text-right">Median Price</span>
                        <span className="text-right">Avg DOM</span>
                        <span className="text-right">Listings</span>
                      </div>
                      {data.sale_by_type.map((t) => (
                        <div key={t.type} className="grid grid-cols-4 gap-2 text-sm py-2 border-b border-stone-50 dark:border-[#1f2937] last:border-0">
                          <span className="text-stone-600 dark:text-[#9ca3af] font-medium">{t.type}</span>
                          <span className="text-right font-semibold text-stone-900 dark:text-white">${t.median?.toLocaleString()}</span>
                          <span className="text-right text-stone-500 dark:text-[#6b7280]">{t.dom}d</span>
                          <span className="text-right text-stone-500 dark:text-[#6b7280]">{t.listings}</span>
                        </div>
                      ))}
                    </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

            <div className="mt-4">

              {national && data ? (
                <Card>
                  <CardHeader><CardTitle>vs National Averages</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {[
                        {
                          label: 'Home Value',
                          local: data.zhvi_value ? formatCurrency(data.zhvi_value) : '—',
                          national: formatCurrency(national.median_home_value),
                          diff: data.zhvi_value ? ((data.zhvi_value / national.median_home_value - 1) * 100).toFixed(1) : null,
                          localTrend: data.zhvi_value_yoy_pct,
                          nationalTrend: national.value_yoy,
                        },
                        {
                          label: 'Market Rent',
                          local: data.zori_rent ? formatCurrency(data.zori_rent) + '/mo' : '—',
                          national: formatCurrency(national.median_rent) + '/mo',
                          diff: data.zori_rent ? ((data.zori_rent / national.median_rent - 1) * 100).toFixed(1) : null,
                          localTrend: data.zori_rent_yoy_pct,
                          nationalTrend: national.rent_yoy,
                        },
                        {
                          label: 'Vacancy Rate',
                          local: data.vacancy_rate ? formatPct(data.vacancy_rate) : '—',
                          national: formatPct(national.vacancy_rate),
                          diff: data.vacancy_rate ? (data.vacancy_rate - national.vacancy_rate).toFixed(1) : null,
                          diffUnit: 'pp',
                          lowerIsBetter: true,
                        },
                        {
                          label: 'Unemployment',
                          local: data.unemployment_rate ? data.unemployment_rate + '%' : '—',
                          national: national.unemployment_rate + '%',
                          diff: data.unemployment_rate ? (data.unemployment_rate - national.unemployment_rate).toFixed(1) : null,
                          diffUnit: 'pp',
                          lowerIsBetter: true,
                        },
                        {
                          label: 'Walk Score',
                          local: data.walk_score ? String(data.walk_score) : '—',
                          national: String(national.avg_walk_score),
                          diff: data.walk_score ? (data.walk_score - national.avg_walk_score).toFixed(0) : null,
                          diffUnit: 'pts',
                          lowerIsBetter: false,
                        },
                        {
                          label: 'Gross Yield',
                          local: data.gross_yield ? data.gross_yield + '%' : '—',
                          national: '5.1%',
                          diff: data.gross_yield ? (data.gross_yield - 5.1).toFixed(2) : null,
                          diffUnit: 'pp',
                          lowerIsBetter: false,
                        },
                      ].map(({ label, local, national: nat, diff, diffUnit, lowerIsBetter, localTrend, nationalTrend }) => {
                        const diffNum = diff ? parseFloat(diff) : 0
                        const isGood = lowerIsBetter !== undefined
                          ? (lowerIsBetter ? diffNum < 0 : diffNum > 0)
                          : null
                        return (
                          <div key={label} className="grid grid-cols-4 gap-2 py-2 border-b border-stone-100 dark:border-[#1f2937] last:border-0 items-center">
                            <span className="text-xs text-stone-500 dark:text-[#6b7280]">{label}</span>
                            <div className="text-right">
                              <span className="text-sm font-semibold text-stone-900 dark:text-white">{local}</span>
                              {localTrend !== undefined && <span className={`block text-xs ${localTrend >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{localTrend > 0 ? '+' : ''}{localTrend}% YoY</span>}
                            </div>
                            <div className="text-right">
                              <span className="text-xs text-stone-400 dark:text-[#4b5563]">{nat}</span>
                              {nationalTrend !== undefined && <span className={`block text-xs ${nationalTrend >= 0 ? 'text-emerald-500' : 'text-red-400'}`}>{nationalTrend > 0 ? '+' : ''}{nationalTrend}% YoY</span>}
                            </div>
                            <div className="text-right">
                              {diff && (
                                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isGood === true ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : isGood === false ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400' : 'bg-stone-100 dark:bg-[#1f2937] text-stone-500 dark:text-[#6b7280]'}`}>
                                  {diffNum > 0 ? '+' : ''}{diff}{diffUnit ?? '%'}
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    <div className="grid grid-cols-4 gap-2 mt-2 pt-1">
                      <span className="text-xs text-stone-400 dark:text-[#4b5563]"></span>
                      <span className="text-xs text-stone-400 dark:text-[#4b5563] text-right">This Market</span>
                      <span className="text-xs text-stone-400 dark:text-[#4b5563] text-right">US Average</span>
                      <span className="text-xs text-stone-400 dark:text-[#4b5563] text-right">Difference</span>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <PlaceholderCard title="National Benchmarks" description="Loading national averages..." badge="" />
              )}
            </div>

          {/* ── AI ANALYSIS ── */}
          {(data.ai_narrative || data.ai_verdict) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  Investment Analysis
                  <span className="text-xs font-normal text-stone-400 dark:text-[#4b5563]">{new Date().toLocaleDateString('en-US', {month:'short', year:'numeric'})}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">

                {/* Executive Verdict */}
                {data.ai_verdict && (
                  <div className={`p-4 rounded-lg border-l-4 ${data.ai_sentiment === 'bullish' ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/5' : data.ai_sentiment === 'bearish' ? 'border-red-500 bg-red-50 dark:bg-red-500/5' : 'border-amber-500 bg-amber-50 dark:bg-amber-500/5'}`}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-1">Executive Verdict</p>
                    <p className="text-stone-800 dark:text-white font-medium leading-relaxed">{data.ai_verdict}</p>
                  </div>
                )}

                {/* Market Overview */}
                {data.ai_market_overview && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-1.5">Market Overview</p>
                    <p className="text-stone-700 dark:text-[#d1d5db] leading-relaxed text-sm">{data.ai_market_overview}</p>
                  </div>
                )}

                {/* Demand Analysis */}
                {data.ai_demand_analysis && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-1.5">Demand Analysis</p>
                    <p className="text-stone-700 dark:text-[#d1d5db] leading-relaxed text-sm">{data.ai_demand_analysis}</p>
                  </div>
                )}

                {/* Supply Risk */}
                {data.ai_supply_risk && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-1.5">Supply Risk</p>
                    <p className="text-stone-700 dark:text-[#d1d5db] leading-relaxed text-sm">{data.ai_supply_risk}</p>
                  </div>
                )}

                {/* Economic Context */}
                {data.ai_economic_context && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-1.5">Economic Context</p>
                    <p className="text-stone-700 dark:text-[#d1d5db] leading-relaxed text-sm">{data.ai_economic_context}</p>
                  </div>
                )}

                {/* Investment Outlook */}
                {data.ai_investment_outlook && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-1.5">12-24 Month Outlook</p>
                    <p className="text-stone-700 dark:text-[#d1d5db] leading-relaxed text-sm">{data.ai_investment_outlook}</p>
                  </div>
                )}

                {/* Fallback to narrative if new fields not available */}
                {!data.ai_verdict && data.ai_narrative && (
                  <p className="text-stone-700 dark:text-[#d1d5db] leading-relaxed">{data.ai_narrative}</p>
                )}

                {/* Key Signals */}
                {data.ai_key_signals && (
                  <div className="pt-2 border-t border-stone-100 dark:border-[#1f2937]">
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-2">Key Signals</p>
                    <ul className="space-y-1.5">
                      {data.ai_key_signals.map((signal, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-stone-600 dark:text-[#9ca3af]">
                          <span className="text-[#3b82f6] mt-0.5 shrink-0">→</span>{signal}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {data.cached_at && (
            <p className="text-xs text-stone-400 dark:text-[#4b5563] text-right">
              Data as of {new Date(data.cached_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
