import { NextResponse } from 'next/server'
import { getAffiliateSession } from '@/lib/affiliate-auth/session'
import { createAdminClient } from '@/lib/supabase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getAffiliateSession()
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 })
  }

  // Verify the affiliate is still active — session alone isn't enough
  const admin = createAdminClient()
  const { data: affiliate } = await admin
    .from('affiliates')
    .select('id, name, email, status')
    .eq('id', session.affiliate_id)
    .maybeSingle()

  if (!affiliate || affiliate.status !== 'active') {
    return NextResponse.json({ authenticated: false }, { status: 200 })
  }

  return NextResponse.json({
    authenticated: true,
    affiliate: {
      id: affiliate.id,
      name: affiliate.name,
      email: affiliate.email,
    },
  })
}
