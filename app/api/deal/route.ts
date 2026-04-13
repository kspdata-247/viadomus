import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getPropertyAVM, getRentalEstimate } from '@/lib/data-sources/rentcast'
import { calculateDeal, calculateInvestmentScore } from '@/lib/utils/deal-calculator'
import { generateDealNarrative } from '@/lib/ai/market-report'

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
    return NextResponse.json({ error: 'Deal limit reached. Please upgrade your plan.' }, { status: 403 })
  }

  const body = await req.json()
  const { address, purchase_price, down_payment_pct, interest_rate, loan_term_years, bedrooms } = body

  if (!address || !purchase_price) {
    return NextResponse.json({ error: 'Address and purchase price are required' }, { status: 400 })
  }

  try {
    const [avmResult, rentalResult] = await Promise.allSettled([
      getPropertyAVM(address),
      getRentalEstimate(address, bedrooms),
    ])

    const avm = avmResult.status === 'fulfilled' ? avmResult.value : null
    const rental = rentalResult.status === 'fulfilled' ? rentalResult.value : null

    const estimatedRent = rental?.rent ?? 0
    const avmValue = avm?.price ?? purchase_price

    const metrics = calculateDeal({
      purchase_price,
      down_payment_pct: down_payment_pct ?? 20,
      interest_rate: interest_rate ?? 7.5,
      loan_term_years: loan_term_years ?? 30,
      estimated_rent: estimatedRent,
    })

    const investmentScore = calculateInvestmentScore(metrics, avmValue, purchase_price)

    const ai = await generateDealNarrative(
      address,
      purchase_price,
      avmValue,
      estimatedRent,
      metrics.monthly_cashflow,
      metrics.cap_rate,
      metrics.cash_on_cash,
    )

    const deal = {
      address,
      purchase_price,
      down_payment_pct: down_payment_pct ?? 20,
      interest_rate: interest_rate ?? 7.5,
      loan_term_years: loan_term_years ?? 30,
      avm_value: avm?.price,
      avm_low: avm?.priceRangeLow,
      avm_high: avm?.priceRangeHigh,
      estimated_rent: estimatedRent,
      ...metrics,
      investment_score: investmentScore,
      ai_summary: ai.summary,
      ai_risks: ai.risks,
      ai_recommendation: ai.recommendation,
    }

    await admin.from('deals').insert({ user_id: user.id, address, data: deal })
    await admin.from('users').update({ deals_used: (userData?.deals_used ?? 0) + 1 }).eq('id', user.id)
    await admin.from('api_usage').insert({ user_id: user.id, endpoint: 'deal', address })

    return NextResponse.json(deal)
  } catch (err) {
    console.error('Deal route error:', err)
    return NextResponse.json({ error: 'Failed to analyse deal' }, { status: 500 })
  }
}
