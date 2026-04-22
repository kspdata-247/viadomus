import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateResetToken, SET_PASSWORD_TOKEN_TTL_MS } from '@/lib/affiliate-auth/passwords'
import { sendSetPasswordEmail } from '@/lib/affiliate-auth/email'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Admin-only endpoint. Generates a 7-day set-password token for an affiliate
 * and emails them the link. Used for:
 *   - One-time migration of existing affiliates to password-based auth
 *   - New affiliates getting invited after admin approval
 */
export async function POST(req: NextRequest) {
  // Auth: must be a logged-in Supabase user flagged as admin
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('users')
    .select('email')
    .eq('id', user.id)
    .single()

  const ADMIN_EMAILS = ['orlovart@yahoo.com', 'artorlov82@gmail.com']
  if (!profile || !ADMIN_EMAILS.includes(profile.email)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { affiliate_id } = await req.json()
  if (!affiliate_id) return NextResponse.json({ error: 'affiliate_id required' }, { status: 400 })

  // Fetch affiliate + ensure auth row exists
  const { data: affiliate } = await admin
    .from('affiliates')
    .select('id, email, name, status')
    .eq('id', affiliate_id)
    .single()

  if (!affiliate) return NextResponse.json({ error: 'Affiliate not found' }, { status: 404 })

  // Create auth row if missing (self-heal for edge cases)
  const { data: existing } = await admin
    .from('affiliate_auth')
    .select('id')
    .eq('affiliate_id', affiliate_id)
    .maybeSingle()

  if (!existing) {
    await admin.from('affiliate_auth').insert({
      affiliate_id,
      email: affiliate.email,
    })
  }

  const token = generateResetToken()
  const expires = new Date(Date.now() + SET_PASSWORD_TOKEN_TTL_MS).toISOString()

  const { error: updateError } = await admin
    .from('affiliate_auth')
    .update({ reset_token: token, reset_token_expires_at: expires })
    .eq('affiliate_id', affiliate_id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  try {
    await sendSetPasswordEmail({
      email: affiliate.email,
      name: affiliate.name,
      token,
    })
  } catch (err) {
    console.error('[send-set-password] email failed:', err)
    return NextResponse.json({ error: 'Token generated but email failed. Contact the affiliate with link manually.' }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    email: affiliate.email,
    expires_at: expires,
  })
}
