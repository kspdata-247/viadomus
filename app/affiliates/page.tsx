'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, DollarSign, Users, TrendingUp, ArrowRight } from 'lucide-react'

export default function AffiliatesPage() {
  const [form, setForm] = useState({ name: '', email: '', website: '', promotion_plan: '' })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit() {
    if (!form.name || !form.email || !form.promotion_plan) {
      setError('Please fill in all required fields.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/affiliates/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (res.ok) setSuccess(true)
      else setError(data.error || 'Failed to submit. Please try again.')
    } catch {
      setError('Failed to submit. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <div className="border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-bold text-stone-900 text-lg">Viadomus</Link>
          <Link href="/affiliates/login" className="text-sm text-blue-600 hover:underline">Affiliate login →</Link>
        </div>
      </div>

      {/* Hero */}
      <div className="max-w-5xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full border border-blue-100 mb-6">
            <DollarSign size={12} /> Affiliate Program
          </div>
          <h1 className="text-5xl font-bold text-stone-900 mb-4 leading-tight">
            Earn 30% recurring<br />commission for life
          </h1>
          <p className="text-stone-500 text-xl max-w-2xl mx-auto">
            Refer real estate investors to Viadomus and earn 30% of their subscription every month — for as long as they stay subscribed.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-20">
          {[
            { icon: DollarSign, value: '30%', label: 'Lifetime commission', desc: 'On every payment, every month' },
            { icon: TrendingUp, value: '$89–$149', label: 'Plan prices', desc: '$26–$45 per referral per month' },
            { icon: Users, value: '30 days', label: 'Cookie window', desc: 'Generous attribution period' },
          ].map(({ icon: Icon, value, label, desc }) => (
            <div key={label} className="text-center p-6 rounded-xl border border-stone-200 bg-stone-50">
              <Icon className="w-5 h-5 text-blue-500 mx-auto mb-3" />
              <p className="text-3xl font-bold text-stone-900 mb-1">{value}</p>
              <p className="text-sm font-medium text-stone-700">{label}</p>
              <p className="text-xs text-stone-400 mt-1">{desc}</p>
            </div>
          ))}
        </div>

        {/* How it works */}
        <div className="mb-20">
          <h2 className="text-2xl font-bold text-stone-900 text-center mb-10">How it works</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { step: '1', title: 'Apply', desc: 'Fill in the form below. We review and approve within 48 hours.' },
              { step: '2', title: 'Get your link', desc: 'You receive a unique referral link and access to your dashboard.' },
              { step: '3', title: 'Promote', desc: 'Share your link in content, newsletters, YouTube, or social media.' },
              { step: '4', title: 'Get paid', desc: 'Earn 30% every month a referred user stays subscribed. Paid monthly.' },
            ].map(({ step, title, desc }) => (
              <div key={step} className="text-center">
                <div className="w-10 h-10 rounded-full bg-blue-500 text-white font-bold text-sm flex items-center justify-center mx-auto mb-3">{step}</div>
                <p className="font-semibold text-stone-900 mb-1">{title}</p>
                <p className="text-sm text-stone-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Commission example */}
        <div className="mb-20 p-8 bg-blue-50 rounded-2xl border border-blue-100">
          <h2 className="text-xl font-bold text-stone-900 mb-6 text-center">Example earnings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            {[
              { referrals: 10, plan: 'Analyst', monthly: '$89', earning: '$267/mo', annual: '$3,204/yr' },
              { referrals: 25, plan: 'Mixed', monthly: '~$100', earning: '$750/mo', annual: '$9,000/yr' },
              { referrals: 50, plan: 'Executive', monthly: '$149', earning: '$2,235/mo', annual: '$26,820/yr' },
            ].map(({ referrals, plan, monthly, earning, annual }) => (
              <div key={referrals} className="bg-white rounded-xl p-5 border border-blue-100">
                <p className="text-3xl font-bold text-blue-600 mb-1">{earning}</p>
                <p className="text-xs text-stone-400 mb-3">{annual}</p>
                <p className="text-sm text-stone-600">{referrals} {plan} subscribers</p>
                <p className="text-xs text-stone-400">at {monthly}/mo avg</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-stone-400 text-center mt-4">Examples are illustrative. Actual earnings depend on referral volume and plan mix.</p>
        </div>

        {/* Application form */}
        <div className="max-w-xl mx-auto">
          <h2 className="text-2xl font-bold text-stone-900 text-center mb-2">Apply to join</h2>
          <p className="text-stone-500 text-center text-sm mb-8">We review all applications within 48 hours.</p>

          {success ? (
            <div className="text-center py-12 bg-emerald-50 rounded-2xl border border-emerald-100">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-stone-900 mb-2">Application submitted</h3>
              <p className="text-stone-500 text-sm">We'll review your application and get back to you at <strong>{form.email}</strong> within 48 hours.</p>
            </div>
          ) : (
            <div className="space-y-4 bg-white p-8 rounded-2xl border border-stone-200">
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">Full name <span className="text-red-500">*</span></label>
                <input type="text" placeholder="Your name" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" />
              </div>
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">Email address <span className="text-red-500">*</span></label>
                <input type="email" placeholder="you@example.com" value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" />
              </div>
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">Website or social profile <span className="text-stone-400 font-normal">(optional)</span></label>
                <input type="text" placeholder="https://yourchannel.com" value={form.website}
                  onChange={e => setForm({ ...form, website: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" />
              </div>
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">How do you plan to promote Viadomus? <span className="text-red-500">*</span></label>
                <textarea placeholder="e.g. YouTube channel about real estate investing, 15K subscribers. Plan to do a dedicated review video and include in my tools list..." value={form.promotion_plan}
                  onChange={e => setForm({ ...form, promotion_plan: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm resize-none" />
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <p className="text-xs text-stone-400">
                By applying you agree to the <Link href="/affiliate-terms" className="text-blue-600 hover:underline">Affiliate Program Terms</Link>.
              </p>
              <button onClick={handleSubmit} disabled={loading}
                className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2.5 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2">
                {loading ? 'Submitting...' : <>Submit application <ArrowRight size={14} /></>}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-stone-200 mt-20">
        <div className="max-w-5xl mx-auto px-6 py-8 flex items-center justify-between">
          <p className="text-stone-400 text-sm">Questions? <a href="mailto:affiliates@viadomus.io" className="text-blue-600 hover:underline">affiliates@viadomus.io</a></p>
          <div className="flex items-center gap-4">
            <Link href="/affiliate-terms" className="text-sm text-stone-400 hover:text-stone-600">Terms</Link>
            <Link href="/affiliates/login" className="text-sm text-stone-400 hover:text-stone-600">Affiliate login</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
