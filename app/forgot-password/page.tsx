'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Logo } from '@/components/logo'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function handleReset() {
    if (!email) { setError('Email is required'); return }
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })
    if (err) { setError(err.message); setLoading(false); return }
    setSent(true)
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-white flex">
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <Link href="/" className="inline-flex items-center gap-2 mb-10">
            <Logo className="w-7 h-7" />
            <span className="font-bold text-stone-900 text-lg">Viadomus</span>
          </Link>
          {sent ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-stone-900 mb-2">Check your email</h2>
              <p className="text-stone-500 text-sm mb-6">We sent a password reset link to <strong>{email}</strong></p>
              <Link href="/login" className="text-blue-600 text-sm hover:underline">Back to sign in</Link>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-stone-900 mb-1">Reset your password</h1>
              <p className="text-stone-500 text-sm mb-8">Enter your email and we'll send you a reset link.</p>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-stone-700 block mb-1.5">Email</label>
                  <input type="email" placeholder="you@example.com" value={email}
                    onChange={e => setEmail(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleReset()}
                    className="w-full px-3 py-2.5 rounded-lg border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" />
                </div>
                {error && <p className="text-xs text-red-500">{error}</p>}
                <button onClick={handleReset} disabled={loading}
                  className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white py-2.5 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2">
                  {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  Send reset link
                </button>
                <p className="text-center text-sm text-stone-500">
                  <Link href="/login" className="text-blue-600 hover:underline">Back to sign in</Link>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="hidden md:flex flex-1 bg-[#0a0f1e] items-center justify-center p-12">
        <div className="max-w-sm text-center">
          <h2 className="text-2xl font-bold text-white mb-3">Institutional-grade real estate intelligence</h2>
          <p className="text-[#6b7280] text-sm leading-relaxed">For independent investors making serious capital decisions.</p>
        </div>
      </div>
    </div>
  )
}
