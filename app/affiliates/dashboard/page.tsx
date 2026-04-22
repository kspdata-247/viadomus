'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Copy, DollarSign, Users, MousePointer, TrendingUp } from 'lucide-react'

export default function AffiliateDashboardPage() {
  const [affiliate, setAffiliate] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const load = async () => {
      const res = await fetch('/api/affiliates/me')
      if (!res.ok) { window.location.href = '/affiliates/login'; return }
      const data = await res.json()
      setAffiliate(data)
      setLoading(false)
    }
    load()
  }, [])

  async function signOut() {
    await fetch('/api/affiliates/auth/logout', { method: 'POST' })
    window.location.href = '/affiliates/login'
  }

  async function copyLink() {
    const link = `https://viadomus.io/?ref=${affiliate.code}`
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const referralLink = `https://viadomus.io/?ref=${affiliate?.code}`
  const pending = (affiliate?.total_earned || 0) - (affiliate?.total_paid || 0)

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link href="/" className="font-bold text-stone-900 shrink-0">Viadomus</Link>
            <span className="text-stone-300 hidden sm:inline">/</span>
            <span className="text-stone-500 text-sm truncate">Affiliate Dashboard</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-sm text-stone-500 hidden sm:inline truncate max-w-[140px]">{affiliate?.name}</span>
            <button onClick={signOut} className="text-xs text-stone-400 hover:text-stone-600">Sign out</button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">

        {/* Referral link */}
        <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-6">
          <p className="text-sm font-medium text-stone-700 mb-2">Your referral link</p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex-1 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2.5 overflow-x-auto">
              <span className="text-sm font-mono text-stone-700 whitespace-nowrap">{referralLink}</span>
            </div>
            <button onClick={copyLink}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors shrink-0">
              <Copy size={14} />
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p className="text-xs text-stone-400 mt-2">30-day cookie window · 30% lifetime commission</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { icon: MousePointer, label: 'Total clicks', value: affiliate?.total_clicks || 0, color: 'text-blue-500' },
            { icon: Users, label: 'Signups', value: affiliate?.total_signups || 0, color: 'text-emerald-500' },
            { icon: TrendingUp, label: 'Conversions', value: affiliate?.total_conversions || 0, color: 'text-purple-500' },
            { icon: DollarSign, label: 'Total earned', value: `$${(affiliate?.total_earned || 0).toFixed(2)}`, color: 'text-amber-500' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="bg-white rounded-xl border border-stone-200 p-4 sm:p-5">
              <Icon className={`w-4 h-4 ${color} mb-3`} />
              <p className="text-xl sm:text-2xl font-bold text-stone-900">{value}</p>
              <p className="text-xs text-stone-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Earnings summary */}
        <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-6">
          <h2 className="font-semibold text-stone-900 mb-4">Earnings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6">
            <div className="text-center p-4 bg-stone-50 rounded-lg">
              <p className="text-2xl font-bold text-stone-900">${(affiliate?.total_earned || 0).toFixed(2)}</p>
              <p className="text-xs text-stone-400 mt-1">Total earned</p>
            </div>
            <div className="text-center p-4 bg-stone-50 rounded-lg">
              <p className="text-2xl font-bold text-stone-900">${(affiliate?.total_paid || 0).toFixed(2)}</p>
              <p className="text-xs text-stone-400 mt-1">Total paid out</p>
            </div>
            <div className="text-center p-4 bg-emerald-50 rounded-lg border border-emerald-100">
              <p className="text-2xl font-bold text-emerald-600">${pending.toFixed(2)}</p>
              <p className="text-xs text-stone-400 mt-1">Pending payout</p>
            </div>
          </div>
          <p className="text-xs text-stone-400 mt-4">Payouts are made on or around the 15th of each month for the previous month&apos;s earnings. Minimum payout threshold: $50.</p>
        </div>

        {/* PayPal email */}
        <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-6">
          <h2 className="font-semibold text-stone-900 mb-1">Payout details</h2>
          <p className="text-sm text-stone-500 mb-4">Add your PayPal email to receive payouts.</p>
          <PaypalEmailForm current={affiliate?.paypal_email} />
        </div>

        {/* Links */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-sm text-stone-400">
          <Link href="/affiliate-terms" className="hover:text-stone-600">Program Terms</Link>
          <span>·</span>
          <a href="mailto:affiliates@viadomus.io" className="hover:text-stone-600">Contact support</a>
        </div>

      </div>
    </div>
  )
}

function PaypalEmailForm({ current }: { current?: string }) {
  const [email, setEmail] = useState(current || '')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  async function save() {
    setLoading(true)
    const res = await fetch('/api/affiliates/payout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paypal_email: email }),
    })
    setMsg(res.ok ? 'Saved.' : 'Failed to save.')
    setLoading(false)
  }

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-md">
      <input type="email" placeholder="your@paypal.com" value={email}
        onChange={e => setEmail(e.target.value)}
        className="flex-1 px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
      <button onClick={save} disabled={loading}
        className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-sm font-medium transition-colors shrink-0">
        {loading ? 'Saving...' : 'Save'}
      </button>
      {msg && <span className="text-xs text-emerald-600">{msg}</span>}
    </div>
  )
}
