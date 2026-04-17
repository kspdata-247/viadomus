import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const ADMIN_EMAILS = ['artorlov82@gmail.com', 'orlovart@yahoo.com']

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !ADMIN_EMAILS.includes(user.email || '')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { affiliate_id, amount, note } = await req.json()
  if (!affiliate_id || !amount) {
    return NextResponse.json({ error: 'affiliate_id and amount required' }, { status: 400 })
  }

  const admin = createAdminClient()

  // Get current totals
  const { data: affiliate } = await admin
    .from('affiliates')
    .select('total_paid')
    .eq('id', affiliate_id)
    .single()

  if (!affiliate) return NextResponse.json({ error: 'Affiliate not found' }, { status: 404 })

  const newTotal = (affiliate.total_paid || 0) + parseFloat(amount)

  // Update total_paid
  await admin.from('affiliates')
    .update({ total_paid: newTotal })
    .eq('id', affiliate_id)

  // Log payment in affiliate_referrals or a payments log
  await admin.from('affiliate_clicks').insert({
    affiliate_id,
    referral_code: `PAYOUT_${new Date().toISOString().slice(0,7)}`,
    ip_address: note || `Manual payout $${amount}`,
    user_agent: 'admin',
  })

  return NextResponse.json({ success: true, new_total_paid: newTotal })
}
