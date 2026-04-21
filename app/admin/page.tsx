'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Users, UserCheck, DollarSign, TrendingUp, Search } from 'lucide-react'

const ADMIN_EMAIL = 'artorlov82@gmail.com'

type Tab = 'users' | 'affiliates'

export default function AdminPage() {
  const [authorized, setAuthorized] = useState(false)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('users')
  const [users, setUsers] = useState<any[]>([])
  const [affiliates, setAffiliates] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [userFilter, setUserFilter] = useState<'all'|'free'|'analyst'|'pro'>('all')
  const [affiliateFilter, setAffiliateFilter] = useState<'all'|'pending'|'active'|'rejected'>('pending')
  const [saving, setSaving] = useState<string|null>(null)
  const [payingOut, setPayingOut] = useState<any|null>(null)
  const [payoutAmount, setPayoutAmount] = useState('')
  const [payoutNote, setPayoutNote] = useState('')
  const supabase = createClient()

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || user.email !== ADMIN_EMAIL) { window.location.href = '/'; return }
      setAuthorized(true)
      await Promise.all([loadUsers(), loadAffiliates()])
      setLoading(false)
    }
    init()
  }, [])

  async function loadUsers() {
    const res = await fetch('/api/admin/users')
    setUsers(await res.json() || [])
  }

  async function loadAffiliates() {
    const res = await fetch('/api/admin/affiliates')
    setAffiliates(await res.json() || [])
  }

  async function updateUser(id: string, fields: any) {
    setSaving(id)
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...fields }),
    })
    await loadUsers()
    setSaving(null)
  }

  async function updateAffiliate(id: string, fields: any) {
    setSaving(id)
    await fetch('/api/admin/affiliates', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...fields }),
    })
    await loadAffiliates()
    setSaving(null)
  }

  async function markPaid(affiliateId: string, amount: number, note: string) {
    setSaving(affiliateId)
    await fetch('/api/admin/affiliates/payout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ affiliate_id: affiliateId, amount, note }),
    })
    await loadAffiliates()
    setPayingOut(null)
    setPayoutAmount('')
    setPayoutNote('')
    setSaving(null)
  }

  const filteredUsers = users.filter(u =>
    (userFilter === 'all' || u.plan === userFilter) &&
    (!search || u.email?.toLowerCase().includes(search.toLowerCase()))
  )

  const filteredAffiliates = affiliates.filter(a =>
    (affiliateFilter === 'all' || a.status === affiliateFilter) &&
    (!search || a.email?.toLowerCase().includes(search.toLowerCase()) || a.name?.toLowerCase().includes(search.toLowerCase()))
  )

  const statusColor = (s: string) => ({
    pending: 'bg-amber-100 text-amber-700',
    active: 'bg-emerald-100 text-emerald-700',
    rejected: 'bg-red-100 text-red-700',
    paused: 'bg-stone-100 text-stone-600',
  }[s] || 'bg-stone-100 text-stone-600')

  if (!authorized || loading) return (
    <div className="flex items-center justify-center min-h-screen bg-stone-50">
      <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <div className="bg-white border-b border-stone-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-bold text-stone-900">Viadomus</span>
            <span className="text-stone-300">/</span>
            <span className="text-stone-500 text-sm font-medium">Admin</span>
          </div>
          <div className="flex items-center gap-3">
            <a href="/dashboard/overview" className="text-sm text-stone-400 hover:text-stone-600">Dashboard</a>
            <span className="text-stone-200">·</span>
            <button onClick={() => supabase.auth.signOut().then(() => window.location.href = '/')}
              className="text-sm text-stone-400 hover:text-stone-600">Sign out</button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { icon: Users, label: 'Total users', value: users.length, color: 'text-blue-500' },
            { icon: UserCheck, label: 'Paid users', value: users.filter(u => u.plan !== 'free').length, color: 'text-emerald-500' },
            { icon: TrendingUp, label: 'Active affiliates', value: affiliates.filter(a => a.status === 'active').length, color: 'text-purple-500' },
            { icon: DollarSign, label: 'Pending reviews', value: affiliates.filter(a => a.status === 'pending').length, color: affiliates.filter(a => a.status === 'pending').length > 0 ? 'text-amber-500' : 'text-stone-400' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="bg-white rounded-xl border border-stone-200 p-5">
              <Icon className={`w-4 h-4 ${color} mb-3`} />
              <p className="text-2xl font-bold text-stone-900">{value}</p>
              <p className="text-xs text-stone-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Tabs + Search + Filters */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex gap-1 bg-stone-100 p-1 rounded-lg">
            {(['users', 'affiliates'] as Tab[]).map(t => (
              <button key={t} onClick={() => { setTab(t); setSearch('') }}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all capitalize ${
                  tab === t ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-700'
                }`}>
                {t} ({t === 'users' ? users.length : affiliates.length})
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input type="text" placeholder="Search..." value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 pr-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-44" />
            </div>
            {tab === 'users' && ['all','free','analyst','pro'].map(f => (
              <button key={f} onClick={() => setUserFilter(f as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                  userFilter === f ? 'bg-blue-500 text-white' : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                }`}>{f}</button>
            ))}
            {tab === 'affiliates' && ['pending','active','rejected','all'].map(f => (
              <button key={f} onClick={() => setAffiliateFilter(f as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                  affiliateFilter === f ? 'bg-blue-500 text-white' : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                }`}>{f}</button>
            ))}
          </div>
        </div>

        {/* Users table */}
        {tab === 'users' && (
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-100 bg-stone-50">
                  {['Email','Plan','Reports','Deals','Referred by','Joined','Actions'].map(h => (
                    <th key={h} className="text-left text-xs font-medium text-stone-400 px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(u => (
                  <tr key={u.id} className="border-b border-stone-50 hover:bg-stone-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-stone-700 font-medium">{u.email}</td>
                    <td className="px-4 py-3">
                      <select value={u.plan} disabled={saving === u.id}
                        onChange={e => updateUser(u.id, {
                          plan: e.target.value,
                          reports_limit: e.target.value === 'pro' ? 999999 : e.target.value === 'analyst' ? 25 : 1,
                          deals_limit: e.target.value === 'pro' ? 999999 : e.target.value === 'analyst' ? 15 : 1,
                          finder_limit: e.target.value === 'pro' ? 999999 : e.target.value === 'analyst' ? 10 : 1,
                          pdf_exports_limit: e.target.value === 'pro' ? 9999 : 0,
                          portfolio_limit: e.target.value === 'pro' ? 20 : e.target.value === 'analyst' ? 5 : 0,
                          api_limit_market: e.target.value === 'pro' ? 500 : 0,
                          api_limit_deal: e.target.value === 'pro' ? 200 : 0,
                          api_limit_search: e.target.value === 'pro' ? 100 : 0,
                        })}
                        className="text-xs border border-stone-200 rounded-lg px-2 py-1 focus:outline-none">
                        <option value="free">Free</option>
                        <option value="analyst">Analyst</option>
                        <option value="pro">Executive</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-500">{u.reports_used} / {u.reports_limit >= 999999 ? '∞' : u.reports_limit}</td>
                    <td className="px-4 py-3 text-sm text-stone-500">{u.deals_used} / {u.deals_limit >= 999999 ? '∞' : u.deals_limit}</td>
                    <td className="px-4 py-3 text-xs text-stone-400 font-mono">{u.referred_by || '—'}</td>
                    <td className="px-4 py-3 text-xs text-stone-400">{u.created_at ? new Date(u.created_at).toLocaleDateString('en-US', {month:'short',day:'numeric',year:'numeric'}) : '—'}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => updateUser(u.id, {reports_used:0,deals_used:0,finder_used:0})}
                        disabled={saving === u.id}
                        className="text-xs text-stone-400 hover:text-blue-600 transition-colors disabled:opacity-40">
                        {saving === u.id ? 'Saving...' : 'Reset usage'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredUsers.length === 0 && <div className="text-center py-12 text-stone-400 text-sm">No users found</div>}
          </div>
        )}

        {/* Affiliates */}
        {tab === 'affiliates' && (
          <div className="space-y-4">
            {filteredAffiliates.length === 0 ? (
              <div className="text-center py-16 text-stone-400 bg-white rounded-xl border border-stone-200">No {affiliateFilter} affiliates</div>
            ) : filteredAffiliates.map(a => (
              <div key={a.id} className="bg-white rounded-xl border border-stone-200 p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-semibold text-stone-900">{a.name}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(a.status)}`}>{a.status}</span>
                      {a.status === 'active' && <span className="text-xs text-stone-400 font-mono bg-stone-50 px-2 py-0.5 rounded border">ref: {a.code}</span>}
                    </div>
                    <p className="text-sm text-stone-500 mb-1">{a.email}</p>
                    {a.website && <a href={a.website} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline mb-2 inline-block">{a.website}</a>}
                    <p className="text-sm text-stone-600 mt-2 bg-stone-50 rounded-lg p-3 border border-stone-100">{a.promotion_plan}</p>
                    <div className="flex items-center gap-3 mt-3 text-xs text-stone-400 flex-wrap">
                      <span>Applied {new Date(a.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</span>
                      {a.status === 'active' && <>
                        <span>· {a.total_clicks} clicks · {a.total_signups} signups · {a.total_conversions} paid</span>
                        <span className="text-emerald-600 font-medium">· ${(a.total_earned||0).toFixed(2)} earned · ${(a.total_paid||0).toFixed(2)} paid out</span>
                      </>}
                      {a.paypal_email && <span>· PayPal: {a.paypal_email}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {a.status === 'pending' && <>
                      <button onClick={() => updateAffiliate(a.id, {status:'active'})} disabled={saving===a.id}
                        className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                        {saving===a.id ? '...' : 'Approve'}
                      </button>
                      <button onClick={() => updateAffiliate(a.id, {status:'rejected'})} disabled={saving===a.id}
                        className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-sm font-medium disabled:opacity-50">
                        Reject
                      </button>
                    </>}
                    {a.status === 'active' && <div className="flex gap-2">
                      <button onClick={() => { setPayingOut(a); setPayoutAmount(((a.total_earned||0)-(a.total_paid||0)).toFixed(2)) }}
                        disabled={saving===a.id || (a.total_earned||0) <= (a.total_paid||0)}
                        className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-medium disabled:opacity-40">
                        Mark paid
                      </button>
                      <button onClick={() => updateAffiliate(a.id, {status:'paused'})} disabled={saving===a.id}
                        className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-sm font-medium disabled:opacity-50">Pause</button>
                    </div>}
                    {(a.status==='paused'||a.status==='rejected') && <button onClick={() => updateAffiliate(a.id, {status:'active'})} disabled={saving===a.id}
                      className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">Reactivate</button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

        {/* Payout modal */}
        {payingOut && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl border border-stone-200 p-6 w-full max-w-md">
              <h3 className="font-semibold text-stone-900 mb-1">Mark payment to {payingOut.name}</h3>
              <p className="text-sm text-stone-500 mb-4">PayPal: {payingOut.paypal_email || 'Not set'}</p>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-stone-700 block mb-1">Amount paid (USD)</label>
                  <input type="number" value={payoutAmount} onChange={e => setPayoutAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
                  <p className="text-xs text-stone-400 mt-1">Outstanding: ${((payingOut.total_earned||0)-(payingOut.total_paid||0)).toFixed(2)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-stone-700 block mb-1">Note (optional)</label>
                  <input type="text" placeholder="e.g. PayPal payment April 2026" value={payoutNote}
                    onChange={e => setPayoutNote(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => markPaid(payingOut.id, parseFloat(payoutAmount), payoutNote)}
                    disabled={!payoutAmount || saving === payingOut.id}
                    className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                    {saving === payingOut.id ? 'Saving...' : 'Confirm payment'}
                  </button>
                  <button onClick={() => { setPayingOut(null); setPayoutAmount(''); setPayoutNote('') }}
                    className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-sm font-medium">
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  )
}
