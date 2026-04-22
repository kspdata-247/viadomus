import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyPassword } from '@/lib/affiliate-auth/passwords'
import { setAffiliateSession } from '@/lib/affiliate-auth/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_MINUTES = 15

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 })
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    const admin = createAdminClient()

    // Look up auth row + affiliate status in one fetch
    const { data: authRow } = await admin
      .from('affiliate_auth')
      .select('id, affiliate_id, email, password_hash, failed_attempts, locked_until, affiliates!inner(status, name, email)')
      .eq('email', normalizedEmail)
      .maybeSingle()

    // Generic error for unknown email OR missing password — don't leak which
    if (!authRow) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    // Lockout check
    if (authRow.locked_until && new Date(authRow.locked_until) > new Date()) {
      const mins = Math.ceil((new Date(authRow.locked_until).getTime() - Date.now()) / 60000)
      return NextResponse.json(
        { error: `Too many failed attempts. Try again in ${mins} minute${mins === 1 ? '' : 's'}.` },
        { status: 429 }
      )
    }

    // Must have set a password
    if (!authRow.password_hash) {
      return NextResponse.json(
        { error: 'Password not yet set. Check your email for a set-password link, or use forgot password.' },
        { status: 401 }
      )
    }

    // Affiliate must be active
    const affiliate = (authRow as any).affiliates
    if (!affiliate || affiliate.status !== 'active') {
      return NextResponse.json({ error: 'Affiliate account is not active. Contact affiliates@viadomus.io' }, { status: 403 })
    }

    // Verify password
    const ok = await verifyPassword(password, authRow.password_hash)
    if (!ok) {
      const newAttempts = (authRow.failed_attempts ?? 0) + 1
      const shouldLock = newAttempts >= MAX_FAILED_ATTEMPTS
      await admin
        .from('affiliate_auth')
        .update({
          failed_attempts: newAttempts,
          locked_until: shouldLock
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString()
            : null,
        })
        .eq('id', authRow.id)
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    // Success — reset counters, stamp last_login, set cookie
    await admin
      .from('affiliate_auth')
      .update({
        failed_attempts: 0,
        locked_until: null,
        last_login_at: new Date().toISOString(),
      })
      .eq('id', authRow.id)

    await setAffiliateSession({
      affiliate_id: authRow.affiliate_id,
      email: authRow.email,
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[affiliate-auth/login] error:', err)
    return NextResponse.json({ error: 'Login failed' }, { status: 500 })
  }
}
