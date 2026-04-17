import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  const { code } = await req.json()
  if (!code) return NextResponse.json({ error: 'Code required' }, { status: 400 })

  const admin = createAdminClient()

  const { data: affiliate } = await admin
    .from('affiliates')
    .select('id')
    .eq('code', code)
    .eq('status', 'active')
    .single()

  if (!affiliate) return NextResponse.json({ error: 'Invalid code' }, { status: 404 })

  // Log click
  await admin.from('affiliate_clicks').insert({
    affiliate_id: affiliate.id,
    referral_code: code,
    ip_address: req.headers.get('x-forwarded-for') || 'unknown',
    user_agent: req.headers.get('user-agent') || 'unknown',
  })

  // Increment clicks
  await admin.rpc('increment_affiliate_clicks', { affiliate_id: affiliate.id })

  return NextResponse.json({ success: true })
}
