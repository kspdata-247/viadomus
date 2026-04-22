import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getAffiliateSession } from '@/lib/affiliate-auth/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getAffiliateSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminClient()
  const { data } = await admin
    .from('affiliates')
    .select('*')
    .eq('id', session.affiliate_id)
    .single()

  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (data.status !== 'active') return NextResponse.json({ error: 'Account not active' }, { status: 403 })

  return NextResponse.json(data)
}
