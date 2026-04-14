'use client'
import { useState } from 'react'
import { Search, TrendingUp, TrendingDown, Minus, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatPct, scoreBg } from '@/lib/utils'
import { ZipMarketSnapshot } from '@/types'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts'

function TrendBadge({ pct }: { pct: number }) {
  if (pct > 0) return (
    <span className="flex items-center gap-0.5 text-xs font-medium text-emerald-600">
      <TrendingUp className="w-3 h-3" />+{pct}%
    </span>
  )
  if (pct < 0) return (
    <span className="flex items-center gap-0.5 text-xs font-medium text-red-500">
      <TrendingDown className="w-3 h-3" />{pct}%
    </span>
  )
  return <span className="flex items-center gap-0.5 text-xs text-stone-500 dark:text-[#4b5563]"><Minus className="w-3 h-3" />0%</span>
}

function HistoryChart({ values, labels, color }: { values: number[], labels: string[], color: string }) {
  const data = values.map((v, i) => ({ label: labels[i] || '', value: v }))
  return (
    <ResponsiveContainer width="100%" height={120}>
      <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
        <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#a8a29e' }} tickLine={false}
          interval={Math.floor(data.length / 4)} axisLine={false} />
        <YAxis hide domain={['auto', 'auto']} />
        <Tooltip
          contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e5e7eb', padding: '4px 8px', background: 'var(--tooltip-bg, #fff)', color: 'var(--tooltip-color, #111)' }}
          formatter={(v: any) => [Number(v) >= 1000 ? '$' + Number(v).toLocaleString() : Number(v).toFixed(1) + '%', '']}
          labelStyle={{ color: '#78716c', fontSize: 10 }}
        />
        <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2}
          dot={false} activeDot={{ r: 3, fill: color }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

function SignalDot({ status }: { status: 'good' | 'warn' | 'bad' | 'neutral' }) {
  const colors = { good: 'bg-emerald-400', warn: 'bg-amber-400', bad: 'bg-red-400', neutral: 'bg-[#374151]' }
  return <span className={`inline-block w-2.5 h-2.5 rounded-full ${colors[status]}`} />
}

function AffordabilityGauge({ rentPct }: { rentPct: number }) {
  const capped = Math.min(Math.max(rentPct, 0), 50)
  const angle = (capped / 50) * 180 - 90
  const r = 60
  const cx = 80, cy = 70
  const toRad = (d: number) => (d * Math.PI) / 180
  const nx = cx + r * Math.cos(toRad(angle - 90))
  const ny = cy + r * Math.sin(toRad(angle - 90))
  const status = rentPct < 25 ? 'Affordable' : rentPct < 35 ? 'Moderate' : 'Stressed'
  const statusColor = rentPct < 25 ? '#10b981' : rentPct < 35 ? '#f59e0b' : '#ef4444'
  return (
    <div className="flex flex-col items-center">
      <svg width={160} height={90} viewBox="0 0 160 90">
        <path d="M 20 70 A 60 60 0 0 1 140 70" fill="none" stroke="#fee2e2" strokeWidth="12" strokeLinecap="round" />
        <path d="M 20 70 A 60 60 0 0 1 80 10" fill="none" stroke="#fef3c7" strokeWidth="12" strokeLinecap="round" />
        <path d="M 80 10 A 60 60 0 0 1 140 70" fill="none" stroke="#d1fae5" strokeWidth="12" strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="4" fill="#1c1917" />
      </svg>
      <div className="text-center -mt-2">
        <p className="text-2xl font-bold" style={{ color: statusColor }}>{rentPct.toFixed(0)}%</p>
        <p className="text-xs text-[#6b7280]">of income on rent · {status}</p>
      </div>
    </div>
  )
}

function PlaceholderCard({ title, description, badge }: { title: string, description: string, badge: string }) {
  return (
    <Card className="border-dashed border-stone-200 dark:border-[#374151] bg-stone-50 dark:bg-[#0d1117]/50">
      <CardContent className="pt-4 flex flex-col items-center justify-center py-8 text-center">
        <Lock className="w-6 h-6 text-[#374151] mb-2" />
        <p className="text-sm font-medium text-[#6b7280] mb-1">{title}</p>
        <p className="text-xs text-[#4b5563] mb-2">{description}</p>
        <span className="text-xs bg-stone-200 text-[#6b7280] px-2 py-0.5 rounded-full">{badge}</span>
      </CardContent>
    </Card>
  )
}

export default function MarketPage() {
  const [zip, setZip] = useState('')
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<ZipMarketSnapshot | null>(null)
  const [error, setError] = useState('')

  async function handleSearch() {
    if (!/^\d{5}$/.test(zip)) { setError('Enter a valid 5-digit zip code'); return }
    setError(''); setLoading(true); setData(null)
    try {
      const res = await fetch(`/api/market?zip=${zip}&ai=true`)
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to load market data'); return }
      setData(json)
    } catch { setError('Network error. Please try again.') }
    finally { setLoading(false) }
  }

  const rentPct = data?.median_rent && data?.median_household_income
    ? (data.median_rent * 12 / data.median_household_income) * 100 : null

  const getVacancyStatus = (v?: number) => !v ? 'neutral' : v < 6 ? 'good' : v < 10 ? 'warn' : 'bad'
  const getRentTrendStatus = (v?: number) => v === undefined ? 'neutral' : v > 2 ? 'good' : v > 0 ? 'warn' : 'bad'
  const getValueTrendStatus = (v?: number) => v === undefined ? 'neutral' : v > 2 ? 'good' : v > 0 ? 'warn' : 'bad'
  const getAffordStatus = (v?: number) => !v ? 'neutral' : v < 25 ? 'good' : v < 35 ? 'warn' : 'bad'
  const getMortgageStatus = (v?: number) => !v ? 'neutral' : v < 6 ? 'good' : v < 7 ? 'warn' : 'bad'
  const getRenterStatus = (v?: number) => !v ? 'neutral' : v > 60 ? 'good' : v > 40 ? 'warn' : 'bad'

  const donutData = data?.renter_pct ? [
    { name: 'Renters', value: data.renter_pct },
    { name: 'Owners', value: 100 - data.renter_pct },
  ] : []

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 style={{color: "inherit"}} className="text-2xl font-bold mb-1">Market Reports</h1>
        <p className="text-stone-500 dark:text-[#6b7280] text-sm">Instant market analysis for any US zip code</p>
      </div>

      <div className="flex gap-3 mb-8">
        <Input
          placeholder="Enter zip code (e.g. 43215)"
          value={zip}
          onChange={e => setZip(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          error={error}
          className="max-w-xs"
        />
        <Button onClick={handleSearch} loading={loading}>
          <Search className="w-4 h-4" />
          Analyse
        </Button>
      </div>

      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-24 rounded-xl" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      )}

      {data && !loading && (
        <div className="space-y-4">

          {/* Hero */}
          <div className="bg-white dark:bg-[#111827] rounded-xl border border-stone-200 dark:border-[#1f2937] shadow-sm p-6 flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-2xl font-bold text-stone-900 dark:text-white">Zip {data.zip}</h2>
                {data.ai_sentiment && <Badge variant={data.ai_sentiment}>{data.ai_sentiment.charAt(0).toUpperCase() + data.ai_sentiment.slice(1)}</Badge>}
              </div>
              {data.ai_headline && <p className="text-stone-500 dark:text-[#6b7280] text-sm max-w-xl">{data.ai_headline}</p>}
              <div className="flex items-center gap-4 mt-3 text-xs text-stone-500 dark:text-[#4b5563]">
                {data.mortgage_rate && <span>30yr fixed: <strong className="text-stone-700 font-semibold dark:text-[#9ca3af]">{data.mortgage_rate}%</strong></span>}
                {data.median_household_income && <span>Median income: <strong className="text-stone-700 font-semibold dark:text-[#9ca3af]">{formatCurrency(data.median_household_income)}</strong></span>}
              </div>
            </div>
            {data.investment_score !== undefined && (
              <div className={`text-center px-5 py-3 rounded-xl ${scoreBg(data.investment_score)}`}>
                <div className="text-3xl font-bold">{data.investment_score}</div>
                <div className="text-xs font-medium opacity-75">/ 100</div>
                <div className="text-xs font-medium opacity-75 mt-0.5">Score</div>
              </div>
            )}
          </div>

          {/* Market Signals Grid */}
          <Card>
            <CardHeader><CardTitle>Market Signals</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  { label: 'Vacancy Rate', value: data.vacancy_rate ? formatPct(data.vacancy_rate) : '—', sub: 'healthy < 6%', status: getVacancyStatus(data.vacancy_rate) },
                  { label: 'Rent Trend', value: data.zori_rent_yoy_pct !== undefined ? (data.zori_rent_yoy_pct > 0 ? '+' : '') + data.zori_rent_yoy_pct + '%' : '—', sub: 'year over year', status: getRentTrendStatus(data.zori_rent_yoy_pct) },
                  { label: 'Value Trend', value: data.zhvi_value_yoy_pct !== undefined ? (data.zhvi_value_yoy_pct > 0 ? '+' : '') + data.zhvi_value_yoy_pct + '%' : '—', sub: 'year over year', status: getValueTrendStatus(data.zhvi_value_yoy_pct) },
                  { label: 'Affordability', value: rentPct ? rentPct.toFixed(0) + '% of income' : '—', sub: 'healthy < 25%', status: getAffordStatus(rentPct ?? undefined) },
                  { label: 'Mortgage Rate', value: data.mortgage_rate ? formatPct(data.mortgage_rate) : '—', sub: '30yr fixed national', status: getMortgageStatus(data.mortgage_rate) },
                  { label: 'Renter Market', value: data.renter_pct ? formatPct(data.renter_pct) : '—', sub: 'renter occupied', status: getRenterStatus(data.renter_pct) },
                ].map(({ label, value, sub, status }) => (
                  <div key={label} className="flex items-start gap-3 p-3 bg-stone-50 dark:bg-[#0d1117] rounded-lg border border-stone-100 dark:border-[#1f2937]">
                    <SignalDot status={status as any} />
                    <div>
                      <p className="text-xs text-[#6b7280]">{label}</p>
                      <p className="text-sm font-bold text-stone-900 dark:text-white">{value}</p>
                      <p className="text-xs text-stone-500 dark:text-[#4b5563]">{sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* History Charts */}
          <div className="grid grid-cols-2 gap-4">
            {data.zhvi_value && data.zhvi_spark && data.zhvi_labels && (
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <p className="text-xs text-[#6b7280]">Median Home Value</p>
                      <p className="text-2xl font-bold text-stone-900 dark:text-white">{formatCurrency(data.zhvi_value)}</p>
                    </div>
                    {data.zhvi_value_yoy_pct !== undefined && <TrendBadge pct={data.zhvi_value_yoy_pct} />}
                  </div>
                  <HistoryChart values={data.zhvi_spark} labels={data.zhvi_labels}
                    color={(data.zhvi_value_yoy_pct ?? 0) >= 0 ? '#10b981' : '#ef4444'} />
                  <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">24-month history · Zillow ZHVI</p>
                </CardContent>
              </Card>
            )}
            {data.zori_rent && data.zori_spark && data.zori_labels && (
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <p className="text-xs text-[#6b7280]">Median Market Rent</p>
                      <p className="text-2xl font-bold text-stone-900 dark:text-white">{formatCurrency(data.zori_rent)}/mo</p>
                    </div>
                    {data.zori_rent_yoy_pct !== undefined && <TrendBadge pct={data.zori_rent_yoy_pct} />}
                  </div>
                  <HistoryChart values={data.zori_spark} labels={data.zori_labels}
                    color={(data.zori_rent_yoy_pct ?? 0) >= 0 ? '#10b981' : '#ef4444'} />
                  <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">24-month history · Zillow ZORI</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Renter/Owner + Affordability */}
          <div className="grid grid-cols-2 gap-4">
            {donutData.length > 0 && (
              <Card>
                <CardHeader><CardTitle>Renter vs Owner Split</CardTitle></CardHeader>
                <CardContent className="flex items-center gap-4">
                  <PieChart width={120} height={120}>
                    <Pie data={donutData} cx={55} cy={55} innerRadius={35} outerRadius={55}
                      dataKey="value" strokeWidth={0}>
                      <Cell fill="#c2622a" />
                      <Cell fill="#e7e5e4" />
                    </Pie>
                  </PieChart>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-[#c2622a] inline-block" />
                      <span className="text-sm text-stone-700 dark:text-[#d1d5db]">Renters <strong>{data.renter_pct?.toFixed(0)}%</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-stone-200 inline-block" />
                      <span className="text-sm text-stone-700 dark:text-[#d1d5db]">Owners <strong>{(100 - (data.renter_pct ?? 0)).toFixed(0)}%</strong></span>
                    </div>
                    <p className="text-xs text-stone-400 dark:text-[#4b5563] pt-1">Census ACS 2022</p>
                  </div>
                </CardContent>
              </Card>
            )}
            {rentPct && (
              <Card>
                <CardHeader><CardTitle>Rent Affordability</CardTitle></CardHeader>
                <CardContent>
                  <AffordabilityGauge rentPct={rentPct} />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Placeholders for RentCast data */}
          <div>
            <p className="text-xs font-medium text-stone-400 dark:text-[#4b5563] uppercase tracking-wide mb-3">Coming with RentCast data</p>
            <div className="grid grid-cols-3 gap-4">
              <PlaceholderCard
                title="Price per Sq Ft"
                description="Median $/sqft by property type and bedroom count"
                badge="RentCast"
              />
              <PlaceholderCard
                title="Days on Market"
                description="Average DOM, list-to-sale ratio, price drop frequency"
                badge="RentCast"
              />
              <PlaceholderCard
                title="Active Listings"
                description="Current inventory, new listings this month, absorption rate"
                badge="RentCast"
              />
            </div>
          </div>

          {/* Building Permits placeholder */}
          <div className="grid grid-cols-2 gap-4">
            <PlaceholderCard
              title="Building Permits"
              description="Monthly permit activity — new construction supply pipeline"
              badge="FRED / Census"
            />
            <PlaceholderCard
              title="Market Comparison"
              description="Compare this zip against similar markets by score, rent, and value"
              badge="Coming soon"
            />
          </div>

          {/* AI Narrative */}
          {data.ai_narrative && (
            <Card>
              <CardHeader><CardTitle>Market Analysis</CardTitle></CardHeader>
              <CardContent>
                <p className="text-stone-700 dark:text-[#d1d5db] leading-relaxed mb-4">{data.ai_narrative}</p>
                {data.ai_key_signals && (
                  <ul className="space-y-1.5">
                    {data.ai_key_signals.map((signal, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-stone-600 dark:text-[#9ca3af]">
                        <span className="text-[#3b82f6] mt-0.5">→</span>
                        {signal}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          {data.cached_at && (
            <p className="text-xs text-stone-400 dark:text-[#4b5563] text-right">
              Data cached {new Date(data.cached_at).toLocaleDateString()}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
