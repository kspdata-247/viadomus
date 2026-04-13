'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { TrendingUp } from 'lucide-react'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function handleSignup() {
    if (!email) { setError('Email is required'); return }
    setLoading(true); setError('')
    const supabase = createClient()
    const { error: err } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    if (err) { setError(err.message); setLoading(false); return }
    setSent(true); setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#0a0f1e] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-[#3b82f6] rounded-lg flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white text-lg">Viadomus</span>
          </Link>
          <p className="text-[#6b7280] text-sm">Start for free. No credit card required.</p>
        </div>
        <div className="bg-[#111827] rounded-xl border border-[#1f2937] p-6">
          {sent ? (
            <div className="text-center py-4">
              <div className="text-4xl mb-3">📬</div>
              <h2 className="font-semibold text-white mb-1">Check your email</h2>
              <p className="text-[#6b7280] text-sm">We sent a magic link to <strong className="text-white">{email}</strong></p>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="font-semibold text-white">Create your account</h2>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#9ca3af]">Email address</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSignup()}
                  className="w-full px-3 py-2 rounded-lg border border-[#1f2937] bg-[#0a0f1e] text-white placeholder:text-[#374151] focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/30 focus:border-[#3b82f6] transition-colors text-sm"
                />
                {error && <p className="text-xs text-red-400">{error}</p>}
              </div>
              <button
                onClick={handleSignup}
                disabled={loading}
                className="w-full bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 text-white py-2 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2"
              >
                {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                Get started free
              </button>
              <p className="text-center text-xs text-[#4b5563]">
                Already have an account?{' '}
                <Link href="/login" className="text-[#3b82f6] hover:underline">Sign in</Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
