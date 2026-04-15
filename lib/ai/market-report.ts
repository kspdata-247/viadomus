import Anthropic from '@anthropic-ai/sdk'
import { ZipMarketSnapshot, MarketReportAI, DealNarrativeAI } from '@/types'

export const getClient = () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function generateMarketReport(zip: string, data: ZipMarketSnapshot): Promise<MarketReportAI> {
  const grossYield = data.gross_yield ?? (data.zori_rent && data.zhvi_value ? parseFloat(((data.zori_rent * 12 / data.zhvi_value) * 100).toFixed(2)) : null)
  const rentToIncome = data.zori_rent && data.median_household_income 
    ? ((data.zori_rent * 12 / data.median_household_income) * 100).toFixed(1) : null

  const prompt = `You are a senior real estate investment analyst at an institutional fund. Write a comprehensive investment brief for ${data.city ?? 'zip code'} ${zip}, ${data.state ?? ''}. Return JSON only.

DATA:
- Home value (Zillow ZHVI): ${data.zhvi_value ? '$' + data.zhvi_value.toLocaleString() : 'N/A'} | YoY: ${data.zhvi_value_yoy_pct ?? 'N/A'}%
- Market rent (Zillow ZORI): ${data.zori_rent ? '$' + data.zori_rent : 'N/A'}/mo | YoY: ${data.zori_rent_yoy_pct ?? 'N/A'}%
- Gross yield: ${grossYield ?? 'N/A'}%
- Vacancy rate: ${data.vacancy_rate ?? 'N/A'}% (healthy: 5-7%)
- Renter occupied: ${data.renter_pct ?? 'N/A'}%
- Rent by bedroom: Studio $${data.median_rent_studio ?? 'N/A'} | 1BR $${data.median_rent_1bed ?? 'N/A'} | 2BR $${data.median_rent_2bed ?? 'N/A'} | 3BR $${data.median_rent_3bed ?? 'N/A'}
- Population: ${data.population?.toLocaleString() ?? 'N/A'} | Median age: ${data.median_age ?? 'N/A'}
- Median household income: ${data.median_household_income ? '$' + data.median_household_income.toLocaleString() : 'N/A'}
- Rent-to-income ratio: ${rentToIncome ?? 'N/A'}%
- Unemployment: ${data.unemployment_rate ?? 'N/A'}% (${data.unemployment_month ?? 'latest'}, metro)
- Mortgage rate: ${data.mortgage_rate ?? 'N/A'}% (30yr fixed)
- Walk Score: ${data.walk_score ?? 'N/A'} - ${data.walk_description ?? 'N/A'}
- Transit Score: ${data.transit_score ?? 'N/A'} - ${data.transit_description ?? 'N/A'}
- Transit: ${data.transit_summary ?? 'N/A'}
- Building permits: ${data.permits_latest?.toLocaleString() ?? 'N/A'} units/mo (${data.permits_metro ?? 'metro'})
- Violent crime: ${data.violent_crime_rate ?? 'N/A'}/100k/mo (${data.state ?? ''} state level)
- Property crime: ${data.property_crime_rate ?? 'N/A'}/100k/mo (${data.state ?? ''} state level)

Return ONLY this JSON (no markdown, no explanation):
{
  "headline": "One sentence: location + key market dynamic + investment implication",
  "sentiment": "bullish|neutral|bearish",
  "verdict": "2-3 sentences. Clear investment verdict: should an investor buy here? Why or why not? Reference the most important 2-3 metrics.",
  "market_overview": "2-3 sentences on price and rent trends. Use specific YoY numbers. What is driving these trends? Where are values relative to their recent peak?",
  "demand_analysis": "2-3 sentences on rental demand. Cover: renter percentage and what it means, rent-to-income affordability, walkability/transit impact on tenant quality, bedroom-level rent data insights.",
  "supply_risk": "2 sentences. Vacancy rate vs 5-7% benchmark interpretation. Building permit pipeline — is new supply a threat or opportunity?",
  "economic_context": "2 sentences. Unemployment rate interpretation, income level context, mortgage rate impact on buyer-to-renter conversion.",
  "investment_outlook": "2-3 sentences forward-looking. Given current trends, what is the 12-24 month outlook? What catalysts could improve or worsen this market?",
  "key_signals": [
    "Specific metric with number and clear investment implication",
    "Specific metric with number and clear investment implication",
    "Specific metric with number and clear investment implication",
    "Specific metric with number and clear investment implication",
    "Specific metric with number and clear investment implication"
  ]
}`

  let message
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const client = getClient()
      message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
      })
      break
    } catch (err: any) {
      if (err?.error?.type === 'overloaded_error' && attempt < 2) {
        await new Promise(r => setTimeout(r, 3000 * (attempt + 1)))
        continue
      }
      throw err
    }
  }
  if (!message) throw new Error('Failed after retries')

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const clean = text.replace(/```json|```/g, '').trim()
  const parsed = JSON.parse(clean)
  console.log('AI returned fields:', Object.keys(parsed).join(', '))
  if (!parsed.narrative && parsed.verdict) {
    parsed.narrative = parsed.verdict
  }
  return parsed as MarketReportAI
}

export async function generateDealNarrative(
  address: string,
  purchasePrice: number,
  avmValue: number,
  estimatedRent: number,
  monthlyCashflow: number,
  capRate: number,
  cashOnCash: number,
): Promise<DealNarrativeAI> {
  const prompt = `You are a real estate investment analyst. Analyze this deal and return a JSON object only.

Property: ${address}
Purchase price: $${purchasePrice.toLocaleString()}
AVM value: $${avmValue.toLocaleString()}
Price vs value: ${((purchasePrice / avmValue - 1) * 100).toFixed(1)}%
Estimated monthly rent: $${estimatedRent.toLocaleString()}
Monthly cashflow: $${monthlyCashflow.toLocaleString()}
Cap rate: ${capRate.toFixed(2)}%
Cash-on-cash return: ${cashOnCash.toFixed(2)}%

Return ONLY this JSON structure, no markdown, no explanation:
{
  "summary": "2-3 sentence deal summary with specific numbers",
  "risks": ["risk 1", "risk 2", "risk 3"],
  "recommendation": "buy" or "pass" or "negotiate"
}`

  let message
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const client = getClient()
      message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
      })
      break
    } catch (err: any) {
      if (err?.error?.type === 'overloaded_error' && attempt < 2) {
        await new Promise(r => setTimeout(r, 3000 * (attempt + 1)))
        continue
      }
      throw err
    }
  }
  if (!message) throw new Error('Failed after retries')

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const clean = text.replace(/```json|```/g, '').trim()
  return JSON.parse(clean) as DealNarrativeAI
}
