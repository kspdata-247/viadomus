'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function AffiliateLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleLogin() {
    if (!email || !password) { setError('Email and password are required'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/affiliates/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (res.ok) {
        router.push('/affiliates/dashboard')
      } else {
        setError(data.error || 'Login failed.')
      }
    } catch {
      setError('Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <Link href="/affiliates" className="text-sm text-blue-600 hover:underline mb-8 inline-block">← Affiliate Program</Link>
        <h1 className="text-2xl font-bold text-stone-900 mb-1">Affiliate Login</h1>
        <p className="text-stone-500 text-sm mb-8">Sign in to your affiliate dashboard.</p>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-stone-700 block mb-1.5">Email address</label>
            <input type="email" placeholder="you@example.com" value={email} autoComplete="email"
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium text-stone-700 block mb-1.5">Password</label>
            <input type="password" placeholder="Your password" value={password} autoComplete="current-password"
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button onClick={handleLogin} disabled={loading}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2.5 rounded-lg font-medium text-sm transition-colors">
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
          <div className="text-center">
            <Link href="/affiliates/forgot-password" className="text-xs text-stone-500 hover:text-blue-600">
              Forgot password?
            </Link>
          </div>
          <p className="text-xs text-stone-400 text-center pt-2 border-t border-stone-100">
            Don&apos;t have an affiliate account yet?{' '}
            <Link href="/affiliates" className="text-blue-600 hover:underline">Apply here</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
