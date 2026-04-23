import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { analyseDeal } from '@/lib/deal/analyse'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  const admin = createAdminClient()
  const { data: userData } = await admin
    .from('users')
    .select('plan, deals_used, deals_limit')
    .eq('id', user.id)
    .single()

  if (userData && userData.deals_used >= userData.deals_limit) {
    return NextResponse.json(
      { error: 'Deal limit reached. Please upgrade your plan.' },
      { status: 403 }
    )
  }

  const body = await req.json()

  try {
    const deal = await analyseDeal(body, user.id)
    // Only bump the dashboard counter after a successful analysis
    await admin
      .from('users')
      .update({ deals_used: (userData?.deals_used ?? 0) + 1 })
      .eq('id', user.id)
    return NextResponse.json(deal)
  } catch (err: any) {
    // analyseDeal throws a clear validation message for missing inputs
    if (err?.message?.includes('required')) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    console.error('[api/deal] error:', err)
    return NextResponse.json({ error: 'Failed to analyse deal' }, { status: 500 })
  }
}
