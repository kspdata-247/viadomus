import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getAffiliateSession } from '@/lib/affiliate-auth/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const session = await getAffiliateSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { paypal_email } = await req.json()
  if (!paypal_email) return NextResponse.json({ error: 'PayPal email required' }, { status: 400 })

  const admin = createAdminClient()
  const { error } = await admin
    .from('affiliates')
    .update({ paypal_email })
    .eq('id', session.affiliate_id)

  if (error) return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  return NextResponse.json({ success: true })
}
