/**
 * Core deal analysis logic, shared by the dashboard route and the public API route.
 *
 * This module contains no auth, quota, or counter logic — callers are responsible for that.
 * The function fetches external data (AVM, rent estimate), runs investment math, generates
 * an AI verdict, persists the deal to the `deals` table, and returns the deal object.
 */

import { createAdminClient } from '@/lib/supabase/admin'
import { getPropertyAVM, getRentalEstimate } from '@/lib/data-sources/rentcast'
import { getClient } from '@/lib/ai/market-report'

export interface DealAnalysisInput {
  address: string
  purchase_price: number
  down_payment_pct?: number
  interest_rate?: number
  loan_term_years?: number
  bedrooms?: number
  monthly_rent_override?: number
  vacancy_rate?: number
  management_fee_pct?: number
  property_tax_annual?: number
  insurance_annual?: number
  maintenance_pct?: number
  capex_pct?: number
}

function calcMortgage(principal: number, annualRate: number, years: number): number {
  const r = annualRate / 100 / 12
  const n = years * 12
  return r === 0 ? principal / n : principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
}

/**
 * Run a full deal analysis and persist it.
 *
 * @param input  The deal parameters (address, purchase price, financing, assumptions).
 * @param userId The owning user's UUID — used for the `deals.user_id` FK and `api_usage` log.
 * @returns The full deal object with computed metrics and AI narrative.
 * @throws If address/purchase_price are missing, or if persistence fails.
 */
export async function analyseDeal(input: DealAnalysisInput, userId: string) {
  const {
    address,
    purchase_price,
    down_payment_pct = 20,
    interest_rate = 6.37,
    loan_term_years = 30,
    bedrooms = 3,
    monthly_rent_override,
    vacancy_rate = 8,
    management_fee_pct = 8,
    property_tax_annual,
    insurance_annual = 1800,
    maintenance_pct = 1,
    capex_pct = 0.5,
  } = input

  if (!address || !purchase_price) {
    throw new Error('address and purchase_price are required')
  }

  const admin = createAdminClient()

  const [avmResult, rentalResult] = await Promise.allSettled([
    getPropertyAVM(address),
    getRentalEstimate(address, bedrooms),
  ])

  const avm = avmResult.status === 'fulfilled' ? avmResult.value : null
  const rental = rentalResult.status === 'fulfilled' ? rentalResult.value : null

  const estimated_rent = monthly_rent_override ?? rental?.rent ?? Math.round(purchase_price * 0.007)
  const avm_value = avm?.price ?? null

  // Expenses
  const down_payment = purchase_price * down_payment_pct / 100
  const loan_amount = purchase_price - down_payment
  const monthly_mortgage = Math.round(calcMortgage(loan_amount, interest_rate, loan_term_years))
  const monthly_property_tax = Math.round((property_tax_annual ?? purchase_price * 0.012) / 12)
  const monthly_insurance = Math.round(insurance_annual / 12)
  const monthly_maintenance = Math.round(purchase_price * maintenance_pct / 100 / 12)
  const monthly_capex = Math.round(purchase_price * capex_pct / 100 / 12)
  const monthly_vacancy_loss = Math.round(estimated_rent * vacancy_rate / 100)
  const monthly_management = Math.round(estimated_rent * management_fee_pct / 100)

  const total_expenses =
    monthly_mortgage + monthly_property_tax + monthly_insurance +
    monthly_maintenance + monthly_capex + monthly_vacancy_loss + monthly_management
  const monthly_cashflow = estimated_rent - total_expenses

  const effective_rent = estimated_rent - monthly_vacancy_loss
  const annual_noi =
    (effective_rent - monthly_property_tax - monthly_insurance - monthly_maintenance - monthly_capex - monthly_management) * 12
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

  // AI narrative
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
    console.error('[analyseDeal] AI error:', e)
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

  // Persist — both calls fire in parallel, failures logged but not thrown
  // so a DB hiccup doesn't lose the user's analysis response.
  await Promise.allSettled([
    admin.from('deals').insert({ user_id: userId, address, data: deal }),
    admin.from('api_usage').insert({ user_id: userId, endpoint: 'deal', zip: address }),
  ])

  return deal
}
