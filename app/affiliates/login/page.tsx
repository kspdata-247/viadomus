'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function AffiliateLoginPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleLogin() {
    if (!email) { setError('Email is required'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/affiliates/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (res.ok) setSent(true)
      else setError(data.error || 'Failed to send login link.')
    } catch {
      setError('Failed to send login link.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <Link href="/affiliates" className="text-sm text-blue-600 hover:underline mb-8 inline-block">← Affiliate Program</Link>
        <h1 className="text-2xl font-bold text-stone-900 mb-1">Affiliate Login</h1>
        <p className="text-stone-500 text-sm mb-8">Enter your email to receive a login link.</p>

        {sent ? (
          <div className="text-center py-8 bg-emerald-50 rounded-2xl border border-emerald-100">
            <p className="font-semibold text-stone-900 mb-2">Check your email</p>
            <p className="text-stone-500 text-sm">We sent a login link to <strong>{email}</strong></p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-stone-700 block mb-1.5">Email address</label>
              <input type="email" placeholder="you@example.com" value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
                className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <button onClick={handleLogin} disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2.5 rounded-lg font-medium text-sm transition-colors">
              {loading ? 'Sending...' : 'Send login link'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
