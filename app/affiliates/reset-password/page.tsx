'use client'
import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

export default function AffiliateResetPasswordPageWrapper() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <AffiliateResetPasswordPage />
    </Suspense>
  )
}

function AffiliateResetPasswordPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit() {
    if (!token) { setError('Reset link is invalid or missing.'); return }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return }
    if (password !== confirm) { setError('Passwords do not match.'); return }
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/affiliates/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json()
      if (res.ok) {
        router.push('/affiliates/dashboard')
      } else {
        setError(data.error || 'Failed to reset password.')
      }
    } catch { setError('Failed to reset password.') }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <Link href="/affiliates/login" className="text-sm text-blue-600 hover:underline mb-8 inline-block">← Back to login</Link>
        <h1 className="text-2xl font-bold text-stone-900 mb-1">Choose a new password</h1>
        <p className="text-stone-500 text-sm mb-8">Must be at least 8 characters.</p>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-stone-700 block mb-1.5">New password</label>
            <input type="password" placeholder="New password" value={password} autoComplete="new-password"
              onChange={e => setPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium text-stone-700 block mb-1.5">Confirm password</label>
            <input type="password" placeholder="Repeat password" value={confirm} autoComplete="new-password"
              onChange={e => setConfirm(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button onClick={handleSubmit} disabled={loading}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2.5 rounded-lg font-medium text-sm transition-colors">
            {loading ? 'Saving...' : 'Set password & sign in'}
          </button>
        </div>
      </div>
    </div>
  )
}
