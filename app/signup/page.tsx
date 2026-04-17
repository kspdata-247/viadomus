'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { TrendingUp } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const router = useRouter()

  async function handleSignup() {
    if (!email || !password) { setError('Email and password are required'); return }
    const refCode = document.cookie.split('; ').find(r => r.startsWith('vd_ref='))?.split('=')[1] || null
    if (password !== confirmPassword) { setError('Passwords do not match'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return }
    setLoading(true); setError('')
    const supabase = createClient()
    const { error: err } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    if (err) { setError(err.message); setLoading(false); return }
    setSuccess(true); setLoading(false)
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

          {success ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-stone-900 mb-2">Check your email</h2>
              <p className="text-stone-500 text-sm mb-6">We sent a confirmation link to <strong>{email}</strong></p>
              <Link href="/login" className="text-[#3b82f6] text-sm hover:underline">Back to sign in</Link>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-stone-900 mb-1">Create your account</h1>
              <p className="text-stone-500 text-sm mb-8">Start for free. No credit card required.</p>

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
                    className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/20 focus:border-[#3b82f6] transition-colors text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-stone-700 block mb-1.5">Password</label>
                  <input type="password" placeholder="Min. 6 characters" value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/20 focus:border-[#3b82f6] transition-colors text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-stone-700 block mb-1.5">Confirm password</label>
                  <input type="password" placeholder="Repeat password" value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSignup()}
                    className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/20 focus:border-[#3b82f6] transition-colors text-sm" />
                </div>
                {error && <p className="text-xs text-red-500">{error}</p>}
                <button onClick={handleSignup} disabled={loading}
                  className="w-full bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 text-white py-2.5 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2">
                  {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  Create account
                </button>
              </div>

              <p className="text-center text-sm text-stone-500 mt-6">
                Already have an account?{' '}
                <Link href="/login" className="text-[#3b82f6] hover:underline font-medium">Sign in</Link>
              </p>
            </>
          )}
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
          <h2 className="text-2xl font-bold text-white mb-3">Find your next investment market</h2>
          <p className="text-[#6b7280] text-sm leading-relaxed">
            Institutional-grade residential real estate intelligence for independent investors.
          </p>
          <div className="grid grid-cols-2 gap-3 mt-8 text-left">
            {[
              { n: '26,000+', l: 'Markets tracked' },
              { n: '15+', l: 'Data points each' },
              { n: '10 years', l: 'Historical data' },
              { n: 'Free', l: 'To get started' },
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
