'use client'

export const dynamic = 'force-dynamic'
import { useState } from 'react'
import { Search, Sparkles, TrendingUp, MapPin, DollarSign } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import Link from 'next/link'

const EXAMPLE_QUERIES = [
  "Best cashflow markets in Ohio under $200K",
  "High yield 2BR markets in Texas with low vacancy",
  "Affordable markets in Florida with strong rent growth",
  "Best markets in the Midwest for buy-and-hold investors",
  "Where can I find 7%+ gross yield in the Southeast?",
  "Fast growing markets under $300K with strong employment",
]

export default function FinderPage() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<any>(null)
  const [error, setError] = useState('')

  async function handleSearch(q?: string) {
    const searchQuery = q || query
    if (!searchQuery.trim()) return
    setQuery(searchQuery)
    setError(''); setLoading(true); setResults(null)
    try {
      const res = await fetch('/api/finder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Search failed'); return }
      setResults(json)
    } catch { setError('Network error. Please try again.') }
    finally { setLoading(false) }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-5 h-5 text-[#3b82f6]" />
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white">Market Finder</h1>
        </div>
        <p className="text-stone-500 dark:text-[#6b7280] text-sm">Describe what you're looking for — we'll search 26,000+ US markets to find the best matches</p>
      </div>

      {/* Search */}
      <Card className="mb-6">
        <CardContent className="pt-4">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
              <input
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-stone-200 dark:border-[#1f2937] bg-white dark:bg-[#0d1117] text-stone-900 dark:text-white placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
                placeholder="e.g. Best cashflow markets in Ohio under $200K..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <Button onClick={() => handleSearch()} loading={loading}>
              <Search className="w-4 h-4" /> Find Markets
            </Button>
          </div>
          {error && (
            <p className="text-sm text-red-600 mt-2">
              {error}
              {error.toLowerCase().includes('limit reached') && (
                <Link href="/dashboard/billing" className="ml-2 text-blue-500 underline hover:text-blue-400 font-medium">Upgrade your plan →</Link>
              )}
            </p>
          )}

          {/* Example queries */}
          {!results && !loading && (
            <div className="mt-4">
              <p className="text-xs text-stone-400 dark:text-[#4b5563] mb-2">Try these searches:</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_QUERIES.map(q => (
                  <button key={q} onClick={() => handleSearch(q)}
                    className="text-xs px-3 py-1.5 bg-stone-100 dark:bg-[#1f2937] hover:bg-[#3b82f6] hover:text-white text-stone-600 dark:text-[#9ca3af] rounded-full transition-colors border border-stone-200 dark:border-[#374151]">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Loading */}
      {loading && (
        <div className="space-y-3">
          <div className="text-sm text-stone-500 dark:text-[#6b7280] flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-[#3b82f6] border-t-transparent rounded-full animate-spin" />
            Searching 26,000+ markets...
          </div>
          {[...Array(3)].map((_,i) => (
            <div key={i} className="h-24 bg-stone-100 dark:bg-[#1f2937] rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {/* Results */}
      {results && !loading && (
        <div className="space-y-4">
          {/* AI Summary */}
          {results.summary && (
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-[#3b82f6] shrink-0 mt-0.5" />
                  <p className="text-sm text-stone-700 dark:text-[#d1d5db] leading-relaxed">{results.summary}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Market Results */}
          <Card>
            <CardHeader>
              <CardTitle>
                {results.markets?.length ?? 0} Markets Found
                <span className="text-xs font-normal text-stone-400 dark:text-[#4b5563] ml-2">
                  Ranked by {results.ranked_by ?? 'gross yield'}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto -mx-6 px-6">
              <div className="space-y-0 min-w-[640px]">
                <div className="grid grid-cols-6 gap-3 pb-2 border-b border-stone-100 dark:border-[#1f2937] text-xs text-stone-400 dark:text-[#4b5563]">
                  <span className="col-span-2">Market</span>
                  <span className="text-right">Home Value</span>
                  <span className="text-right">Rent/mo</span>
                  <span className="text-right">YoY</span>
                  <span className="text-right">Gross Yield</span>
                </div>
                {results.markets?.map((m: any, i: number) => (
                  <div key={m.zip} className="grid grid-cols-6 gap-3 py-3 border-b border-stone-50 dark:border-[#0d1117] last:border-0 hover:bg-stone-50 dark:hover:bg-[#0d1117] rounded transition-colors items-center">
                    <div className="col-span-2 flex items-center gap-2">
                      <span className="text-xs text-stone-400 dark:text-[#4b5563] w-5 shrink-0">{i+1}</span>
                      <div>
                        <p className="text-sm font-semibold text-stone-900 dark:text-white">{m.city}</p>
                        <p className="text-xs text-stone-400 dark:text-[#4b5563]">{m.state} · {m.zip}</p>
                      </div>
                    </div>
                    <span className="text-sm text-stone-700 dark:text-[#d1d5db] text-right">{m.zhvi_value ? formatCurrency(m.zhvi_value) : '—'}</span>
                    <span className="text-sm text-stone-700 dark:text-[#d1d5db] text-right">{m.zori_rent ? formatCurrency(m.zori_rent) : '—'}</span>
                    <span className={`text-sm font-medium text-right ${(m.zhvi_value_yoy_pct ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                      {(m.zhvi_value_yoy_pct ?? 0) > 0 ? '+' : ''}{m.zhvi_value_yoy_pct ?? '—'}%
                    </span>
                    <div className="flex items-center justify-end gap-2">
                      <span className="text-sm font-bold text-[#3b82f6]">{m.gross_yield}%</span>
                      <Link href={'/dashboard/market?zip=' + m.zip}
                        className="text-xs text-stone-400 hover:text-[#3b82f6] transition-colors">→</Link>
                    </div>
                  </div>
                ))}
              </div>
              </div>
            </CardContent>
          </Card>

          {/* Insight */}
          {results.insight && (
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-2">Market Insight</p>
                <p className="text-sm text-stone-700 dark:text-[#d1d5db] leading-relaxed">{results.insight}</p>
              </CardContent>
            </Card>
          )}

          <button onClick={() => { setResults(null); setQuery('') }}
            className="text-xs text-stone-400 hover:text-stone-600 dark:hover:text-white transition-colors">
            ← New search
          </button>
        </div>
      )}
    </div>
  )
}
