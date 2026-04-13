'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatPct, scoreBg } from '@/lib/utils'
import { DealAnalysis } from '@/types'

export default function DealPage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<DealAnalysis | null>(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    address: '', purchase_price: '', down_payment_pct: '20',
    interest_rate: '7.5', loan_term_years: '30', bedrooms: '3',
  })

  function set(field: string, value: string) { setForm(f => ({ ...f, [field]: value })) }

  async function handleAnalyse() {
    if (!form.address || !form.purchase_price) { setError('Address and purchase price are required'); return }
    setError(''); setLoading(true); setResult(null)
    try {
      const res = await fetch('/api/deal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: form.address,
          purchase_price: parseFloat(form.purchase_price),
          down_payment_pct: parseFloat(form.down_payment_pct),
          interest_rate: parseFloat(form.interest_rate),
          loan_term_years: parseInt(form.loan_term_years),
          bedrooms: parseInt(form.bedrooms),
        }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to analyse deal'); return }
      setResult(json)
    } catch { setError('Network error. Please try again.') }
    finally { setLoading(false) }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-stone-900 mb-1">Deal Analyser</h1>
        <p className="text-stone-500 text-sm">Valuation, cashflow model and recommendation for any US property</p>
      </div>

      <Card className="mb-6">
        <CardHeader><CardTitle>Property Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <Input label="Property Address" placeholder="123 Main St, Columbus, OH 43215"
            value={form.address} onChange={e => set('address', e.target.value)} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Purchase Price ($)" placeholder="350000" type="number"
              value={form.purchase_price} onChange={e => set('purchase_price', e.target.value)} />
            <Input label="Bedrooms" placeholder="3" type="number"
              value={form.bedrooms} onChange={e => set('bedrooms', e.target.value)} />
            <Input label="Down Payment (%)" placeholder="20" type="number"
              value={form.down_payment_pct} onChange={e => set('down_payment_pct', e.target.value)} />
            <Input label="Interest Rate (%)" placeholder="7.5" type="number"
              value={form.interest_rate} onChange={e => set('interest_rate', e.target.value)} />
            <Input label="Loan Term (years)" placeholder="30" type="number"
              value={form.loan_term_years} onChange={e => set('loan_term_years', e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button onClick={handleAnalyse} loading={loading} size="lg">Analyse Deal</Button>
        </CardContent>
      </Card>

      {loading && (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
        </div>
      )}

      {result && !loading && (
        <div className="space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-bold">{result.address}</h2>
              <p className="text-stone-500 text-sm">{formatCurrency(result.purchase_price)} purchase price</p>
            </div>
            <div className="flex items-center gap-2">
              {result.ai_recommendation && (
                <Badge variant={result.ai_recommendation} className="text-sm px-3 py-1">
                  {result.ai_recommendation.toUpperCase()}
                </Badge>
              )}
              {result.investment_score !== undefined && (
                <span className={`text-sm font-bold px-3 py-1 rounded-full ${scoreBg(result.investment_score)}`}>
                  Score {result.investment_score}/100
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'AVM Value',        value: result.avm_value ? formatCurrency(result.avm_value) : '—' },
              { label: 'Est. Rent/mo',     value: result.estimated_rent ? formatCurrency(result.estimated_rent) : '—' },
              { label: 'Monthly Cashflow', value: result.monthly_cashflow !== undefined ? formatCurrency(result.monthly_cashflow) : '—' },
            ].map(({ label, value }) => (
              <Card key={label}>
                <CardContent className="pt-4">
                  <p className="text-xs text-stone-500 mb-1">{label}</p>
                  <p className="text-xl font-bold">{value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader><CardTitle>Cashflow Breakdown</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                {[
                  { label: 'Estimated Rent',   value: result.estimated_rent,       positive: true },
                  { label: 'Monthly Mortgage', value: result.monthly_mortgage,     positive: false },
                  { label: 'Property Tax',     value: result.monthly_property_tax, positive: false },
                  { label: 'Insurance',        value: result.monthly_insurance,    positive: false },
                  { label: 'Maintenance',      value: result.monthly_maintenance,  positive: false },
                  { label: 'Vacancy Loss',     value: result.monthly_vacancy_loss, positive: false },
                  { label: 'Management',       value: result.monthly_management,   positive: false },
                ].map(({ label, value, positive }) => value !== undefined && (
                  <div key={label} className="flex justify-between py-1.5 border-b border-stone-50 last:border-0">
                    <span className="text-stone-600">{label}</span>
                    <span className={positive ? 'text-emerald-600 font-medium' : 'text-stone-900'}>
                      {positive ? '+' : '-'}{formatCurrency(Math.abs(value ?? 0))}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between py-2 font-semibold text-base border-t border-stone-200 mt-1">
                  <span>Net Monthly Cashflow</span>
                  <span className={(result.monthly_cashflow ?? 0) >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                    {formatCurrency(result.monthly_cashflow ?? 0)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Cap Rate',     value: result.cap_rate ? formatPct(result.cap_rate) : '—' },
              { label: 'Cash-on-Cash', value: result.cash_on_cash ? formatPct(result.cash_on_cash) : '—' },
              { label: 'GRM',          value: result.grm?.toFixed(1) ?? '—' },
            ].map(({ label, value }) => (
              <Card key={label}>
                <CardContent className="pt-4">
                  <p className="text-xs text-stone-500 mb-1">{label}</p>
                  <p className="text-xl font-bold">{value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {result.ai_summary && (
            <Card>
              <CardHeader><CardTitle>Analysis</CardTitle></CardHeader>
              <CardContent>
                <p className="text-stone-700 leading-relaxed mb-4">{result.ai_summary}</p>
                {result.ai_risks && (
                  <div>
                    <p className="text-sm font-medium text-stone-700 mb-2">Key Risks</p>
                    <ul className="space-y-1.5">
                      {result.ai_risks.map((risk, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-stone-600">
                          <span className="text-red-500 mt-0.5">⚠</span>{risk}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
