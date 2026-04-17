import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getPropertyAVM, getRentalEstimate } from '@/lib/data-sources/rentcast'
import { calculateInvestmentScore } from '@/lib/utils/deal-calculator'
import { getClient } from '@/lib/ai/market-report'

function calcMortgage(principal: number, annualRate: number, years: number): number {
  const r = annualRate / 100 / 12
  const n = years * 12
  return r === 0 ? principal / n : principal * (r * Math.pow(1+r,n)) / (Math.pow(1+r,n)-1)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const admin = createAdminClient()
  const { data: userData } = await admin.from('users').select('plan, deals_used, deals_limit').eq('id', user.id).single()
  if (userData && userData.deals_used >= userData.deals_limit) {
    return NextResponse.json({ error: 'Deal limit reached. Please upgrade your plan.' }, { status: 403 })
  }

  const body = await req.json()
  const {
    address, purchase_price,
    down_payment_pct = 20, interest_rate = 6.37, loan_term_years = 30, bedrooms = 3,
    monthly_rent_override, vacancy_rate = 8, management_fee_pct = 8,
    property_tax_annual, insurance_annual = 1800, maintenance_pct = 1, capex_pct = 0.5
  } = body

  if (!address || !purchase_price) return NextResponse.json({ error: 'Address and purchase price are required' }, { status: 400 })

  try {
    const [avmResult, rentalResult] = await Promise.allSettled([
      getPropertyAVM(address),
      getRentalEstimate(address, bedrooms),
    ])

    const avm = avmResult.status === 'fulfilled' ? avmResult.value : null
    const rental = rentalResult.status === 'fulfilled' ? rentalResult.value : null

    const estimated_rent = monthly_rent_override ?? rental?.rent ?? Math.round(purchase_price * 0.007)
    const avm_value = avm?.price ?? null

    // Calculate all expenses
    const down_payment = purchase_price * down_payment_pct / 100
    const loan_amount = purchase_price - down_payment
    const monthly_mortgage = Math.round(calcMortgage(loan_amount, interest_rate, loan_term_years))
    const monthly_property_tax = Math.round((property_tax_annual ?? purchase_price * 0.012) / 12)
    const monthly_insurance = Math.round(insurance_annual / 12)
    const monthly_maintenance = Math.round(purchase_price * maintenance_pct / 100 / 12)
    const monthly_capex = Math.round(purchase_price * capex_pct / 100 / 12)
    const monthly_vacancy_loss = Math.round(estimated_rent * vacancy_rate / 100)
    const monthly_management = Math.round(estimated_rent * management_fee_pct / 100)

    const total_expenses = monthly_mortgage + monthly_property_tax + monthly_insurance + monthly_maintenance + monthly_capex + monthly_vacancy_loss + monthly_management
    const monthly_cashflow = estimated_rent - total_expenses

    const effective_rent = estimated_rent - monthly_vacancy_loss
    const annual_noi = (effective_rent - monthly_property_tax - monthly_insurance - monthly_maintenance - monthly_capex - monthly_management) * 12
    const cap_rate = parseFloat(((annual_noi / purchase_price) * 100).toFixed(2))
    const cash_on_cash = parseFloat(((monthly_cashflow * 12 / down_payment) * 100).toFixed(2))
    const grm = parseFloat((purchase_price / (estimated_rent * 12)).toFixed(1))
    const dscr = parseFloat((effective_rent / monthly_mortgage).toFixed(2))
    const gross_yield = parseFloat(((estimated_rent * 12 / purchase_price) * 100).toFixed(2))

    const investment_score = Math.min(100, Math.max(0, Math.round(
      (cap_rate >= 5 ? 25 : cap_rate >= 3 ? 15 : 5) +
      (cash_on_cash >= 6 ? 25 : cash_on_cash >= 0 ? 15 : 0) +
      (dscr >= 1.2 ? 25 : dscr >= 1.0 ? 15 : 5) +
      (avm_value && avm_value > purchase_price ? 25 : avm_value && avm_value > purchase_price * 0.95 ? 15 : 10)
    )))

    // AI analysis
    const prompt = `You are a senior real estate investment analyst. Analyse this deal and return JSON only.

DEAL:
- Address: ${address}
- Purchase Price: $${purchase_price.toLocaleString()}
- AVM Estimate: ${avm_value ? '$' + avm_value.toLocaleString() : 'N/A'}
- Down Payment: ${down_payment_pct}% ($${down_payment.toLocaleString()})
- Loan: $${loan_amount.toLocaleString()} at ${interest_rate}% for ${loan_term_years} years

INCOME:
- Estimated Rent: $${estimated_rent}/mo
- Vacancy (${vacancy_rate}%): -$${monthly_vacancy_loss}/mo
- Effective Income: $${effective_rent}/mo

EXPENSES:
- Mortgage P&I: $${monthly_mortgage}/mo
- Property Tax: $${monthly_property_tax}/mo
- Insurance: $${monthly_insurance}/mo
- Maintenance: $${monthly_maintenance}/mo
- CapEx Reserve: $${monthly_capex}/mo
- Management (${management_fee_pct}%): $${monthly_management}/mo

RETURNS:
- Net Monthly Cashflow: $${monthly_cashflow}/mo ($${monthly_cashflow * 12}/yr)
- Cap Rate: ${cap_rate}%
- Cash-on-Cash: ${cash_on_cash}%
- Gross Yield: ${gross_yield}%
- GRM: ${grm}x
- DSCR: ${dscr}
- Deal Score: ${investment_score}/100

Return ONLY this JSON:
{
  "recommendation": "buy" or "hold" or "pass",
  "verdict": "2-3 sentence executive verdict. Clear BUY/HOLD/PASS with the single most important reason.",
  "market_context": "2 sentences on what the market data says about this zip code and whether the rent estimate is realistic.",
  "deal_assessment": "2-3 sentences on the deal quality. Is the price right relative to AVM? Is the yield attractive? What is the DSCR telling us?",
  "cashflow_analysis": "2 sentences on cashflow sustainability. At what rent would this break even? What is the margin of safety?",
  "risks": ["specific risk with number", "specific risk with number", "specific risk with number"],
  "upsides": ["specific upside with number", "specific upside with number", "specific upside with number"]
}`

    let ai_data: any = {}
    try {
      const client = getClient()
      const message = await client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }],
      })
      const text = message.content[0].type === 'text' ? message.content[0].text : ''
      ai_data = JSON.parse(text.replace(/```json|```/g, '').trim())
    } catch (e) {
      console.error('AI error:', e)
    }

    const deal = {
      address, purchase_price, down_payment_pct, interest_rate, loan_term_years, bedrooms,
      avm_value, avm_low: avm?.priceRangeLow, avm_high: avm?.priceRangeHigh,
      estimated_rent, monthly_mortgage, monthly_property_tax, monthly_insurance,
      monthly_maintenance, monthly_capex, monthly_vacancy_loss, monthly_management,
      monthly_cashflow, cap_rate, cash_on_cash, grm, dscr, gross_yield,
      investment_score,
      ai_recommendation: ai_data.recommendation,
      ai_verdict: ai_data.verdict,
      ai_market_context: ai_data.market_context,
      ai_deal_assessment: ai_data.deal_assessment,
      ai_cashflow_analysis: ai_data.cashflow_analysis,
      ai_risks: ai_data.risks,
      ai_upsides: ai_data.upsides,
      ai_summary: ai_data.verdict,
    }

    await admin.from('deals').insert({ user_id: user.id, address, data: deal })
    await admin.rpc('increment_deals_used', { user_id: user.id })
    await admin.from('api_usage').insert({ user_id: user.id, endpoint: 'deal', zip: address })
    await admin.from('users').update({ deals_used: (userData?.deals_used ?? 0) + 1 }).eq('id', user.id)

    return NextResponse.json(deal)
  } catch (err) {
    console.error('Deal route error:', err)
    return NextResponse.json({ error: 'Failed to analyse deal' }, { status: 500 })
  }
}
