import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateResetToken, RESET_PASSWORD_TOKEN_TTL_MS } from '@/lib/affiliate-auth/passwords'
import { sendResetPasswordEmail } from '@/lib/affiliate-auth/email'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 })

    const normalizedEmail = String(email).trim().toLowerCase()
    const admin = createAdminClient()

    const { data: authRow } = await admin
      .from('affiliate_auth')
      .select('id, affiliate_id, email, affiliates!inner(status, name)')
      .eq('email', normalizedEmail)
      .maybeSingle()

    // Silently succeed even if unknown — don't leak which emails are registered.
    if (authRow && (authRow as any).affiliates?.status === 'active') {
      const token = generateResetToken()
      const expires = new Date(Date.now() + RESET_PASSWORD_TOKEN_TTL_MS).toISOString()
      await admin
        .from('affiliate_auth')
        .update({ reset_token: token, reset_token_expires_at: expires })
        .eq('id', authRow.id)

      await sendResetPasswordEmail({
        email: authRow.email,
        name: (authRow as any).affiliates?.name,
        token,
      })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[affiliate-auth/forgot] error:', err)
    // Don't leak errors to client either
    return NextResponse.json({ success: true })
  }
}
