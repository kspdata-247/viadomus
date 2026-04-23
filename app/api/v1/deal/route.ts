import { NextRequest, NextResponse } from 'next/server'
import { validateApiKey, incrementApiUsage } from '@/lib/api/middleware'
import { analyseDeal } from '@/lib/deal/analyse'

export async function POST(req: NextRequest) {
  const { user, error } = await validateApiKey(req)
  if (error || !user) {
    return NextResponse.json({ error }, { status: 401 })
  }

  if (user.api_calls_deal >= user.api_limit_deal) {
    return NextResponse.json(
      { error: `Monthly API limit reached (${user.api_limit_deal} deal calls/mo). Resets on the 1st.` },
      { status: 429 }
    )
  }

  const body = await req.json()

  try {
    const deal = await analyseDeal(body, user.id)
    // Only bump the API counter after a successful analysis
    await incrementApiUsage(user.id, 'deal')
    return NextResponse.json({
      ...deal,
      _meta: { calls_used: user.api_calls_deal + 1, calls_limit: user.api_limit_deal }
    })
  } catch (err: any) {
    if (err?.message?.includes('required')) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    console.error('[api/v1/deal] error:', err)
    return NextResponse.json({ error: 'Failed to analyse deal' }, { status: 500 })
  }
}
