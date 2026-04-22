'use client'

export const dynamic = 'force-dynamic'
import { useState } from 'react'
import Link from 'next/link'
import { Calculator, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Building2, DollarSign, BarChart2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatPct, scoreBg } from '@/lib/utils'
import { DealAnalysis } from '@/types'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts'

function MetricCard({ label, value, sub, good }: { label: string, value: string, sub?: string, good?: boolean | null }) {
  return (
    <div className="bg-stone-50 dark:bg-[#0d1117] rounded-lg p-4 border border-stone-100 dark:border-[#1f2937]">
      <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">{label}</p>
      <p className={`text-xl font-bold ${good === true ? 'text-emerald-600 dark:text-emerald-400' : good === false ? 'text-red-600 dark:text-red-400' : 'text-stone-900 dark:text-white'}`}>{value}</p>
      {sub && <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-0.5">{sub}</p>}
    </div>
  )
}

function SectionLabel({ children }: { children: string }) {
  return <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-1.5">{children}</p>
}

export default function DealPage() {
  const [loading, setLoading] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [pasteLoading, setPasteLoading] = useState(false)
  const [showPaste, setShowPaste] = useState(false)
  const [result, setResult] = useState<DealAnalysis | null>(null)
  const [error, setError] = useState('')
  const [avmLoading, setAvmLoading] = useState(false)
  const [avmLoaded, setAvmLoaded] = useState(false)

  async function fetchAVM(address: string) {
    if (!address || address.length < 10) return
    setAvmLoading(true)
    setAvmLoaded(false)
    try {
      const res = await fetch('/api/deal/avm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address }),
      })
      const json = await res.json()
      if (res.ok && (json.purchase_price || json.monthly_rent)) {
        setForm(f => ({
          ...f,
          purchase_price: json.purchase_price ? String(json.purchase_price) : f.purchase_price,
          monthly_rent: json.monthly_rent ? String(json.monthly_rent) : f.monthly_rent,
          bedrooms: json.bedrooms ? String(json.bedrooms) : f.bedrooms,
        }))
        setAvmLoaded(true)
      }
    } catch {}
    finally { setAvmLoading(false) }
  }

  const [form, setForm] = useState({
    address: '',
    purchase_price: '',
    down_payment_pct: '20',
    interest_rate: '6.37',
    loan_term_years: '30',
    bedrooms: '',
    monthly_rent: '',
    vacancy_rate: '8',
    management_fee_pct: '8',
    property_tax_annual: '',
    insurance_annual: '1800',
    maintenance_pct: '1',
    capex_pct: '0.5',
  })

  function set(field: string, value: string) { setForm(f => ({ ...f, [field]: value })) }

  async function handleExtract() {
    if (!pasteText.trim()) return
    setPasteLoading(true)
    try {
      const res = await fetch('/api/deal/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: pasteText }),
      })
      const json = await res.json()
      if (json.error) {
        alert(json.error)
        return
      }
      if (json.address || json.purchase_price) {
        setForm(f => ({
          ...f,
          address: json.address || f.address,
          purchase_price: json.purchase_price ? String(json.purchase_price) : f.purchase_price,
          bedrooms: json.bedrooms ? String(json.bedrooms) : f.bedrooms,
          monthly_rent: json.monthly_rent ? String(json.monthly_rent) : f.monthly_rent,
          property_tax_annual: json.property_tax_annual ? String(json.property_tax_annual) : f.property_tax_annual,
          down_payment_pct: json.down_payment_pct ? String(json.down_payment_pct) : f.down_payment_pct,
          interest_rate: json.interest_rate ? String(json.interest_rate) : f.interest_rate,
        }))
        setShowPaste(false)
        setPasteText('')
      } else {
        alert('Could not extract property details. Please check the listing and try again.')
      }
    } catch (e) {
      alert('Failed to extract details. Please try again.')
    }
    finally { setPasteLoading(false) }
  }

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
          monthly_rent_override: form.monthly_rent ? parseFloat(form.monthly_rent) : undefined,
          vacancy_rate: parseFloat(form.vacancy_rate),
          management_fee_pct: parseFloat(form.management_fee_pct),
          property_tax_annual: form.property_tax_annual ? parseFloat(form.property_tax_annual) : undefined,
          insurance_annual: parseFloat(form.insurance_annual),
          maintenance_pct: parseFloat(form.maintenance_pct),
          capex_pct: parseFloat(form.capex_pct),
        }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to analyse deal'); return }
      setResult(json)
    } catch { setError('Network error. Please try again.') }
    finally { setLoading(false) }
  }

  // Build 5-year projection
  const projection = result ? Array.from({ length: 5 }, (_, i) => {
    const year = i + 1
    const rentGrowth = Math.pow(1.02, year)
    const valueGrowth = Math.pow(1.03, year)
    const annualRent = (result.estimated_rent ?? 0) * 12 * rentGrowth
    const annualExpenses = ((result.monthly_mortgage ?? 0) + (result.monthly_property_tax ?? 0) + (result.monthly_insurance ?? 0) + (result.monthly_maintenance ?? 0) + (result.monthly_vacancy_loss ?? 0) + (result.monthly_management ?? 0)) * 12
    const projectedValue = (result.purchase_price ?? 0) * valueGrowth
    const equity = projectedValue - ((result.purchase_price ?? 0) - (result.purchase_price ?? 0) * (result.down_payment_pct ?? 20) / 100) * Math.pow(1 - (result.interest_rate ?? 6.37) / 100 / 12, year * 12)
    return {
      year: 'Y' + year,
      cashflow: Math.round((annualRent - annualExpenses) / 1000 * 10) / 10,
      value: Math.round(projectedValue / 1000),
      equity: Math.round(equity / 1000),
    }
  }) : []

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Calculator className="w-5 h-5 text-[#3b82f6]" />
            <h1 className="text-2xl font-bold text-stone-900 dark:text-white">Deal Analyser</h1>
          </div>
          <p className="text-stone-500 dark:text-[#6b7280] text-sm">Full investment analysis — cashflow, returns, 5-year projection, instant verdict</p>
        </div>
        {result && (
          <button onClick={() => { setResult(null); setError(''); setForm({ address: '', purchase_price: '', down_payment_pct: '20', interest_rate: '6.37', loan_term_years: '30', bedrooms: '', monthly_rent: '', vacancy_rate: '8', management_fee_pct: '8', property_tax_annual: '', insurance_annual: '1800', maintenance_pct: '1', capex_pct: '0.5' }); setAvmLoaded(false) }}
            className="flex items-center gap-2 px-4 py-2 bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/15 text-stone-700 dark:text-white rounded-lg text-sm font-medium transition-colors">
            + New Analysis
          </button>
        )}
      </div>

      {/* ── INPUT FORM ── */}
      <Card className="mb-6">
        <CardHeader><CardTitle>Property Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {/* Address first - auto lookup */}
          <div>
            <label className="text-sm font-medium text-stone-700 dark:text-[#d1d5db] block mb-1.5">Property Address</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="130 Water St APT 7K, New York, NY 10005"
                value={form.address}
                onChange={e => set('address', e.target.value)}
                onBlur={e => fetchAVM(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-stone-200 dark:border-[#1f2937] bg-white dark:bg-[#0d1117] text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-[#4b5563] text-sm focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/20 focus:border-[#3b82f6]"
              />
              <button
                onClick={() => fetchAVM(form.address)}
                disabled={avmLoading || form.address.length < 5}
                className="px-4 py-2 bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-40 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shrink-0"
              >
                {avmLoading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
                {avmLoading ? 'Looking up...' : 'Look up'}
              </button>
            </div>
            {avmLoaded && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1.5 flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>
                Property data found — price and rent pre-filled from market data
              </p>
            )}
            <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">Enter the full address and click Look up — we'll auto-fill price and rent from market data. You can adjust any values before analysing.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Input label="Purchase Price ($)" placeholder="344000" type="number"
              value={form.purchase_price} onChange={e => set('purchase_price', e.target.value)} />
            <Input label="Bedrooms" placeholder="3" type="number"
              value={form.bedrooms} onChange={e => set('bedrooms', e.target.value)} />
            <Input label="Down Payment (%)" placeholder="20" type="number"
              value={form.down_payment_pct} onChange={e => set('down_payment_pct', e.target.value)} />
            <Input label="Interest Rate (%)" placeholder="6.37" type="number"
              value={form.interest_rate} onChange={e => set('interest_rate', e.target.value)} />
          </div>

          <div className="border-t border-stone-100 dark:border-[#1f2937] pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-[#6b7280] mb-3">Income & Expenses <span className="normal-case font-normal text-stone-400">(optional — we estimate if blank)</span></p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Input label="Monthly Rent ($)" placeholder="Auto from market data" type="number"
                value={form.monthly_rent} onChange={e => set('monthly_rent', e.target.value)} />
              <Input label="Vacancy Rate (%)" placeholder="8" type="number"
                value={form.vacancy_rate} onChange={e => set('vacancy_rate', e.target.value)} />
              <Input label="Management Fee (%)" placeholder="8" type="number"
                value={form.management_fee_pct} onChange={e => set('management_fee_pct', e.target.value)} />
              <Input label="Property Tax (annual $)" placeholder="Auto estimated" type="number"
                value={form.property_tax_annual} onChange={e => set('property_tax_annual', e.target.value)} />
              <Input label="Insurance (annual $)" placeholder="1800" type="number"
                value={form.insurance_annual} onChange={e => set('insurance_annual', e.target.value)} />
              <Input label="Maintenance (% of value)" placeholder="1" type="number"
                value={form.maintenance_pct} onChange={e => set('maintenance_pct', e.target.value)} />
              <Input label="CapEx Reserve (% of value)" placeholder="0.5" type="number"
                value={form.capex_pct} onChange={e => set('capex_pct', e.target.value)} />
              <Input label="Loan Term (years)" placeholder="30" type="number"
                value={form.loan_term_years} onChange={e => set('loan_term_years', e.target.value)} />
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600">
              {error}
              {error.toLowerCase().includes('limit reached') && (
                <Link href="/dashboard/billing" className="ml-2 text-blue-500 underline hover:text-blue-400 font-medium">Upgrade your plan →</Link>
              )}
            </p>
          )}
          <Button onClick={handleAnalyse} loading={loading} size="lg">
            <BarChart2 className="w-4 h-4" /> Analyse Deal
          </Button>
        </CardContent>
      </Card>

      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-xl" />
          <div className="grid grid-cols-4 gap-3">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      )}

      {result && !loading && (
        <div className="space-y-4">

          {/* ── HERO ── */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h2 className="text-xl font-bold text-stone-900 dark:text-white">{result.address}</h2>
                    {result.ai_recommendation && (
                      <Badge variant={result.ai_recommendation as any}>{result.ai_recommendation.toUpperCase()}</Badge>
                    )}
                  </div>
                  <p className="text-stone-500 dark:text-[#6b7280] text-sm mb-3">
                    Purchase {formatCurrency(result.purchase_price)} · {result.down_payment_pct}% down · {result.interest_rate}% rate · {result.loan_term_years}yr
                  </p>
                  {result.ai_verdict && (
                    <div className={`p-3 rounded-lg border-l-4 ${result.ai_recommendation === 'buy' ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/5' : result.ai_recommendation === 'pass' ? 'border-red-500 bg-red-50 dark:bg-red-500/5' : 'border-amber-500 bg-amber-50 dark:bg-amber-500/5'}`}>
                      <p className="text-sm font-medium text-stone-800 dark:text-white">{result.ai_verdict}</p>
                    </div>
                  )}
                </div>
                {result.investment_score !== undefined && (
                  <div className={`text-center px-5 py-3 rounded-xl ml-4 shrink-0 ${scoreBg(result.investment_score)}`}>
                    <div className="text-3xl font-bold">{result.investment_score}</div>
                    <div className="text-xs font-medium opacity-75">/ 100</div>
                    <div className="text-xs opacity-60">Deal Score</div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ── KEY METRICS ── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MetricCard
              label="Monthly Cashflow"
              value={formatCurrency(result.monthly_cashflow ?? 0) + '/mo'}
              sub={(result.monthly_cashflow ?? 0) >= 0 ? 'Positive cashflow' : 'Negative cashflow'}
              good={(result.monthly_cashflow ?? 0) >= 0}
            />
            <MetricCard
              label="Cap Rate"
              value={result.cap_rate ? result.cap_rate.toFixed(2) + '%' : '—'}
              sub="NOI / purchase price"
              good={result.cap_rate ? result.cap_rate >= 5 : null}
            />
            <MetricCard
              label="Cash-on-Cash"
              value={result.cash_on_cash ? result.cash_on_cash.toFixed(2) + '%' : '—'}
              sub="Annual cashflow / down"
              good={result.cash_on_cash ? result.cash_on_cash >= 6 : null}
            />
            <MetricCard
              label="Gross Yield"
              value={result.estimated_rent && result.purchase_price ? ((result.estimated_rent * 12 / result.purchase_price) * 100).toFixed(2) + '%' : '—'}
              sub="Annual rent / price"
              good={result.estimated_rent && result.purchase_price ? (result.estimated_rent * 12 / result.purchase_price) >= 0.05 : null}
            />
          </div>

          {/* ── AVM + RENT ── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">AVM Estimate</p>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">{result.avm_value ? formatCurrency(result.avm_value) : 'N/A'}</p>
                {result.avm_low && result.avm_high && (
                  <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">Range: {formatCurrency(result.avm_low)} – {formatCurrency(result.avm_high)}</p>
                )}
                {result.avm_value && (
                  <p className={`text-xs font-medium mt-1 ${result.avm_value >= result.purchase_price ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {result.avm_value >= result.purchase_price ? 'Below market value ✓' : 'Above market value ✗'}
                  </p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">Estimated Rent</p>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">{result.estimated_rent ? formatCurrency(result.estimated_rent) + '/mo' : 'N/A'}</p>
                <p className="text-xs text-stone-400 dark:text-[#4b5563] mt-1">Market rate for {result.bedrooms ?? 3}BR in this zip</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-1">GRM</p>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">{result.grm?.toFixed(1) ?? '—'}x</p>
                <p className={`text-xs font-medium mt-1 ${(result.grm ?? 99) < 15 ? 'text-emerald-600 dark:text-emerald-400' : (result.grm ?? 99) < 20 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}>
                  {(result.grm ?? 99) < 15 ? 'Buy favoured' : (result.grm ?? 99) < 20 ? 'Neutral' : 'Expensive'}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* ── CASHFLOW WATERFALL ── */}
          <Card>
            <CardHeader><CardTitle>Monthly Cashflow Breakdown</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-0">
                {[
                  { label: 'Gross Rent',       value: result.estimated_rent,               type: 'income' },
                  { label: 'Vacancy Loss',      value: -(result.monthly_vacancy_loss ?? 0), type: 'expense' },
                  { label: 'Effective Income',  value: (result.estimated_rent ?? 0) - (result.monthly_vacancy_loss ?? 0), type: 'subtotal' },
                  { label: 'Mortgage P&I',      value: -(result.monthly_mortgage ?? 0),     type: 'expense' },
                  { label: 'Property Tax',      value: -(result.monthly_property_tax ?? 0), type: 'expense' },
                  { label: 'Insurance',         value: -(result.monthly_insurance ?? 0),    type: 'expense' },
                  { label: 'Maintenance',       value: -(result.monthly_maintenance ?? 0),  type: 'expense' },
                  { label: 'CapEx Reserve',     value: -(result.monthly_capex ?? 0),        type: 'expense' },
                  { label: 'Management Fee',    value: -(result.monthly_management ?? 0),   type: 'expense' },
                ].filter(r => r.value !== undefined && r.value !== 0).map(({ label, value, type }) => (
                  <div key={label} className={`flex justify-between py-2 border-b border-stone-50 dark:border-[#0d1117] last:border-0 ${type === 'subtotal' ? 'border-stone-200 dark:border-[#1f2937] font-medium' : ''}`}>
                    <span className={`text-sm ${type === 'subtotal' ? 'text-stone-700 dark:text-[#d1d5db] font-medium' : 'text-stone-600 dark:text-[#9ca3af]'}`}>{label}</span>
                    <span className={`text-sm font-medium ${(value ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-stone-700 dark:text-[#d1d5db]'}`}>
                      {(value ?? 0) >= 0 ? '+' : ''}{formatCurrency(value ?? 0)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between py-3 font-bold text-base border-t-2 border-stone-200 dark:border-[#1f2937] mt-1">
                  <span className="text-stone-900 dark:text-white">Net Monthly Cashflow</span>
                  <span className={(result.monthly_cashflow ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                    {(result.monthly_cashflow ?? 0) >= 0 ? '+' : ''}{formatCurrency(result.monthly_cashflow ?? 0)}/mo
                  </span>
                </div>
                <div className="flex justify-between py-1 text-sm text-stone-500 dark:text-[#6b7280]">
                  <span>Annual Cashflow</span>
                  <span className={(result.monthly_cashflow ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                    {formatCurrency((result.monthly_cashflow ?? 0) * 12)}/yr
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── 5-YEAR PROJECTION ── */}
          <Card>
            <CardHeader>
              <CardTitle>5-Year Projection
                <span className="text-xs font-normal text-stone-400 dark:text-[#4b5563] ml-2">2% rent growth · 3% value appreciation · estimated</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-4">
                <div>
                  <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-2 font-medium">Annual Cashflow ($000s)</p>
                  <ResponsiveContainer width="100%" height={100}>
                    <BarChart data={projection} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                      <XAxis dataKey="year" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e5e7eb', padding: '4px 8px' }}
                        formatter={(v: any) => ['$' + v + 'k/yr', 'Cashflow']} />
                      <Bar dataKey="cashflow" radius={[3,3,0,0]}>
                        {projection.map((p, i) => <Cell key={i} fill={p.cashflow >= 0 ? '#10b981' : '#ef4444'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <p className="text-xs text-stone-500 dark:text-[#6b7280] mb-2 font-medium">Projected Value & Equity ($000s)</p>
                  <ResponsiveContainer width="100%" height={100}>
                    <LineChart data={projection} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                      <XAxis dataKey="year" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e5e7eb', padding: '4px 8px' }}
                        formatter={(v: any, name: any) => ['$' + v + 'k', name === 'value' ? 'Property Value' : 'Equity']} />
                      <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="equity" stroke="#10b981" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="overflow-x-auto -mx-6 px-6">
              <div className="grid grid-cols-5 gap-2 text-center border-t border-stone-100 dark:border-[#1f2937] pt-3 min-w-[480px]">
                {projection.map(p => (
                  <div key={p.year}>
                    <p className="text-xs text-stone-400 dark:text-[#4b5563]">{p.year}</p>
                    <p className="text-xs font-medium text-stone-700 dark:text-[#d1d5db]">{formatCurrency(p.value * 1000)}</p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">{formatCurrency(p.equity * 1000)} eq.</p>
                  </div>
                ))}
              </div>
              </div>
            </CardContent>
          </Card>

          {/* ── AI ANALYSIS ── */}
          {(result.ai_verdict || result.ai_summary) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  Deal Analysis
                  
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {result.ai_market_context && (
                  <div>
                    <SectionLabel>Market Context</SectionLabel>
                    <p className="text-sm text-stone-700 dark:text-[#d1d5db] leading-relaxed">{result.ai_market_context}</p>
                  </div>
                )}
                {result.ai_deal_assessment && (
                  <div>
                    <SectionLabel>Deal Assessment</SectionLabel>
                    <p className="text-sm text-stone-700 dark:text-[#d1d5db] leading-relaxed">{result.ai_deal_assessment}</p>
                  </div>
                )}
                {result.ai_cashflow_analysis && (
                  <div>
                    <SectionLabel>Cashflow Analysis</SectionLabel>
                    <p className="text-sm text-stone-700 dark:text-[#d1d5db] leading-relaxed">{result.ai_cashflow_analysis}</p>
                  </div>
                )}
                {result.ai_risks && result.ai_risks.length > 0 && (
                  <div>
                    <SectionLabel>Risk Factors</SectionLabel>
                    <ul className="space-y-1.5">
                      {result.ai_risks.map((risk, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-stone-600 dark:text-[#9ca3af]">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />{risk}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {result.ai_upsides && result.ai_upsides.length > 0 && (
                  <div>
                    <SectionLabel>Upsides</SectionLabel>
                    <ul className="space-y-1.5">
                      {result.ai_upsides.map((upside, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-stone-600 dark:text-[#9ca3af]">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />{upside}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {!result.ai_verdict && result.ai_summary && (
                  <p className="text-sm text-stone-700 dark:text-[#d1d5db] leading-relaxed">{result.ai_summary}</p>
                )}
              </CardContent>
            </Card>
          )}

        </div>
      )}
    </div>
  )
}
