import { NextRequest, NextResponse } from 'next/server'
import { validateApiKey, incrementApiUsage } from '@/lib/api/middleware'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  const { user, error } = await validateApiKey(req)
  if (error || !user) {
    return NextResponse.json({ error }, { status: 401 })
  }

  if (user.api_calls_deal >= user.api_limit_deal) {
    return NextResponse.json({
      error: `Monthly API limit reached (${user.api_limit_deal} deal calls/mo). Resets on the 1st.`
    }, { status: 429 })
  }

  const body = await req.json()
  const { address, purchase_price, down_payment_pct, interest_rate, loan_term_years, bedrooms } = body

  if (!address || !purchase_price) {
    return NextResponse.json({ error: 'address and purchase_price are required' }, { status: 400 })
  }

  try {
    // Forward to internal deal route
    const internalRes = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/deal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-user': user.id },
      body: JSON.stringify({ address, purchase_price, down_payment_pct, interest_rate, loan_term_years, bedrooms }),
    })

    const data = await internalRes.json()
    await incrementApiUsage(user.id, 'deal')

    return NextResponse.json({
      ...data,
      _meta: { calls_used: user.api_calls_deal + 1, calls_limit: user.api_limit_deal }
    })
  } catch (err) {
    console.error('API deal error:', err)
    return NextResponse.json({ error: 'Failed to analyse deal' }, { status: 500 })
  }
}
