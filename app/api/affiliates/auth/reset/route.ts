import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { hashPassword } from '@/lib/affiliate-auth/passwords'
import { setAffiliateSession } from '@/lib/affiliate-auth/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { token, password } = await req.json()
    if (!token || !password) {
      return NextResponse.json({ error: 'Token and password required' }, { status: 400 })
    }
    if (String(password).length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }

    const admin = createAdminClient()
    const { data: authRow } = await admin
      .from('affiliate_auth')
      .select('id, affiliate_id, email, reset_token, reset_token_expires_at, affiliates!inner(status)')
      .eq('reset_token', token)
      .maybeSingle()

    if (!authRow) {
      return NextResponse.json({ error: 'Invalid or expired link. Request a new password reset.' }, { status: 400 })
    }

    if (!authRow.reset_token_expires_at || new Date(authRow.reset_token_expires_at) < new Date()) {
      return NextResponse.json({ error: 'Link expired. Request a new password reset.' }, { status: 400 })
    }

    if ((authRow as any).affiliates?.status !== 'active') {
      return NextResponse.json({ error: 'Affiliate account is not active.' }, { status: 403 })
    }

    const hash = await hashPassword(password)
    await admin
      .from('affiliate_auth')
      .update({
        password_hash: hash,
        reset_token: null,
        reset_token_expires_at: null,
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
    console.error('[affiliate-auth/reset] error:', err)
    return NextResponse.json({ error: 'Reset failed' }, { status: 500 })
  }
}
