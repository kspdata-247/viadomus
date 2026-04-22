'use client'

export const dynamic = 'force-dynamic'
import { useState, useEffect } from 'react'
import { TrendingUp, TrendingDown, Minus, Home, DollarSign, Building2, Briefcase, BarChart2, Globe } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts'
import { formatCurrency, formatPct } from '@/lib/utils'

function TrendBadge({ pct }: { pct: number }) {
  if (pct > 0) return <span className="flex items-center gap-0.5 text-xs font-medium text-emerald-600"><TrendingUp className="w-3 h-3" />+{pct}%</span>
  if (pct < 0) return <span className="flex items-center gap-0.5 text-xs font-medium text-red-500"><TrendingDown className="w-3 h-3" />{pct}%</span>
  return <span className="flex items-center gap-0.5 text-xs text-stone-400"><Minus className="w-3 h-3" />0%</span>
}

function MiniChart({ data, color }: { data: number[], color: string }) {
  const chartData = data.map((v, i) => ({ v }))
  return (
    <ResponsiveContainer width="100%" height={48}>
      <LineChart data={chartData} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
        <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export default function NationalOverviewPage() {
  const [national, setNational] = useState<any>(null)
  const [topMetros, setTopMetros] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [mortgageHistory, setMortgageHistory] = useState<any[]>([])
  const [permitHistory, setPermitHistory] = useState<any[]>([])

  useEffect(() => {
    Promise.all([
      fetch('/api/national').then(r => r.json()),
      fetch('/api/national/metros').then(r => r.json()),
      fetch('/api/national/trends').then(r => r.json()),
    ]).then(([nat, metros, trends]) => {
      setNational(nat)
      setTopMetros(metros.metros || [])
      setMortgageHistory(trends.mortgage_history || [])
      setPermitHistory(trends.permit_history || [])
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-stone-200 dark:bg-[#1f2937] rounded w-64" />
          <div className="grid grid-cols-4 gap-4">{[...Array(4)].map((_,i) => <div key={i} className="h-28 bg-stone-200 dark:bg-[#1f2937] rounded-xl" />)}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Globe className="w-5 h-5 text-[#3b82f6]" />
            <h1 className="text-2xl font-bold text-stone-900 dark:text-white">US Real Estate Market</h1>
          </div>
          <p className="text-stone-500 dark:text-[#6b7280] text-sm">National benchmarks · Updated monthly</p>
        </div>
        {national?.fetched_at && (
          <span className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">
            Data as of {new Date(national.fetched_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
        )}
      </div>

      {/* ── HERO KPIs ── */}
      {national && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Median Home Value', value: formatCurrency(national.median_home_value), trend: national.value_yoy, icon: Home, color: '#3b82f6', sub: 'National average' },
            { label: 'Median Market Rent', value: formatCurrency(national.median_rent) + '/mo', trend: national.rent_yoy, icon: DollarSign, color: '#10b981', sub: 'National average' },
            { label: 'Vacancy Rate', value: national.vacancy_rate + '%', trend: null, icon: Building2, color: '#f59e0b', sub: 'Rental vacancy rate' },
            { label: 'Unemployment', value: national.unemployment_rate + '%', trend: null, icon: Briefcase, color: '#8b5cf6', sub: 'BLS · latest month' },
          ].map(({ label, value, trend, icon: Icon, color, sub }) => (
            <Card key={label}>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between mb-1">
                  <p className="text-xs text-stone-500 dark:text-[#6b7280]">{label}</p>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: color + '15' }}>
                    <Icon className="w-3.5 h-3.5" style={{ color }} />
                  </div>
                </div>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">{value}</p>
                <div className="flex items-center justify-between mt-1">
                  {trend !== null && trend !== undefined ? <TrendBadge pct={trend} /> : <span />}
                  <p className="text-xs text-stone-400 dark:text-[#4b5563]">{sub}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── MORTGAGE + PERMITS TREND ── */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>30yr Mortgage Rate <span className="text-xs font-normal text-stone-400 ml-2">12 months</span></CardTitle></CardHeader>
          <CardContent>
            {mortgageHistory.length > 0 ? (
              <>
                <div className="flex items-start justify-between mb-3 flex-wrap gap-2">
                  <div>
                    <p className="text-2xl font-bold text-stone-900 dark:text-white">{mortgageHistory[mortgageHistory.length-1]?.value}%</p>
                    <p className="text-xs text-stone-400 dark:text-[#4b5563]">current rate</p>
                  </div>
                  <div className={`text-xs px-2 py-1 rounded-full font-medium ${
                    mortgageHistory[mortgageHistory.length-1]?.value > mortgageHistory[0]?.value
                      ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400'
                      : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {mortgageHistory[mortgageHistory.length-1]?.value > mortgageHistory[0]?.value ? '↑ Rising' : '↓ Falling'}
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={100}>
                  <LineChart data={mortgageHistory} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#9ca3af' }} tickLine={false} interval={2} axisLine={false} />
                    <YAxis hide domain={['auto', 'auto']} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e5e7eb', padding: '4px 8px', background: '#fff', color: '#111' }}
                      formatter={(v: any) => [v + '%', '30yr Rate']} />
                    <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </>
            ) : <p className="text-sm text-stone-400">Loading...</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>National Building Permits <span className="text-xs font-normal text-stone-400 ml-2">12 months</span></CardTitle></CardHeader>
          <CardContent>
            {permitHistory.length > 0 ? (
              <>
                <div className="flex items-start justify-between mb-3 flex-wrap gap-2">
                  <div>
                    <p className="text-2xl font-bold text-stone-900 dark:text-white">{Math.round(permitHistory[permitHistory.length-1]?.value * 1000).toLocaleString()}</p>
                    <p className="text-xs text-stone-400 dark:text-[#4b5563]">units authorized / month</p>
                  </div>
                  <div className={`text-xs px-2 py-1 rounded-full font-medium ${
                    permitHistory[permitHistory.length-1]?.value > permitHistory[0]?.value
                      ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400'
                      : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {permitHistory[permitHistory.length-1]?.value > permitHistory[0]?.value ? '↑ Supply rising' : '↓ Supply easing'}
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={100}>
                  <LineChart data={permitHistory} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#9ca3af' }} tickLine={false} interval={2} axisLine={false} />
                    <YAxis hide domain={['auto', 'auto']} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e5e7eb', padding: '4px 8px', background: '#fff', color: '#111' }}
                      formatter={(v: any) => [(v*1000).toLocaleString(), 'Permits']} />
                    <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </>
            ) : <p className="text-sm text-stone-400">Loading...</p>}
          </CardContent>
        </Card>
      </div>

      {/* ── TOP METROS BY YIELD ── */}
      {topMetros.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Top Markets by Gross Yield
              <span className="text-xs font-normal text-stone-400 dark:text-[#4b5563] ml-2">ranked by annual rent / value</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto -mx-6 px-6">
              <div className="space-y-0 min-w-[640px]">
                <div className="grid grid-cols-6 gap-3 pb-2 border-b border-stone-100 dark:border-[#1f2937]">
                <span className="text-xs text-stone-400 col-span-2">Market</span>
                <span className="text-xs text-stone-400 text-right">Home Value</span>
                <span className="text-xs text-stone-400 text-right">Rent/mo</span>
                <span className="text-xs text-stone-400 text-right">YoY</span>
                <span className="text-xs text-stone-400 text-right">Gross Yield</span>
              </div>
              {topMetros.map((m: any, i: number) => (
                <div key={m.zip} className="grid grid-cols-6 gap-3 py-2.5 border-b border-stone-50 dark:border-[#0d1117] last:border-0 hover:bg-stone-50 dark:hover:bg-[#0d1117] rounded transition-colors">
                  <div className="col-span-2 flex items-center gap-2">
                    <span className="text-xs text-stone-400 dark:text-[#4b5563] w-4">{i+1}</span>
                    <div>
                      <p className="text-sm font-medium text-stone-900 dark:text-white">{m.city}</p>
                      <p className="text-xs text-stone-400 dark:text-[#4b5563]">{m.state} · {m.zip}</p>
                    </div>
                  </div>
                  <span className="text-sm text-stone-700 dark:text-[#d1d5db] text-right self-center">{formatCurrency(m.zhvi_value)}</span>
                  <span className="text-sm text-stone-700 dark:text-[#d1d5db] text-right self-center">{formatCurrency(m.zori_rent)}</span>
                  <span className={`text-sm text-right self-center font-medium ${(m.zhvi_value_yoy_pct ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                    {(m.zhvi_value_yoy_pct ?? 0) > 0 ? '+' : ''}{m.zhvi_value_yoy_pct ?? '—'}%
                  </span>
                  <div className="text-right self-center">
                    <span className="text-sm font-bold text-[#3b82f6]">{m.gross_yield}%</span>
                  </div>
                </div>
              ))}
              </div>
            </div>
            <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-3">Showing top 20 zip codes by gross yield across all tracked US markets · Click any zip in Market Reports to analyse</p>
          </CardContent>
        </Card>
      )}

      {/* ── NATIONAL CONTEXT ── */}
      {national && (
        <Card>
          <CardHeader><CardTitle>Market Context</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280]">Pricing</p>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">Median Home Value</span>
                    <span className="text-xs font-medium text-stone-900 dark:text-white">{formatCurrency(national.median_home_value)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">Value YoY</span>
                    <span className={`text-xs font-medium ${national.value_yoy >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{national.value_yoy > 0 ? '+' : ''}{national.value_yoy}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">Median Rent</span>
                    <span className="text-xs font-medium text-stone-900 dark:text-white">{formatCurrency(national.median_rent)}/mo</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">Rent YoY</span>
                    <span className={`text-xs font-medium ${national.rent_yoy >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{national.rent_yoy > 0 ? '+' : ''}{national.rent_yoy}%</span>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280]">Market Health</p>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">Vacancy Rate</span>
                    <span className="text-xs font-medium text-stone-900 dark:text-white">{national.vacancy_rate}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">Unemployment</span>
                    <span className="text-xs font-medium text-stone-900 dark:text-white">{national.unemployment_rate}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">Avg Walk Score</span>
                    <span className="text-xs font-medium text-stone-900 dark:text-white">{national.avg_walk_score}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">Rent/Income</span>
                    <span className="text-xs font-medium text-stone-900 dark:text-white">{national.rent_to_income_pct}%</span>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280]">Investment</p>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">Avg Gross Yield</span>
                    <span className="text-xs font-medium text-stone-900 dark:text-white">5.1%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">30yr Mortgage</span>
                    <span className="text-xs font-medium text-stone-900 dark:text-white">{national.mortgage_rate ?? '6.37'}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-stone-500 dark:text-[#6b7280]">Sources</span>
                    
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

    </div>
  )
}
