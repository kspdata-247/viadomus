'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Link from 'next/link'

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
    setSent(true)
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-stone-900">Viadomus</h1>
          <p className="text-stone-500 text-sm mt-1">Start for free. No credit card required.</p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-6">
          {sent ? (
            <div className="text-center py-4">
              <div className="text-4xl mb-3">📬</div>
              <h2 className="font-semibold text-stone-900 mb-1">Check your email</h2>
              <p className="text-stone-500 text-sm">We sent a magic link to <strong>{email}</strong></p>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="font-semibold text-stone-900">Create your account</h2>
              <Input
                label="Email address"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSignup()}
                error={error}
              />
              <Button onClick={handleSignup} loading={loading} className="w-full">
                Get started free
              </Button>
              <p className="text-center text-xs text-stone-500">
                Already have an account?{' '}
                <Link href="/login" className="text-[#c2622a] hover:underline">Sign in</Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
