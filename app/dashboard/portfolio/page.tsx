'use client'

export const dynamic = 'force-dynamic'
import { useState, useEffect } from 'react'
import { Briefcase, Trash2, TrendingUp, TrendingDown, Plus, ArrowUpDown } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import Link from 'next/link'

type SortKey = 'city' | 'zhvi_value' | 'zori_rent' | 'gross_yield' | 'zhvi_value_yoy_pct' | 'vacancy_rate' | 'walk_score'

export default function PortfolioPage() {
  const [markets, setMarkets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [sortKey, setSortKey] = useState<SortKey>('gross_yield')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [removing, setRemoving] = useState<string | null>(null)
  const [insight, setInsight] = useState<any>(null)
  const [insightLoading, setInsightLoading] = useState(false)

  useEffect(() => { loadPortfolio() }, [])
  useEffect(() => { if (markets.length >= 2) { fetchInsight(markets) } else { setInsight(null) } }, [markets])

  async function fetchInsight(mks: any[]) {
    setInsightLoading(true)
    try {
      const res = await fetch('/api/portfolio/insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markets: mks }),
      })
      const json = await res.json()
      setInsight(json)
    } catch {} finally { setInsightLoading(false) }
  }

  async function loadPortfolio() {
    setLoading(true)
    try {
      const res = await fetch('/api/portfolio')
      const json = await res.json()
      setMarkets(json.markets || [])
    } catch {} finally { setLoading(false) }
  }

  async function removeMarket(zip: string) {
    setRemoving(zip)
    try {
      await fetch('/api/portfolio', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zip }),
      })
      setMarkets(m => m.filter(x => x.zip !== zip))
    } catch {} finally { setRemoving(null) }
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const sorted = [...markets].sort((a, b) => {
    const av = a.market?.[sortKey] ?? a[sortKey] ?? 0
    const bv = b.market?.[sortKey] ?? b[sortKey] ?? 0
    if (sortKey === 'city') return sortDir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av))
    return sortDir === 'asc' ? av - bv : bv - av
  })

  // Portfolio stats
  const withData = markets.filter(m => m.market)
  const avgYield = withData.length ? (withData.reduce((s, m) => s + (m.market.gross_yield ?? 0), 0) / withData.length).toFixed(2) : '—'
  const avgValue = withData.length ? Math.round(withData.reduce((s, m) => s + (m.market.zhvi_value ?? 0), 0) / withData.length) : 0
  const bullish = withData.filter(m => m.market.ai_sentiment === 'bullish').length
  const bearish = withData.filter(m => m.market.ai_sentiment === 'bearish').length
  const neutral = withData.filter(m => m.market.ai_sentiment === 'neutral').length

  function SortHeader({ label, k }: { label: string, k: SortKey }) {
    return (
      <button onClick={() => toggleSort(k)} className="flex items-center gap-1 text-xs text-stone-400 dark:text-[#4b5563] hover:text-stone-700 dark:hover:text-white transition-colors">
        {label}
        <ArrowUpDown className={`w-3 h-3 ${sortKey === k ? 'text-[#3b82f6]' : ''}`} />
      </button>
    )
  }

  if (loading) return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-stone-200 dark:bg-[#1f2937] rounded w-48" />
        <div className="h-48 bg-stone-200 dark:bg-[#1f2937] rounded-xl" />
      </div>
    </div>
  )

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Briefcase className="w-5 h-5 text-[#3b82f6]" />
            <h1 className="text-2xl font-bold text-stone-900 dark:text-white">My Portfolio</h1>
          </div>
          <p className="text-stone-500 dark:text-[#6b7280] text-sm">Track and compare your saved markets side by side</p>
        </div>
        <Link href="/dashboard/market"
          className="flex items-center gap-1.5 text-sm font-medium text-[#3b82f6] hover:text-[#2563eb] transition-colors">
          <Plus className="w-4 h-4" /> Add Market
        </Link>
      </div>

      {markets.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Briefcase className="w-10 h-10 text-stone-300 dark:text-[#374151] mx-auto mb-3" />
            <p className="text-stone-600 dark:text-[#6b7280] font-medium mb-1">No saved markets yet</p>
            <p className="text-stone-400 dark:text-[#4b5563] text-sm mb-4">Run a market report and click "Save to Portfolio" to track markets here</p>
            <Link href="/dashboard/market"
              className="inline-flex items-center gap-1.5 text-sm font-medium bg-[#3b82f6] text-white px-4 py-2 rounded-lg hover:bg-[#2563eb] transition-colors">
              <TrendingUp className="w-4 h-4" /> Go to Market Reports
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Portfolio Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card><CardContent className="pt-4">
              <p className="text-xs text-stone-500 dark:text-[#6b7280]">Markets Tracked</p>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">{markets.length}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <p className="text-xs text-stone-500 dark:text-[#6b7280]">Avg Gross Yield</p>
              <p className="text-2xl font-bold text-[#3b82f6]">{avgYield}%</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <p className="text-xs text-stone-500 dark:text-[#6b7280]">Avg Home Value</p>
              <p className="text-2xl font-bold text-stone-900 dark:text-white">{avgValue ? formatCurrency(avgValue) : '—'}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <p className="text-xs text-stone-500 dark:text-[#6b7280]">Sentiment</p>
              <p className="text-xl font-bold text-stone-900 dark:text-white flex items-center gap-1.5">
                <span className="text-emerald-600 dark:text-emerald-400">{bullish}↑</span>
                <span className="text-amber-500">{neutral}→</span>
                <span className="text-red-500">{bearish}↓</span>
              </p>
            </CardContent></Card>
          </div>

          {/* Portfolio Insight */}
          {(insightLoading || insight) && (
            <Card className={`border-l-4 ${insight?.highest_risk ? 'border-[#3b82f6]' : 'border-stone-200 dark:border-[#1f2937]'}`}>
              <CardContent className="pt-4">
                {insightLoading ? (
                  <div className="flex items-center gap-2 text-sm text-stone-500 dark:text-[#6b7280]">
                    <div className="w-4 h-4 border-2 border-[#3b82f6] border-t-transparent rounded-full animate-spin" />
                    Analysing your portfolio...
                  </div>
                ) : insight && (
                  <div className="space-y-3">
                    <div className="flex items-start gap-2">
                      <Briefcase className="w-4 h-4 text-[#3b82f6] shrink-0 mt-0.5" />
                      <p className="text-sm font-semibold text-stone-900 dark:text-white">{insight.headline}</p>
                    </div>
                    <p className="text-sm text-stone-600 dark:text-[#9ca3af] leading-relaxed">{insight.analysis}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      {insight.best_yield && (
                        <div className="bg-emerald-50 dark:bg-emerald-500/5 rounded-lg p-2.5 border border-emerald-100 dark:border-emerald-500/10">
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Best Yield</p>
                          <p className="text-sm font-bold text-stone-900 dark:text-white">{insight.best_yield}</p>
                        </div>
                      )}
                      {insight.best_growth && (
                        <div className="bg-blue-50 dark:bg-blue-500/5 rounded-lg p-2.5 border border-blue-100 dark:border-blue-500/10">
                          <p className="text-xs text-[#3b82f6] font-medium">Best Growth</p>
                          <p className="text-sm font-bold text-stone-900 dark:text-white">{insight.best_growth}</p>
                        </div>
                      )}
                      {insight.highest_risk && (
                        <div className="bg-amber-50 dark:bg-amber-500/5 rounded-lg p-2.5 border border-amber-100 dark:border-amber-500/10">
                          <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">Watch Risk</p>
                          <p className="text-sm font-bold text-stone-900 dark:text-white">{insight.highest_risk}</p>
                        </div>
                      )}
                    </div>
                    {insight.action && (
                      <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-3 border border-stone-100 dark:border-[#1f2937]">
                        <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-1">Recommended Action</p>
                        <p className="text-sm text-stone-700 dark:text-[#d1d5db]">{insight.action}</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Comparison Table */}
          <Card>
            <CardHeader>
              <CardTitle>Market Comparison
                <span className="text-xs font-normal text-stone-400 dark:text-[#4b5563] ml-2">Click column headers to sort</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto -mx-6 px-6">
                <table className="w-full min-w-[720px]">
                  <thead>
                    <tr className="border-b border-stone-100 dark:border-[#1f2937]">
                      <th className="text-left pb-3 pr-4"><SortHeader label="Market" k="city" /></th>
                      <th className="text-right pb-3 pr-4"><SortHeader label="Home Value" k="zhvi_value" /></th>
                      <th className="text-right pb-3 pr-4"><SortHeader label="Rent/mo" k="zori_rent" /></th>
                      <th className="text-right pb-3 pr-4"><SortHeader label="Yield" k="gross_yield" /></th>
                      <th className="text-right pb-3 pr-4"><SortHeader label="Value YoY" k="zhvi_value_yoy_pct" /></th>
                      <th className="text-right pb-3 pr-4"><SortHeader label="Vacancy" k="vacancy_rate" /></th>
                      <th className="text-right pb-3 pr-4"><SortHeader label="Walk" k="walk_score" /></th>
                      <th className="text-right pb-3">Sentiment</th>
                      <th className="pb-3 w-8"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((m: any) => {
                      const d = m.market
                      const yoy = d?.zhvi_value_yoy_pct
                      return (
                        <tr key={m.zip} className="border-b border-stone-50 dark:border-[#0d1117] last:border-0 hover:bg-stone-50 dark:hover:bg-[#0d1117] transition-colors">
                          <td className="py-3 pr-4">
                            <Link href={'/dashboard/market?zip=' + m.zip} className="hover:text-[#3b82f6] transition-colors">
                              <p className="text-sm font-semibold text-stone-900 dark:text-white">{d?.city || m.city || m.zip}</p>
                              <p className="text-xs text-stone-400 dark:text-[#4b5563]">{d?.state || m.state} · {m.zip}</p>
                            </Link>
                          </td>
                          <td className="py-3 pr-4 text-right text-sm text-stone-700 dark:text-[#d1d5db]">
                            {d?.zhvi_value ? formatCurrency(d.zhvi_value) : '—'}
                          </td>
                          <td className="py-3 pr-4 text-right text-sm text-stone-700 dark:text-[#d1d5db]">
                            {d?.zori_rent ? formatCurrency(d.zori_rent) : '—'}
                          </td>
                          <td className="py-3 pr-4 text-right">
                            <span className="text-sm font-bold text-[#3b82f6]">{d?.gross_yield ? d.gross_yield + '%' : '—'}</span>
                          </td>
                          <td className="py-3 pr-4 text-right">
                            {yoy !== undefined ? (
                              <span className={`text-sm font-medium flex items-center justify-end gap-0.5 ${yoy >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                                {yoy >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                {yoy > 0 ? '+' : ''}{yoy}%
                              </span>
                            ) : <span className="text-sm text-stone-400">—</span>}
                          </td>
                          <td className="py-3 pr-4 text-right">
                            {d?.vacancy_rate ? (
                              <span className={`text-sm ${d.vacancy_rate > 10 ? 'text-red-500' : d.vacancy_rate > 6 ? 'text-amber-600' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                {d.vacancy_rate}%
                              </span>
                            ) : <span className="text-sm text-stone-400">—</span>}
                          </td>
                          <td className="py-3 pr-4 text-right">
                            {d?.walk_score ? (
                              <span className={`text-sm font-medium ${d.walk_score >= 70 ? 'text-emerald-600 dark:text-emerald-400' : d.walk_score >= 50 ? 'text-amber-600' : 'text-stone-500'}`}>
                                {d.walk_score}
                              </span>
                            ) : <span className="text-sm text-stone-400">—</span>}
                          </td>
                          <td className="py-3 pr-4 text-right">
                            {d?.ai_sentiment ? (
                              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                d.ai_sentiment === 'bullish' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' :
                                d.ai_sentiment === 'bearish' ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400' :
                                'bg-stone-100 dark:bg-[#1f2937] text-stone-600 dark:text-[#6b7280]'
                              }`}>
                                {d.ai_sentiment}
                              </span>
                            ) : <span className="text-xs text-stone-300 dark:text-[#374151]">no data</span>}
                          </td>
                          <td className="py-3">
                            <button onClick={() => removeMarket(m.zip)}
                              disabled={removing === m.zip}
                              className="text-stone-300 dark:text-[#374151] hover:text-red-500 transition-colors disabled:opacity-50">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
