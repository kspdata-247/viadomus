'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { TrendingUp } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleLogin() {
    if (!email || !password) { setError('Email and password are required'); return }
    setLoading(true); setError('')
    const supabase = createClient()
    const { error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) { setError(err.message); setLoading(false); return }
    router.push('/dashboard/market')
  }

  async function handleGoogle() {
    setGoogleLoading(true)
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
  }

  return (
    <div className="min-h-screen bg-white flex">
      {/* Left - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <Link href="/" className="inline-flex items-center gap-2 mb-10">
            <div dangerouslySetInnerHTML={{__html: `<svg width="28" height="28" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="56" height="56" rx="12" fill="#3b82f6"/>
  <circle cx="16" cy="20" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="24" cy="20" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="32" cy="20" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="40" cy="20" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="16" cy="28" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="24" cy="28" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="32" cy="28" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="40" cy="28" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="16" cy="36" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="24" cy="36" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="32" cy="36" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="40" cy="36" r="2.5" fill="white" opacity="0.2"/>
  <path d="M10 14 L28 46 L46 14" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <circle cx="46" cy="14" r="5" fill="#93c5fd"/>
</svg>`}} style={{width:28,height:28,display:"inline-block"}} />
            <span className="font-bold text-stone-900 text-lg">Viadomus</span>
          </Link>

          <h1 className="text-2xl font-bold text-stone-900 mb-1">Welcome back</h1>
          <p className="text-stone-500 text-sm mb-8">Sign in to your account</p>

          {/* Google */}
          <button onClick={handleGoogle} disabled={googleLoading}
            className="w-full flex items-center justify-center gap-3 border border-stone-200 rounded-lg py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors mb-6 disabled:opacity-50">
            {googleLoading ? (
              <span className="w-4 h-4 border-2 border-stone-300 border-t-stone-600 rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            Continue with Google
          </button>

          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 h-px bg-stone-200" />
            <span className="text-xs text-stone-400">or</span>
            <div className="flex-1 h-px bg-stone-200" />
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-stone-700 block mb-1.5">Email</label>
              <input type="email" placeholder="you@example.com" value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
                className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/20 focus:border-[#3b82f6] transition-colors text-sm" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium text-stone-700">Password</label>
                <Link href="/forgot-password" className="text-xs text-[#3b82f6] hover:underline">Forgot password?</Link>
              </div>
              <input type="password" placeholder="••••••••" value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
                className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/20 focus:border-[#3b82f6] transition-colors text-sm" />
            </div>
            {error && <p className="text-xs text-red-500">{error}</p>}
            <button onClick={handleLogin} disabled={loading}
              className="w-full bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 text-white py-2.5 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2">
              {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              Sign in
            </button>
          </div>

          <p className="text-center text-sm text-stone-500 mt-6">
            No account?{' '}
            <Link href="/signup" className="text-[#3b82f6] hover:underline font-medium">Sign up free</Link>
          </p>
        </div>
      </div>

      {/* Right - Brand panel */}
      <div className="hidden md:flex flex-1 bg-[#0a0f1e] items-center justify-center p-12">
        <div className="max-w-sm text-center">
          <div dangerouslySetInnerHTML={{__html: `<svg width="28" height="28" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="56" height="56" rx="12" fill="#3b82f6"/>
  <circle cx="16" cy="20" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="24" cy="20" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="32" cy="20" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="40" cy="20" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="16" cy="28" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="24" cy="28" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="32" cy="28" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="40" cy="28" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="16" cy="36" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="24" cy="36" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="32" cy="36" r="2.5" fill="white" opacity="0.2"/>
  <circle cx="40" cy="36" r="2.5" fill="white" opacity="0.2"/>
  <path d="M10 14 L28 46 L46 14" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <circle cx="46" cy="14" r="5" fill="#93c5fd"/>
</svg>`}} style={{width:28,height:28,display:"inline-block"}} />
          <h2 className="text-2xl font-bold text-white mb-3">Institutional-grade market intelligence</h2>
          <p className="text-[#6b7280] text-sm leading-relaxed">
            Deep analysis for any of 26,000+ US residential markets. Find your next investment property with confidence.
          </p>
          <div className="grid grid-cols-2 gap-3 mt-8 text-left">
            {[
              { n: '26,000+', l: 'Markets tracked' },
              { n: '15+', l: 'Data points each' },
              { n: '10 years', l: 'Historical data' },
              { n: 'Monthly', l: 'Data refresh' },
            ].map(({ n, l }) => (
              <div key={l} className="bg-[#111827] rounded-xl p-3 border border-[#1f2937]">
                <p className="text-white font-bold text-lg">{n}</p>
                <p className="text-[#6b7280] text-xs">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
